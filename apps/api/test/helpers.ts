import request from 'supertest';
import { createApp } from '../src/app.js';
import { pool } from '../src/db.js';
import { importFiles, type SourceFile } from '../src/importer.js';
import { migrate } from '../src/migrate.js';

export const app = createApp();

export async function resetDb() {
  const { rows } = await pool.query('SELECT current_database() AS name');
  if (!rows[0].name.endsWith('_test')) throw new Error('ชุดทดสอบล้างฐานข้อมูล จึงรันได้เฉพาะฐานที่ชื่อลงท้ายด้วย _test');
  await pool.query('DROP SCHEMA public CASCADE; CREATE SCHEMA public');
  await migrate();
}

const topic = (slug: string, parent: string | null, lessons: string[] = []) => ({
  slug, parent, order: 1, title_th: `หัวข้อ ${slug}`, title_en: slug, summary_th: 'สรุป', lessons,
});

export const question = (id: string, topics: string[], extra: object = {}) => ({
  id, topics, type: 'single', difficulty: 2, stem_en: `Question ${id}`, stem_th: `คำถาม ${id}`,
  choices: [
    { key: 'A', en: 'right', th: 'ถูก', why_th: 'เหตุผลลับ' },
    { key: 'B', en: 'wrong', th: 'ผิด' },
    { key: 'C', en: 'wrong too', th: 'ผิดด้วย' },
  ],
  answer: ['A'], explanation_th: 'คำอธิบายลับ', source: { name: 'ทดสอบ', license: 'original' }, ...extra,
});

export const exam = (slug: string, extra: object = {}) => ({
  slug, topic: 'cert', title_th: slug, title_en: slug, summary_th: 'สรุป', min_questions: 10, max_questions: 10, minutes: 20,
  pass_score: 700, max_score: 1000, adaptive: false, allow_back: false,
  domains: [{ topic: 'd1', weight: 60 }, { topic: 'd2', weight: 40 }], source: { name: 'ทดสอบ' }, ...extra,
});

const lesson = (slug: string, quiz: string[]): SourceFile => ({
  path: `lessons/${slug}.md`,
  text: `---\ntitle_th: บท ${slug}\ntitle_en: ${slug}\nsummary_th: สรุป\nminutes: 5\nlevel: beginner\nquiz: [${quiz}]\n---\n## เนื้อหา\n`,
});

export const json = (path: string, value: unknown): SourceFile => ({ path, text: JSON.stringify(value) });

export const seed = () =>
  importFiles([
    json('topics.json', [
      // ลูกมาก่อนแม่ เพื่อยืนยันว่าลำดับในไฟล์ไม่สำคัญ
      topic('d1', 'cert', ['shared']), topic('d2', 'cert'), topic('cert', 'root'), topic('network', 'root', ['shared', 'second']), topic('root', null),
    ]),
    lesson('shared', ['q1', 'q2']),
    lesson('second', []),
    json('questions/all.json', [
      ...Array.from({ length: 20 }, (_, i) => question(`q${i + 1}`, i % 2 ? ['d1', 'network'] : ['d1'], { difficulty: (i % 3) + 1 })),
      ...Array.from({ length: 20 }, (_, i) => question(`p${i + 1}`, ['d2'], { difficulty: (i % 3) + 1 })),
      question('multi', ['network'], { type: 'multiple', answer: ['A', 'C'] }),
    ]),
    json('exams.json', [
      exam('fixed'),
      exam('adaptive', { min_questions: 10, max_questions: 25, adaptive: true }),
      exam('review', { allow_back: true }),
      exam('huge', { min_questions: 100, max_questions: 100, minutes: 100 }),
    ]),
  ]);

export const agent = () => request.agent(app);
