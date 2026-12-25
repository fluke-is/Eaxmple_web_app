import { Router } from 'express';
import { z } from 'zod';
import { one, pool, rows, tx } from './db.js';
import { HttpError, notFound } from './errors.js';
import { importFiles, saveBundle } from './importer.js';
import { lessonSchema, questionSchema, topicSchema } from './schemas.js';

/** ตรวจสิทธิ์ที่ app.ts ก่อนถึง router นี้ */
export const adminRouter = Router();

const empty = { topics: [], lessons: [], questions: [], exams: [] };

const TOPIC_SQL = `SELECT t.slug, p.slug AS parent, t.position AS "order", t.title_th, t.title_en, t.summary_th, t.published,
  coalesce((SELECT json_agg(l.slug ORDER BY tl.position) FROM topic_lessons tl JOIN lessons l ON l.id = tl.lesson_id WHERE tl.topic_id = t.id), '[]') AS lessons
  FROM topics t LEFT JOIN topics p ON p.id = t.parent_id`;

adminRouter.get('/topics', async (_req, res) => {
  res.json(await rows(pool, `${TOPIC_SQL} ORDER BY t.position, t.id`));
});
adminRouter.put('/topics/:slug', async (req, res) => {
  const topic = topicSchema.parse({ ...req.body, slug: req.params.slug });
  await tx((db) => saveBundle(db, { ...empty, topics: [topic] }));
  res.json({ slug: topic.slug });
});
adminRouter.delete('/topics/:slug', async (req, res) => {
  try {
    const gone = await one(pool, 'DELETE FROM topics WHERE slug = $1 RETURNING id', [req.params.slug]);
    if (!gone) throw notFound('หัวข้อนี้');
  } catch (err) {
    if ((err as { code?: string }).code === '23503') throw new HttpError(409, 'ลบไม่ได้ เพราะยังมีหัวข้อย่อยหรือชุดข้อสอบใช้หัวข้อนี้อยู่ ย้ายออกก่อนหรือเลือกซ่อนแทน');
    throw err;
  }
  res.status(204).end();
});

adminRouter.get('/lessons', async (_req, res) => {
  res.json(await rows(pool, 'SELECT slug, title_th, published, updated_at FROM lessons ORDER BY updated_at DESC, id'));
});
adminRouter.get('/lessons/:slug', async (req, res) => {
  const lesson = await one(
    pool,
    `SELECT l.slug, l.title_th, l.title_en, l.summary_th, l.body_md AS body, l.minutes, l.level, l.sources, l.published,
       coalesce((SELECT json_agg(q.code ORDER BY lq.position) FROM lesson_questions lq JOIN questions q ON q.id = lq.question_id WHERE lq.lesson_id = l.id), '[]') AS quiz
     FROM lessons l WHERE l.slug = $1`,
    [req.params.slug],
  );
  if (!lesson) throw notFound('บทเรียนนี้');
  res.json(lesson);
});
adminRouter.put('/lessons/:slug', async (req, res) => {
  const lesson = lessonSchema.parse({ ...req.body, slug: req.params.slug });
  await tx((db) => saveBundle(db, { ...empty, lessons: [lesson] }));
  res.json({ slug: lesson.slug });
});

adminRouter.get('/questions', async (req, res) => {
  const q = z.object({ search: z.string().max(200).default(''), topic: z.string().default(''), page: z.coerce.number().int().min(1).max(10_000).default(1) }).parse(req.query);
  const list = await rows<{ total: number }>(
    pool,
    `SELECT q.code AS id, q.stem_en, q.difficulty, q.published, count(*) OVER () AS total
     FROM questions q
     WHERE ($1 = '' OR strpos(lower(q.stem_en), lower($1)) > 0 OR strpos(q.stem_th, $1) > 0 OR strpos(q.code, lower($1)) > 0)
       AND ($2 = '' OR EXISTS (SELECT 1 FROM question_topics qt JOIN topics t ON t.id = qt.topic_id WHERE qt.question_id = q.id AND t.slug = $2))
     ORDER BY q.code LIMIT 30 OFFSET $3`,
    [q.search, q.topic, (q.page - 1) * 30],
  );
  res.json({ total: list[0]?.total ?? 0, page: q.page, items: list.map(({ total: _t, ...r }) => r) });
});
adminRouter.get('/questions/:id', async (req, res) => {
  const question = await one(
    pool,
    `SELECT q.code AS id, q.type, q.difficulty, q.stem_en, q.stem_th, q.choices, q.answer, q.explanation_th, q.explanation_en, q.source, q.published,
       l.slug AS lesson, (SELECT json_agg(t.slug ORDER BY t.slug) FROM question_topics qt JOIN topics t ON t.id = qt.topic_id WHERE qt.question_id = q.id) AS topics
     FROM questions q LEFT JOIN lessons l ON l.id = q.lesson_id WHERE q.code = $1`,
    [req.params.id],
  );
  if (!question) throw notFound('ข้อสอบนี้');
  res.json(question);
});
adminRouter.put('/questions/:id', async (req, res) => {
  const question = questionSchema.parse({ ...req.body, id: req.params.id });
  await tx((db) => saveBundle(db, { ...empty, questions: [question] }));
  res.json({ id: question.id });
});

const filesBody = z.object({ files: z.array(z.object({ path: z.string().max(500), text: z.string() })).min(1, 'ไม่พบไฟล์เนื้อหาในโฟลเดอร์ที่เลือก').max(5000) });
adminRouter.post('/import', async (req, res) => {
  res.json(await importFiles(filesBody.parse(req.body).files));
});
