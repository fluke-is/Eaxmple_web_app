import { randomInt } from 'node:crypto';
import { Router, type Response } from 'express';
import { z } from 'zod';
import { adaptiveScore, allocate, difficultyOrder, playableQuestions, shouldStop } from './adaptive.js';
import { currentLearner, ensureLearner } from './auth.js';
import { one, pool, rows, tx, type Db } from './db.js';
import { HttpError, notFound } from './errors.js';

type Attempt = {
  id: string; mode: 'practice' | 'simulation'; title_th: string; exam_id: number | null; exam_slug: string | null; topic_slugs: string[];
  min_questions: number; max_questions: number; pass_score: number | null; max_score: number | null;
  adaptive: boolean; allow_back: boolean; thai_help: boolean;
  started_at: Date; expires_at: Date | null; finished_at: Date | null; score: number | null; passed: boolean | null;
};
type Choice = { key: string; en: string; th: string; why_th?: string | null };
type Item = {
  seq: number; flagged: boolean; response: string[] | null; correct: boolean | null; choice_order: string[];
  domain: string | null; domain_title: string | null; domain_position: number | null;
  code: string; type: 'single' | 'multiple'; difficulty: number; stem_en: string; stem_th: string; choices: Choice[]; answer: string[];
  explanation_th: string; explanation_en: string | null; source: unknown; lesson_slug: string | null; lesson_title: string | null;
};
type PoolQuestion = { id: number; difficulty: number; keys: string[]; domain: number };

export const attemptsRouter = Router();

function shuffle<T>(list: T[]): T[] {
  const a = [...list];
  for (let i = a.length - 1; i > 0; i--) {
    const j = randomInt(i + 1);
    [a[i], a[j]] = [a[j]!, a[i]!];
  }
  return a;
}

const sameSet = (a: string[], b: string[]) => a.length === b.length && a.every((x) => b.includes(x));

// ---------- อ่านรอบทำข้อสอบ ----------

const ATTEMPT_SQL = `SELECT a.*, e.slug AS exam_slug FROM attempts a LEFT JOIN exams e ON e.id = a.exam_id`;

/** ล็อกแถวไว้ตลอด transaction การกดซ้ำหรือเปิดสองแท็บจึงเรียงคิวกัน */
async function lockAttempt(db: Db, id: string, res: Response): Promise<Attempt> {
  const learner = currentLearner(res);
  const attempt = z.uuid().safeParse(id).success && learner
    ? await one<Attempt>(db, `${ATTEMPT_SQL} WHERE a.id = $1 AND a.learner_id = $2 FOR UPDATE OF a`, [id, learner.id])
    : undefined;
  if (!attempt) throw notFound('รอบทำข้อสอบนี้');
  return attempt;
}

const loadItems = (db: Db, id: string) =>
  rows<Item>(
    db,
    `SELECT i.seq, i.flagged, i.response, i.correct, i.choice_order, d.slug AS domain, d.title_th AS domain_title, d.position AS domain_position,
       q.code, q.type, q.difficulty, q.stem_en, q.stem_th, q.choices, q.answer, q.explanation_th, q.explanation_en, q.source,
       l.slug AS lesson_slug, l.title_th AS lesson_title
     FROM attempt_items i JOIN questions q ON q.id = i.question_id
     LEFT JOIN topics d ON d.id = i.domain_topic_id LEFT JOIN lessons l ON l.id = q.lesson_id AND l.published
     WHERE i.attempt_id = $1 ORDER BY i.seq`,
    [id],
  );

/** เฉลยออกจากเซิร์ฟเวอร์เฉพาะเมื่อ reveal เป็นจริงเท่านั้น */
function itemView(item: Item, thai: boolean, reveal: boolean) {
  const byKey = new Map(item.choices.map((c) => [c.key, c]));
  const choices = item.choice_order.flatMap((k) => byKey.get(k) ?? []);
  return {
    seq: item.seq,
    flagged: item.flagged,
    response: item.response,
    question: {
      type: item.type,
      pick: item.type === 'multiple' ? item.answer.length : 1,
      stem_en: item.stem_en,
      stem_th: thai ? item.stem_th : null,
      choices: choices.map((c) => ({ key: c.key, en: c.en, th: thai ? c.th : null })),
    },
    reveal: reveal
      ? {
          correct: item.correct ?? false,
          answer: item.answer,
          explanation_th: item.explanation_th,
          explanation_en: item.explanation_en,
          why: Object.fromEntries(choices.map((c) => [c.key, c.why_th ?? null])),
          code: item.code,
          difficulty: item.difficulty,
          domain: item.domain_title,
          source: item.source,
          lesson: item.lesson_slug ? { slug: item.lesson_slug, title_th: item.lesson_title } : null,
        }
      : null,
  };
}

function attemptView(a: Attempt, items: Item[]) {
  const done = a.finished_at !== null;
  const practice = a.mode === 'practice';
  const visible = done || practice || a.allow_back ? items : items.filter((i) => i.response === null).slice(0, 1);
  const domains = new Map<string, { slug: string; title_th: string; position: number; correct: number; total: number }>();
  if (done) {
    for (const i of items) {
      if (!i.domain) continue;
      const d = domains.get(i.domain) ?? { slug: i.domain, title_th: i.domain_title!, position: i.domain_position!, correct: 0, total: 0 };
      d.total++;
      if (i.correct) d.correct++;
      domains.set(i.domain, d);
    }
  }
  return {
    id: a.id, mode: a.mode, title_th: a.title_th, exam: a.exam_slug, topics: a.topic_slugs,
    adaptive: a.adaptive, allow_back: a.allow_back, thai_help: a.thai_help,
    min_questions: a.min_questions, max_questions: a.max_questions,
    started_at: a.started_at, finished_at: a.finished_at,
    // เวลาที่เหลือคำนวณที่เซิร์ฟเวอร์ นาฬิกาเครื่องผู้ใช้ผิดก็ไม่มีผล
    seconds_left: a.expires_at && !done ? Math.max(0, Math.ceil((a.expires_at.getTime() - Date.now()) / 1000)) : null,
    answered: items.filter((i) => i.response !== null).length,
    items: visible.map((i) => itemView(i, practice || done || a.thai_help, done || (practice && i.response !== null))),
    result: done
      ? {
          correct: items.filter((i) => i.correct).length,
          total: items.length,
          score: a.score, passed: a.passed, pass_score: a.pass_score, max_score: a.max_score,
          domains: [...domains.values()].sort((x, y) => x.position - y.position).map(({ position: _p, ...d }) => d),
        }
      : null,
  };
}

// ---------- จบรอบ ----------

async function finish(db: Db, a: Attempt): Promise<void> {
  let score: number | null = null;
  let passed: boolean | null = null;
  if (a.mode === 'simulation') {
    const items = await loadItems(db, a.id);
    const answered = items.filter((i) => i.response !== null).map((i) => ({ difficulty: i.difficulty, correct: i.correct! }));
    if (a.adaptive) {
      // ข้อที่เปิดค้างไว้โดยไม่ตอบไม่นำมาคิดความสามารถ
      await db.query('DELETE FROM attempt_items WHERE attempt_id = $1 AND response IS NULL', [a.id]);
      ({ score, passed } = adaptiveScore(answered, a.min_questions, a.pass_score!, a.max_score!));
    } else {
      score = Math.round((answered.filter((i) => i.correct).length / items.length) * a.max_score!);
      passed = score >= a.pass_score!;
    }
  } else {
    await db.query('DELETE FROM attempt_items WHERE attempt_id = $1 AND response IS NULL', [a.id]);
  }
  const ended = await one<{ finished_at: Date }>(
    db,
    'UPDATE attempts SET finished_at = LEAST(now(), coalesce(expires_at, now())), score = $2, passed = $3 WHERE id = $1 RETURNING finished_at',
    [a.id, score, passed],
  );
  Object.assign(a, { finished_at: ended!.finished_at, score, passed });
}

const expired = (a: Attempt) => a.finished_at === null && a.expires_at !== null && a.expires_at.getTime() <= Date.now();

// ---------- เริ่มรอบ ----------

const MAX_PRACTICE = 500;
const topicSlugs = z.array(z.string().max(100)).min(1).max(100);
const filter = z.enum(['all', 'new', 'wrong']).default('all');

const startBody = z.discriminatedUnion('mode', [
  z.object({
    mode: z.literal('practice'),
    topics: topicSlugs.optional(),
    lesson: z.string().optional(),
    count: z.number().int().min(1).max(MAX_PRACTICE).default(10),
    difficulty: z.union([z.literal(1), z.literal(2), z.literal(3)]).nullish(),
    filter,
  }).refine((b) => Boolean(b.topics) !== Boolean(b.lesson), 'เลือกหัวข้อหรือบทเรียนอย่างใดอย่างหนึ่ง'),
  z.object({ mode: z.literal('simulation'), exam: z.string(), thai_help: z.boolean().default(false) }),
]);

async function addItems(db: Db, attemptId: string, fromSeq: number, questions: (Omit<PoolQuestion, 'domain' | 'difficulty'> & { domain: number | null })[]) {
  await db.query(
    `INSERT INTO attempt_items (attempt_id, seq, question_id, domain_topic_id, choice_order)
     SELECT $1, seq, question, domain, choices FROM jsonb_to_recordset($2) AS x(seq int, question bigint, domain bigint, choices text[])`,
    [attemptId, JSON.stringify(questions.map((q, i) => ({ seq: fromSeq + i, question: q.id, domain: q.domain, choices: shuffle(q.keys) })))],
  );
}

const KEYS_SQL = `ARRAY(SELECT c->>'key' FROM jsonb_array_elements(q.choices) c)`;

// คำตอบครั้งล่าสุดของผู้เรียน ($1) ต่อโจทย์แต่ละข้อ
const LATEST_SQL = `SELECT DISTINCT ON (i.question_id) i.question_id, i.correct
  FROM attempts a JOIN attempt_items i ON i.attempt_id = a.id
  WHERE a.learner_id = $1 AND i.answered_at IS NOT NULL ORDER BY i.question_id, i.answered_at DESC`;

/** โจทย์ที่ตรงเงื่อนไข: $1 ผู้เรียน, $2 หัวข้อ (รวมหัวข้อย่อย), $3 บทเรียน, $4 ความยาก, $5 ตัวกรอง */
const PRACTICE_SQL = `FROM questions q LEFT JOIN (${LATEST_SQL}) last ON last.question_id = q.id
  WHERE q.published
    AND ($2::bigint[] IS NULL OR q.id IN (SELECT qt.question_id FROM question_topics qt
      WHERE qt.topic_id IN (SELECT s FROM unnest($2::bigint[]) r, topic_subtree(r) s)))
    AND ($3::bigint IS NULL OR q.id IN (SELECT question_id FROM lesson_questions WHERE lesson_id = $3))
    AND ($4::int IS NULL OR q.difficulty = $4)
    AND CASE $5 WHEN 'new' THEN last.correct IS NULL WHEN 'wrong' THEN last.correct = false ELSE true END`;

type Scope = { id: number; slug: string; title_th: string };

async function findTopics(slugs: string[]): Promise<Scope[]> {
  const wanted = [...new Set(slugs)];
  const found = await rows<Scope>(pool, 'SELECT id, slug, title_th FROM topics WHERE slug = ANY($1) AND published ORDER BY position, id', [wanted]);
  if (found.length !== wanted.length) throw notFound('หัวข้อที่เลือก');
  return found;
}

const practiceTitle = (t: Scope[]) => (t.length <= 2 ? t.map((x) => x.title_th).join(' และ ') : `${t[0]!.title_th} และอีก ${t.length - 1} หัวข้อ`);

async function startPractice(res: Response, body: Extract<z.infer<typeof startBody>, { mode: 'practice' }>): Promise<string> {
  const topics = body.topics ? await findTopics(body.topics) : [];
  const lesson = body.lesson ? await one<Scope>(pool, 'SELECT id, slug, title_th FROM lessons WHERE slug = $1 AND published', [body.lesson]) : undefined;
  if (body.lesson && !lesson) throw notFound('บทเรียนนี้');

  // ผลแยกตามหัวข้อ: เลือกหัวข้อเดียวแยกตามหัวข้อย่อย เลือกหลายหัวข้อแยกตามหัวข้อที่เลือก
  const picked = await rows<{ id: number; keys: string[]; domain: number | null }>(
    pool,
    `SELECT q.id, ${KEYS_SQL} AS keys,
       (SELECT c.id FROM topics c WHERE CASE WHEN cardinality($2::bigint[]) = 1 THEN c.parent_id = ANY($2) ELSE c.id = ANY($2) END
          AND EXISTS (SELECT 1 FROM question_topics x WHERE x.question_id = q.id AND x.topic_id IN (SELECT topic_subtree(c.id)))
          ORDER BY c.position, c.id LIMIT 1) AS domain
     ${PRACTICE_SQL} ORDER BY random() LIMIT $6`,
    [currentLearner(res)?.id ?? null, lesson ? null : topics.map((t) => t.id), lesson?.id ?? null, body.difficulty ?? null, body.filter, lesson ? MAX_PRACTICE : body.count],
  );
  if (!picked.length) {
    throw new HttpError(409, {
      all: 'ยังไม่มีข้อสอบตามที่เลือก',
      new: 'ทำครบทุกข้อตามที่เลือกแล้ว ลองเปลี่ยนเป็นข้อทั้งหมด',
      wrong: 'ไม่มีข้อที่ตอบผิดค้างอยู่ตามที่เลือก',
    }[body.filter]);
  }
  const learner = await ensureLearner(res);
  return tx(async (db) => {
    const a = await one<{ id: string }>(
      db,
      `INSERT INTO attempts (learner_id, mode, title_th, topic_id, topic_slugs, min_questions, max_questions) VALUES ($1, 'practice', $2, $3, $4, $5, $5) RETURNING id`,
      [learner.id, lesson?.title_th ?? practiceTitle(topics), topics.length === 1 ? topics[0]!.id : null, topics.map((t) => t.slug), picked.length],
    );
    await addItems(db, a!.id, 1, picked);
    return a!.id;
  });
}

/** ข้อสอบที่ใช้ได้ของชุดนี้ แต่ละข้อนับในโดเมนเดียว */
async function examPool(db: Db, examId: number, excludeAttempt: string | null) {
  const domains = await rows<{ id: number; weight: number }>(db, 'SELECT topic_id AS id, weight FROM exam_domains WHERE exam_id = $1 ORDER BY position', [examId]);
  const questions = await rows<PoolQuestion>(
    db,
    `SELECT DISTINCT ON (q.id) q.id, q.difficulty, ${KEYS_SQL} AS keys, d.topic_id AS domain
     FROM exam_domains d JOIN question_topics qt ON qt.topic_id IN (SELECT topic_subtree(d.topic_id))
     JOIN questions q ON q.id = qt.question_id AND q.published
     WHERE d.exam_id = $1 AND NOT EXISTS (SELECT 1 FROM attempt_items i WHERE i.attempt_id = $2 AND i.question_id = q.id)
     ORDER BY q.id, d.position`,
    [examId, excludeAttempt],
  );
  return { domains, questions };
}

/** ข้อถัดไปของแบบ adaptive: โดเมนที่ยังขาดสัดส่วนที่สุด แล้วเลือกความยากใกล้ความสามารถ */
async function nextAdaptive(db: Db, examId: number, attemptId: string, items: Item[]): Promise<PoolQuestion | undefined> {
  const { domains, questions } = await examPool(db, examId, attemptId);
  const served = await rows<{ domain: number; n: number }>(db, 'SELECT domain_topic_id AS domain, count(*) AS n FROM attempt_items WHERE attempt_id = $1 GROUP BY 1', [attemptId]);
  const next = items.length + 1;
  const domain = domains
    .filter((d) => questions.some((q) => q.domain === d.id))
    .map((d) => ({ id: d.id, gap: (d.weight * next) / 100 - (served.find((s) => s.domain === d.id)?.n ?? 0) }))
    .sort((a, b) => b.gap - a.gap)[0];
  if (!domain) return undefined;
  const candidates = shuffle(questions.filter((q) => q.domain === domain.id));
  const order = difficultyOrder(items.map((i) => ({ difficulty: i.difficulty, correct: i.correct! })));
  return candidates.sort((a, b) => order.indexOf(a.difficulty) - order.indexOf(b.difficulty))[0];
}

async function startSimulation(res: Response, body: Extract<z.infer<typeof startBody>, { mode: 'simulation' }>): Promise<string> {
  const exam = await one<{
    id: number; topic_id: number; title_th: string; min_questions: number; max_questions: number; minutes: number;
    pass_score: number; max_score: number; adaptive: boolean; allow_back: boolean;
  }>(pool, 'SELECT * FROM exams WHERE slug = $1 AND published', [body.exam]);
  if (!exam) throw notFound('ชุดข้อสอบนี้');
  const { domains, questions } = await examPool(pool, exam.id, null);
  if (!questions.length) throw new HttpError(409, 'ชุดนี้ยังไม่มีข้อสอบในคลัง');

  // คลังยังไม่ครบจำนวนจริง: ลดจำนวนข้อโดยรักษาสัดส่วนโดเมน และลดเวลาตามสัดส่วน
  const max = playableQuestions(exam.max_questions, domains.map((d) => ({ weight: d.weight, available: questions.filter((q) => q.domain === d.id).length })));
  const min = Math.min(exam.min_questions, max);
  const minutes = Math.ceil((exam.minutes * max) / exam.max_questions);
  const learner = await ensureLearner(res);

  return tx(async (db) => {
    const a = await one<{ id: string }>(
      db,
      `INSERT INTO attempts (learner_id, mode, title_th, topic_id, exam_id, min_questions, max_questions, pass_score, max_score, adaptive, allow_back, thai_help, expires_at)
       VALUES ($1, 'simulation', $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, now() + make_interval(mins => $12)) RETURNING id`,
      [learner.id, exam.title_th, exam.topic_id, exam.id, min, max, exam.pass_score, exam.max_score, exam.adaptive, exam.allow_back, body.thai_help, minutes],
    );
    if (exam.adaptive) {
      await addItems(db, a!.id, 1, [(await nextAdaptive(db, exam.id, a!.id, []))!]);
    } else {
      const groups = domains.map((d) => shuffle(questions.filter((q) => q.domain === d.id)));
      const counts = allocate(max, domains.map((d, i) => ({ weight: d.weight, available: groups[i]!.length })));
      await addItems(db, a!.id, 1, shuffle(groups.flatMap((g, i) => g.slice(0, counts[i]))));
    }
    return a!.id;
  });
}

// ---------- เส้นทาง ----------

attemptsRouter.post('/attempts', async (req, res) => {
  const body = startBody.parse(req.body);
  const id = body.mode === 'practice' ? await startPractice(res, body) : await startSimulation(res, body);
  res.status(201).json({ id });
});

const listParam = z.preprocess((v) => (typeof v === 'string' ? v.split(',') : v), topicSlugs);
const countQuery = z.object({ topics: listParam, difficulty: z.coerce.number().int().min(1).max(3).optional(), filter });

/** จำนวนข้อที่จะได้จากตัวเลือกนี้ ข้อที่อยู่หลายหัวข้อนับครั้งเดียว */
attemptsRouter.get('/practice/count', async (req, res) => {
  const q = countQuery.parse(req.query);
  const topics = await findTopics(q.topics);
  const found = await one<{ count: number }>(pool, `SELECT count(*) AS count ${PRACTICE_SQL}`, [
    currentLearner(res)?.id ?? null, topics.map((t) => t.id), null, q.difficulty ?? null, q.filter,
  ]);
  res.json(found);
});

/** ความคืบหน้าต่อหัวข้อ นับจากคำตอบล่าสุดของแต่ละข้อ */
attemptsRouter.get('/practice/progress', async (_req, res) => {
  const learner = currentLearner(res);
  if (!learner) {
    res.json({});
    return;
  }
  const list = await rows<{ slug: string; tried: number; correct: number }>(
    pool,
    `WITH last AS (${LATEST_SQL})
     SELECT t.slug, count(DISTINCT q.id) AS tried, count(DISTINCT q.id) FILTER (WHERE last.correct) AS correct
     FROM topics t JOIN question_topics qt ON qt.topic_id IN (SELECT topic_subtree(t.id))
     JOIN questions q ON q.id = qt.question_id AND q.published JOIN last ON last.question_id = q.id
     WHERE t.published GROUP BY t.id`,
    [learner.id],
  );
  res.json(Object.fromEntries(list.map(({ slug, ...p }) => [slug, p])));
});

attemptsRouter.get('/attempts', async (_req, res) => {
  const learner = currentLearner(res);
  if (!learner) {
    res.json([]);
    return;
  }
  res.json(
    await rows(
      pool,
      `SELECT a.id, a.mode, a.title_th, a.started_at, a.score, a.passed, a.max_score, a.max_questions,
         (a.finished_at IS NOT NULL OR coalesce(a.expires_at <= now(), false)) AS finished,
         count(i.response) AS answered, count(*) FILTER (WHERE i.correct) AS correct, count(i.seq) AS total
       FROM attempts a LEFT JOIN attempt_items i ON i.attempt_id = a.id
       WHERE a.learner_id = $1 GROUP BY a.id ORDER BY a.started_at DESC LIMIT 50`,
      [learner.id],
    ),
  );
});

attemptsRouter.get('/attempts/:id', async (req, res) => {
  res.json(
    await tx(async (db) => {
      const a = await lockAttempt(db, req.params.id, res);
      if (expired(a)) await finish(db, a);
      return attemptView(a, await loadItems(db, a.id));
    }),
  );
});

const answerBody = z.object({ seq: z.number().int().positive(), response: z.array(z.string()).min(1, 'เลือกคำตอบก่อน').max(6) });

attemptsRouter.post('/attempts/:id/answers', async (req, res) => {
  const { seq, response } = answerBody.parse(req.body);
  res.json(
    await tx(async (db) => {
      const a = await lockAttempt(db, req.params.id, res);
      if (expired(a)) await finish(db, a);
      let items = await loadItems(db, a.id);
      // หมดเวลาพอดีหรือส่งซ้ำ: ตอบด้วยสถานะล่าสุดแทนการแจ้งข้อผิดพลาด
      if (a.finished_at) return attemptView(a, items);
      const item = items.find((i) => i.seq === seq);
      if (!item) throw notFound('ข้อนี้');
      const locked = a.mode === 'practice' || !a.allow_back;
      if (locked && item.response) return attemptView(a, items);
      if (a.mode === 'simulation' && !a.allow_back && items.find((i) => i.response === null)?.seq !== seq) {
        throw new HttpError(409, 'ต้องตอบข้อปัจจุบันก่อน');
      }
      if (new Set(response).size !== response.length || !response.every((r) => item.choice_order.includes(r))) throw new HttpError(400, 'ตัวเลือกไม่ถูกต้อง');
      if (item.type === 'single' && response.length !== 1) throw new HttpError(400, 'ข้อนี้เลือกได้คำตอบเดียว');

      await db.query('UPDATE attempt_items SET response = $3, correct = $4, answered_at = now() WHERE attempt_id = $1 AND seq = $2', [
        a.id, seq, response, sameSet(response, item.answer),
      ]);
      items = await loadItems(db, a.id);

      if (a.mode === 'simulation' && !a.allow_back) {
        const graded = items.filter((i) => i.response !== null).map((i) => ({ difficulty: i.difficulty, correct: i.correct! }));
        if (a.adaptive) {
          const next = !shouldStop(graded, a.min_questions, a.max_questions) && a.exam_id ? await nextAdaptive(db, a.exam_id, a.id, items) : undefined;
          if (next) await addItems(db, a.id, items.length + 1, [next]);
          else await finish(db, a);
        } else if (graded.length === items.length) {
          await finish(db, a);
        }
        items = await loadItems(db, a.id);
      }
      return attemptView(a, items);
    }),
  );
});

attemptsRouter.put('/attempts/:id/flags/:seq', async (req, res) => {
  const { flagged } = z.object({ flagged: z.boolean() }).parse(req.body);
  await tx(async (db) => {
    const a = await lockAttempt(db, req.params.id, res);
    if (a.finished_at || expired(a)) return;
    await db.query('UPDATE attempt_items SET flagged = $3 WHERE attempt_id = $1 AND seq = $2', [a.id, z.coerce.number().int().parse(req.params.seq), flagged]);
  });
  res.json({ flagged });
});

attemptsRouter.post('/attempts/:id/finish', async (req, res) => {
  res.json(
    await tx(async (db) => {
      const a = await lockAttempt(db, req.params.id, res);
      if (!a.finished_at) await finish(db, a);
      return attemptView(a, await loadItems(db, a.id));
    }),
  );
});
