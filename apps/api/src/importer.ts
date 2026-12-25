import { parse as parseYaml } from 'yaml';
import type { z } from 'zod';
import { one, rows, tx, type Db } from './db.js';
import { HttpError, zodIssues } from './errors.js';
import {
  examSchema, lessonSchema, questionSchema, topicSchema,
  type Exam, type Lesson, type Question, type Topic,
} from './schemas.js';

export type SourceFile = { path: string; text: string };
type Bundle = { topics: Topic[]; lessons: Lesson[]; questions: Question[]; exams: Exam[]; credits?: string };
export type ImportResult = Record<'topics' | 'lessons' | 'questions' | 'exams', number>;

export function parseLesson(slug: string, text: string): unknown {
  const m = /^\uFEFF?---\r?\n([\s\S]*?)\r?\n---\r?\n?([\s\S]*)$/.exec(text);
  if (!m) throw new Error('ไม่พบส่วนหัว --- ที่ต้นไฟล์');
  return { ...(parseYaml(m[1]!) as object), slug, body: m[2] };
}

export function parseFiles(files: SourceFile[]): Bundle {
  const bundle: Bundle = { topics: [], lessons: [], questions: [], exams: [] };
  const errors: string[] = [];

  const take = <T>(schema: z.ZodType<T>, value: unknown, into: T[], label: string) => {
    const r = schema.safeParse(value);
    if (r.success) into.push(r.data);
    else errors.push(...zodIssues(r.error).map((i) => `${label}: ${i}`));
  };
  const takeList = <T>(schema: z.ZodType<T>, file: SourceFile, into: T[]) => {
    const list: unknown = JSON.parse(file.text.replace(/^\uFEFF/, ''));
    if (!Array.isArray(list)) throw new Error('ต้องเป็นอาร์เรย์');
    list.forEach((v, i) => take(schema, v, into, `${file.path} [${v?.id ?? v?.slug ?? i}]`));
  };

  for (const file of files) {
    const path = file.path.replaceAll('\\', '/');
    const name = path.split('/').at(-1)!;
    try {
      if (name === 'topics.json') takeList(topicSchema, file, bundle.topics);
      else if (name === 'exams.json') takeList(examSchema, file, bundle.exams);
      else if (name === 'ATTRIBUTION.md') bundle.credits = file.text;
      else if (/(^|\/)questions\/[^/]+\.json$/.test(path)) takeList(questionSchema, file, bundle.questions);
      else if (/(^|\/)lessons\/[^/]+\.md$/.test(path)) take(lessonSchema, parseLesson(name.slice(0, -3), file.text), bundle.lessons, path);
    } catch (err) {
      errors.push(`${path}: ${(err as Error).message}`);
    }
  }

  const dup = (label: string, ids: string[]) => {
    const seen = new Set<string>();
    for (const id of ids) seen.has(id) ? errors.push(`${label} ${id}: ซ้ำกันในไฟล์ที่นำเข้า`) : seen.add(id);
  };
  dup('หัวข้อ', bundle.topics.map((t) => t.slug));
  dup('บทเรียน', bundle.lessons.map((l) => l.slug));
  dup('ข้อสอบ', bundle.questions.map((q) => q.id));
  dup('ชุดข้อสอบ', bundle.exams.map((e) => e.slug));

  if (errors.length) throw new HttpError(422, 'ไฟล์เนื้อหามีข้อผิดพลาด ยังไม่ได้บันทึกอะไร', errors);
  return bundle;
}

/** หา id จาก slug ทั้งชุด แล้วรวบรวมตัวที่ไม่มีอยู่จริงเป็นข้อผิดพลาดเดียว */
async function idsOf(db: Db, table: 'topics' | 'lessons' | 'questions', keys: string[]): Promise<Map<string, number>> {
  const col = table === 'questions' ? 'code' : 'slug';
  const found = await rows<{ id: number; key: string }>(db, `SELECT id, ${col} AS key FROM ${table} WHERE ${col} = ANY($1)`, [keys]);
  return new Map(found.map((r) => [r.key, r.id]));
}

export async function saveBundle(db: Db, b: Bundle): Promise<ImportResult> {
  if (b.credits) await db.query(`INSERT INTO pages (slug, body_md) VALUES ('credits', $1) ON CONFLICT (slug) DO UPDATE SET body_md = excluded.body_md`, [b.credits]);
  // แถวหลักก่อน แล้วค่อยผูกความสัมพันธ์ ไฟล์จึงอ้างถึงกันได้ทุกทิศทาง
  await db.query(
    `INSERT INTO topics (slug, position, title_th, title_en, summary_th, published)
     SELECT slug, "order", title_th, title_en, summary_th, coalesce(published, true)
     FROM jsonb_to_recordset($1) AS x(slug text, "order" int, title_th text, title_en text, summary_th text, published boolean)
     ON CONFLICT (slug) DO UPDATE SET position = excluded.position, title_th = excluded.title_th, title_en = excluded.title_en,
       summary_th = excluded.summary_th, updated_at = now()`,
    [JSON.stringify(b.topics)],
  );
  await db.query(
    `INSERT INTO lessons (slug, title_th, title_en, summary_th, body_md, minutes, level, sources, published)
     SELECT slug, title_th, title_en, summary_th, body, minutes, level, sources, coalesce(published, true)
     FROM jsonb_to_recordset($1) AS x(slug text, title_th text, title_en text, summary_th text, body text, minutes int, level text, sources jsonb, published boolean)
     ON CONFLICT (slug) DO UPDATE SET title_th = excluded.title_th, title_en = excluded.title_en, summary_th = excluded.summary_th,
       body_md = excluded.body_md, minutes = excluded.minutes, level = excluded.level, sources = excluded.sources, updated_at = now()`,
    [JSON.stringify(b.lessons)],
  );
  await db.query(
    `INSERT INTO questions (code, type, difficulty, stem_en, stem_th, choices, answer, explanation_th, explanation_en, source, published)
     SELECT id, type, difficulty, stem_en, stem_th, choices, answer, explanation_th, explanation_en, source, coalesce(published, true)
     FROM jsonb_to_recordset($1) AS x(id text, type text, difficulty smallint, stem_en text, stem_th text, choices jsonb, answer text[],
       explanation_th text, explanation_en text, source jsonb, published boolean)
     ON CONFLICT (code) DO UPDATE SET type = excluded.type, difficulty = excluded.difficulty, stem_en = excluded.stem_en,
       stem_th = excluded.stem_th, choices = excluded.choices, answer = excluded.answer, explanation_th = excluded.explanation_th,
       explanation_en = excluded.explanation_en, source = excluded.source, updated_at = now()`,
    [JSON.stringify(b.questions)],
  );
  // ไม่ระบุ published = คงค่าเดิมไว้ เพื่อไม่ให้การนำเข้าซ้ำเปิดสิ่งที่ผู้ดูแลซ่อน
  for (const [table, col, list] of [
    ['topics', 'slug', b.topics.map((t) => ({ key: t.slug, published: t.published }))],
    ['lessons', 'slug', b.lessons.map((l) => ({ key: l.slug, published: l.published }))],
    ['questions', 'code', b.questions.map((q) => ({ key: q.id, published: q.published }))],
  ] as const) {
    await db.query(
      `UPDATE ${table} t SET published = x.published
       FROM jsonb_to_recordset($1) AS x(key text, published boolean) WHERE t.${col} = x.key AND x.published IS NOT NULL`,
      [JSON.stringify(list)],
    );
  }

  const topicIds = await idsOf(db, 'topics', [
    ...b.topics.flatMap((t) => [t.slug, ...(t.parent ? [t.parent] : [])]),
    ...b.questions.flatMap((q) => q.topics),
    ...b.exams.flatMap((e) => [e.topic, ...e.domains.map((d) => d.topic)]),
  ]);
  const lessonIds = await idsOf(db, 'lessons', [
    ...b.lessons.map((l) => l.slug),
    ...b.topics.flatMap((t) => t.lessons),
    ...b.questions.flatMap((q) => (q.lesson ? [q.lesson] : [])),
  ]);
  const questionIds = await idsOf(db, 'questions', [...b.questions.map((q) => q.id), ...b.lessons.flatMap((l) => l.quiz)]);

  const errors: string[] = [];
  const ref = (map: Map<string, number>, key: string, label: string) => {
    const id = map.get(key);
    if (id === undefined) errors.push(`${label} อ้างถึง ${key} ซึ่งไม่มีอยู่`);
    return id;
  };

  const parents = b.topics.map((t) => ({ id: topicIds.get(t.slug), parent: t.parent ? ref(topicIds, t.parent, `หัวข้อ ${t.slug}`) : null }));
  const topicLessons = b.topics.flatMap((t) =>
    t.lessons.map((l, i) => ({ a: topicIds.get(t.slug), b: ref(lessonIds, l, `หัวข้อ ${t.slug}`), position: i })));
  const quiz = b.lessons.flatMap((l) =>
    l.quiz.map((q, i) => ({ a: lessonIds.get(l.slug), b: ref(questionIds, q, `บทเรียน ${l.slug}`), position: i })));
  const questionTopics = b.questions.flatMap((q) =>
    q.topics.map((t) => ({ a: questionIds.get(q.id), b: ref(topicIds, t, `ข้อสอบ ${q.id}`) })));
  const questionLessons = b.questions.map((q) => ({ a: questionIds.get(q.id), b: q.lesson ? ref(lessonIds, q.lesson, `ข้อสอบ ${q.id}`) : null }));
  for (const e of b.exams) for (const t of [e.topic, ...e.domains.map((d) => d.topic)]) ref(topicIds, t, `ชุดข้อสอบ ${e.slug}`);
  if (errors.length) throw new HttpError(422, 'เนื้อหาอ้างถึงกันไม่ครบ ยังไม่ได้บันทึกอะไร', errors);

  await db.query('UPDATE topics t SET parent_id = x.parent FROM jsonb_to_recordset($1) AS x(id bigint, parent bigint) WHERE t.id = x.id', [JSON.stringify(parents)]);
  const cycle = await one<{ slug: string }>(
    db,
    `WITH RECURSIVE r AS (SELECT id FROM topics WHERE parent_id IS NULL UNION SELECT t.id FROM topics t JOIN r ON t.parent_id = r.id)
     SELECT slug FROM topics WHERE id NOT IN (SELECT id FROM r) LIMIT 1`,
  );
  if (cycle) throw new HttpError(422, `หัวข้อ ${cycle.slug} เป็นหัวข้อย่อยของตัวเองไม่ได้`);

  const link = async (table: string, colA: string, colB: string, owners: (number | undefined)[], links: object[], ordered: boolean) => {
    await db.query(`DELETE FROM ${table} WHERE ${colA} = ANY($1)`, [owners]);
    await db.query(
      `INSERT INTO ${table} (${colA}, ${colB}${ordered ? ', position' : ''})
       SELECT a, b${ordered ? ', position' : ''} FROM jsonb_to_recordset($1) AS x(a bigint, b bigint, position int)`,
      [JSON.stringify(links)],
    );
  };
  await link('topic_lessons', 'topic_id', 'lesson_id', b.topics.map((t) => topicIds.get(t.slug)), topicLessons, true);
  await link('lesson_questions', 'lesson_id', 'question_id', b.lessons.map((l) => lessonIds.get(l.slug)), quiz, true);
  await link('question_topics', 'question_id', 'topic_id', b.questions.map((q) => questionIds.get(q.id)), questionTopics, false);
  await db.query('UPDATE questions q SET lesson_id = x.b FROM jsonb_to_recordset($1) AS x(a bigint, b bigint) WHERE q.id = x.a', [JSON.stringify(questionLessons)]);

  for (const e of b.exams) {
    const exam = await one<{ id: number }>(
      db,
      `INSERT INTO exams (slug, topic_id, title_th, title_en, summary_th, min_questions, max_questions, minutes, pass_score, max_score,
         adaptive, allow_back, notes_th, source, published)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,coalesce($15, true))
       ON CONFLICT (slug) DO UPDATE SET topic_id = $2, title_th = $3, title_en = $4, summary_th = $5, min_questions = $6, max_questions = $7,
         minutes = $8, pass_score = $9, max_score = $10, adaptive = $11, allow_back = $12, notes_th = $13, source = $14,
         published = coalesce($15, exams.published), updated_at = now()
       RETURNING id`,
      [e.slug, topicIds.get(e.topic), e.title_th, e.title_en, e.summary_th, e.min_questions, e.max_questions, e.minutes, e.pass_score,
        e.max_score, e.adaptive, e.allow_back, e.notes_th, JSON.stringify(e.source), e.published ?? null],
    );
    await db.query('DELETE FROM exam_domains WHERE exam_id = $1', [exam!.id]);
    for (const [i, d] of e.domains.entries()) {
      await db.query('INSERT INTO exam_domains (exam_id, topic_id, weight, position) VALUES ($1,$2,$3,$4)', [exam!.id, topicIds.get(d.topic), d.weight, i]);
    }
  }
  return { topics: b.topics.length, lessons: b.lessons.length, questions: b.questions.length, exams: b.exams.length };
}

export async function importFiles(files: SourceFile[]): Promise<ImportResult> {
  const bundle = parseFiles(files);
  return tx((db) => saveBundle(db, bundle));
}
