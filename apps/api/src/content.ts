import { Router } from 'express';
import { z } from 'zod';
import { playableQuestions } from './adaptive.js';
import { currentLearner, ensureLearner } from './auth.js';
import { one, pool, rows } from './db.js';
import { notFound } from './errors.js';

export const contentRouter = Router();

type TopicRow = { id: number; slug: string; parent_id: number | null; title_th: string; title_en: string; summary_th: string; lesson_count: number; done_count: number; question_count: number };
/** wire คือลำดับในหมู่พี่น้อง เว็บใช้เลือกสีประจำหัวข้อ */
type TopicNode = Omit<TopicRow, 'id' | 'parent_id'> & { wire: number; children: TopicNode[] };

/** จำนวนบทเรียนและข้อสอบนับรวมหัวข้อย่อย โดยไม่นับเนื้อหาที่ใช้ร่วมกันซ้ำ */
async function topicTree(learnerId: number | null): Promise<TopicNode[]> {
  const all = await rows<TopicRow>(
    pool,
    `SELECT t.id, t.slug, t.parent_id, t.title_th, t.title_en, t.summary_th,
       (SELECT count(DISTINCT l.id) FROM topic_lessons tl JOIN lessons l ON l.id = tl.lesson_id AND l.published
         WHERE tl.topic_id IN (SELECT topic_subtree(t.id))) AS lesson_count,
       (SELECT count(DISTINCT l.id) FROM topic_lessons tl JOIN lessons l ON l.id = tl.lesson_id AND l.published
         JOIN lesson_progress p ON p.lesson_id = l.id AND p.learner_id = $1
         WHERE tl.topic_id IN (SELECT topic_subtree(t.id))) AS done_count,
       (SELECT count(DISTINCT q.id) FROM question_topics qt JOIN questions q ON q.id = qt.question_id AND q.published
         WHERE qt.topic_id IN (SELECT topic_subtree(t.id))) AS question_count
     FROM topics t WHERE t.published ORDER BY t.position, t.id`,
    [learnerId],
  );
  const build = (parent: number | null): TopicNode[] =>
    all.filter((t) => t.parent_id === parent)
      .map(({ id, parent_id, ...t }, wire) => ({ ...t, wire, children: build(id) }));
  return build(null);
}

contentRouter.get('/topics', async (_req, res) => {
  res.json(await topicTree(currentLearner(res)?.id ?? null));
});

contentRouter.get('/topics/:slug', async (req, res) => {
  const learnerId = currentLearner(res)?.id ?? null;
  const path: TopicNode[] = [];
  const find = (nodes: TopicNode[]): boolean =>
    nodes.some((n) => {
      path.push(n);
      if (n.slug === req.params.slug || find(n.children)) return true;
      path.pop();
      return false;
    });
  if (!find(await topicTree(learnerId))) throw notFound('หัวข้อนี้');
  const topic = path.at(-1)!;
  const lessons = await rows(
    pool,
    `SELECT l.slug, l.title_th, l.title_en, l.summary_th, l.minutes, l.level, p.lesson_id IS NOT NULL AS done
     FROM topic_lessons tl JOIN topics t ON t.id = tl.topic_id JOIN lessons l ON l.id = tl.lesson_id AND l.published
     LEFT JOIN lesson_progress p ON p.lesson_id = l.id AND p.learner_id = $2
     WHERE t.slug = $1 ORDER BY tl.position`,
    [topic.slug, learnerId],
  );
  const exams = await rows(
    pool,
    'SELECT e.slug, e.title_th, e.summary_th FROM exams e JOIN topics t ON t.id = e.topic_id WHERE t.slug = $1 AND e.published ORDER BY e.id',
    [topic.slug],
  );
  res.json({ ...topic, breadcrumb: path.slice(0, -1).map(({ slug, title_th }) => ({ slug, title_th })), lessons, exams });
});

contentRouter.get('/lessons/:slug', async (req, res) => {
  const learnerId = currentLearner(res)?.id ?? null;
  const lesson = await one<{ id: number }>(
    pool,
    `SELECT l.id, l.slug, l.title_th, l.title_en, l.summary_th, l.body_md, l.minutes, l.level, l.sources, l.updated_at,
       EXISTS (SELECT 1 FROM lesson_progress p WHERE p.lesson_id = l.id AND p.learner_id = $2) AS done,
       (SELECT count(*) FROM lesson_questions lq JOIN questions q ON q.id = lq.question_id AND q.published WHERE lq.lesson_id = l.id) AS quiz_count
     FROM lessons l WHERE l.slug = $1 AND l.published`,
    [req.params.slug, learnerId],
  );
  if (!lesson) throw notFound('บทเรียนนี้');
  const topics = await rows<{ slug: string; title_th: string }>(
    pool,
    `SELECT t.slug, t.title_th FROM topic_lessons tl JOIN topics t ON t.id = tl.topic_id AND t.published WHERE tl.lesson_id = $1 ORDER BY t.id`,
    [lesson.id],
  );
  const wanted = typeof req.query.topic === 'string' ? req.query.topic : null;
  const topic = topics.find((t) => t.slug === wanted) ?? topics[0] ?? null;
  const siblings = topic
    ? await rows<{ slug: string; title_th: string; done: boolean }>(
        pool,
        `SELECT l.slug, l.title_th, p.lesson_id IS NOT NULL AS done
         FROM topic_lessons tl JOIN topics t ON t.id = tl.topic_id JOIN lessons l ON l.id = tl.lesson_id AND l.published
         LEFT JOIN lesson_progress p ON p.lesson_id = l.id AND p.learner_id = $2
         WHERE t.slug = $1 ORDER BY tl.position`,
        [topic.slug, learnerId],
      )
    : [];
  const { id: _id, ...rest } = lesson;
  res.json({ ...rest, topic, topics, siblings });
});

contentRouter.put('/lessons/:slug/done', async (req, res) => {
  const { done } = z.object({ done: z.boolean() }).parse(req.body);
  const lesson = await one<{ id: number }>(pool, 'SELECT id FROM lessons WHERE slug = $1 AND published', [req.params.slug]);
  if (!lesson) throw notFound('บทเรียนนี้');
  const learner = await ensureLearner(res);
  if (done) await pool.query('INSERT INTO lesson_progress (learner_id, lesson_id) VALUES ($1, $2) ON CONFLICT DO NOTHING', [learner.id, lesson.id]);
  else await pool.query('DELETE FROM lesson_progress WHERE learner_id = $1 AND lesson_id = $2', [learner.id, lesson.id]);
  res.json({ done });
});

const EXAM_COLUMNS = `e.slug, e.title_th, e.title_en, e.summary_th, e.min_questions, e.max_questions, e.minutes, e.pass_score, e.max_score,
  e.adaptive, e.allow_back, e.notes_th, e.source, e.updated_at, t.slug AS topic,
  (SELECT json_agg(json_build_object('slug', dt.slug, 'title_th', dt.title_th, 'title_en', dt.title_en, 'weight', d.weight::float,
     'questions', (SELECT count(DISTINCT q.id) FROM question_topics qt JOIN questions q ON q.id = qt.question_id AND q.published
       WHERE qt.topic_id IN (SELECT topic_subtree(dt.id)))) ORDER BY d.position)
     FROM exam_domains d JOIN topics dt ON dt.id = d.topic_id WHERE d.exam_id = e.id) AS domains`;

type ExamRow = { max_questions: number; domains: { weight: number; questions: number }[] };
/** playable คือจำนวนข้อที่รอบจำลองจะใช้จริงตามคลังตอนนี้ */
const withPlayable = (e: ExamRow) => ({ ...e, playable: playableQuestions(e.max_questions, e.domains.map((d) => ({ weight: d.weight, available: d.questions }))) });

contentRouter.get('/exams', async (_req, res) => {
  const exams = await rows<ExamRow>(pool, `SELECT ${EXAM_COLUMNS} FROM exams e JOIN topics t ON t.id = e.topic_id WHERE e.published ORDER BY e.id`);
  res.json(exams.map(withPlayable));
});

contentRouter.get('/exams/:slug', async (req, res) => {
  const exam = await one<ExamRow>(pool, `SELECT ${EXAM_COLUMNS} FROM exams e JOIN topics t ON t.id = e.topic_id WHERE e.published AND e.slug = $1`, [req.params.slug]);
  if (!exam) throw notFound('ชุดข้อสอบนี้');
  res.json(withPlayable(exam));
});

contentRouter.get('/credits', async (_req, res) => {
  const page = await one<{ body_md: string }>(pool, `SELECT body_md FROM pages WHERE slug = 'credits'`);
  const sources = await rows(
    pool,
    `SELECT source->>'name' AS name, source->>'license' AS license, min(source->>'url') AS url, count(*) AS questions
     FROM questions WHERE published GROUP BY 1, 2 ORDER BY 4 DESC, 1`,
  );
  res.json({ body_md: page?.body_md ?? '', sources });
});

contentRouter.get('/sitemap', async (_req, res) => {
  res.json(
    await rows(
      pool,
      `SELECT '/topics/' || slug AS path, updated_at FROM topics t WHERE published AND (
         EXISTS (SELECT 1 FROM topic_lessons WHERE topic_id IN (SELECT topic_subtree(t.id)))
         OR EXISTS (SELECT 1 FROM question_topics WHERE topic_id IN (SELECT topic_subtree(t.id))))
       UNION ALL SELECT '/lessons/' || slug, updated_at FROM lessons WHERE published
       UNION ALL SELECT '/exams/' || slug, updated_at FROM exams WHERE published`,
    ),
  );
});
