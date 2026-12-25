import request from 'supertest';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { pool } from '../src/db.js';
import { importFiles } from '../src/importer.js';
import { agent, app, exam, json, question, resetDb, seed } from './helpers.js';

beforeAll(async () => {
  await resetDb();
  await seed();
});
afterAll(() => pool.end());

type Agent = ReturnType<typeof agent>;
const start = async (a: Agent, body: object) => {
  const { body: r, status } = await a.post('/api/attempts').send(body);
  expect(status).toBe(201);
  return r.id as string;
};
const get = async (a: Agent, id: string) => (await a.get(`/api/attempts/${id}`)).body;
const answer = (a: Agent, id: string, seq: number, response: string[]) => a.post(`/api/attempts/${id}/answers`).send({ seq, response });

describe('เนื้อหา', () => {
  it('นับหัวข้อย่อยรวมโดยไม่นับของที่ใช้ร่วมกันซ้ำ', async () => {
    const [root] = (await request(app).get('/api/topics')).body;
    expect(root).toMatchObject({ slug: 'root', lesson_count: 2, question_count: 41 });
    expect(root.children.map((c: { slug: string }) => c.slug)).toEqual(expect.arrayContaining(['cert', 'network']));
  });
  it('บทเรียนเดียวกันอยู่ได้สองหัวข้อ และเรียงตามหัวข้อที่เข้ามา', async () => {
    const { body } = await request(app).get('/api/lessons/shared?topic=network');
    expect(body.topics).toHaveLength(2);
    expect(body.topic.slug).toBe('network');
    expect(body.siblings.map((s: { slug: string }) => s.slug)).toEqual(['shared', 'second']);
  });
  it('บันทึกว่าเรียนจบได้โดยไม่ต้องสมัคร', async () => {
    const a = agent();
    await a.put('/api/lessons/shared/done').send({ done: true }).expect(200);
    const [root] = (await a.get('/api/topics')).body;
    expect(root.done_count).toBe(1);
  });
});

describe('โหมดฝึก', () => {
  it('ไม่ส่งเฉลยก่อนตอบ และส่งเฉลยพร้อมคำอธิบายหลังตอบ', async () => {
    const a = agent();
    const id = await start(a, { mode: 'practice', topics: ['d2'], count: 5 });
    const before = await a.get(`/api/attempts/${id}`);
    expect(before.body.items).toHaveLength(5);
    expect(before.text).not.toMatch(/ลับ|"answer"/);

    const after = (await answer(a, id, 1, ['B'])).body;
    expect(after.items[0].reveal).toMatchObject({ correct: false, answer: ['A'], explanation_th: 'คำอธิบายลับ', why: { A: 'เหตุผลลับ' } });
    expect(after.items[1].reveal).toBeNull();
    // ตอบแล้วเปลี่ยนไม่ได้
    expect((await answer(a, id, 1, ['A'])).body.items[0].response).toEqual(['B']);
  });
  it('ข้อหลายคำตอบต้องถูกครบ', async () => {
    const a = agent();
    for (const [response, correct] of [[['A'], false], [['C', 'A'], true]] as const) {
      const id = await start(a, { mode: 'practice', topics: ['network'], count: 50 });
      const seq = (await get(a, id)).items.find((i: { question: { type: string } }) => i.question.type === 'multiple').seq;
      const { body } = await answer(a, id, seq, [...response]);
      expect(body.items[seq - 1].reveal.correct).toBe(correct);
    }
  });
  it('กรองข้อที่ผิดและข้อที่ยังไม่เคยทำ', async () => {
    const a = agent();
    const id = await start(a, { mode: 'practice', lesson: 'shared' });
    await answer(a, id, 1, ['B']);
    await answer(a, id, 2, ['A']);
    const wrong = await start(a, { mode: 'practice', topics: ['d1'], count: 50, filter: 'wrong' });
    expect((await get(a, wrong)).items).toHaveLength(1);
    const fresh = await start(a, { mode: 'practice', topics: ['d1'], count: 50, filter: 'new' });
    expect((await get(a, fresh)).items).toHaveLength(18);
  });
});

describe('ฝึกเฉพาะโมดูล', () => {
  const codes = async (a: Agent, id: string) => {
    const { body } = await a.post(`/api/attempts/${id}/finish`).send({});
    return body.items.map((i: { reveal: { code: string } }) => i.reveal.code) as string[];
  };
  const answerAll = async (a: Agent, id: string) => {
    for (const i of (await get(a, id)).items) await answer(a, id, i.seq, i.question.type === 'single' ? ['A'] : ['A', 'C']);
  };
  it('ได้เฉพาะโจทย์ของโมดูลที่เลือก', async () => {
    const a = agent();
    const id = await start(a, { mode: 'practice', topics: ['d2'], count: 500 });
    await answerAll(a, id);
    const got = await codes(a, id);
    expect(got).toHaveLength(20);
    expect(got.every((c) => c.startsWith('p'))).toBe(true);
  });
  it('เลือกหลายโมดูลแล้วข้อที่ใช้ร่วมกันไม่ซ้ำ และผลแยกตามโมดูลที่เลือก', async () => {
    const a = agent();
    const count = await a.get('/api/practice/count?topics=d1,network');
    const id = await start(a, { mode: 'practice', topics: ['d1', 'network'], count: 500 });
    await answerAll(a, id);
    const view = await get(a, id);
    expect(view.topics.sort()).toEqual(['d1', 'network']);
    const { body } = await a.post(`/api/attempts/${id}/finish`).send({});
    expect(new Set(await codes(a, id)).size).toBe(21);
    expect(count.body).toEqual({ count: 21 });
    expect(body.result.domains.reduce((n: number, d: { total: number }) => n + d.total, 0)).toBe(21);
  });
  it('ความคืบหน้านับจากคำตอบล่าสุด และจำนวนข้อตรงกับตัวกรอง', async () => {
    const a = agent();
    const id = await start(a, { mode: 'practice', lesson: 'shared' });
    await answer(a, id, 1, ['A']);
    await answer(a, id, 2, ['B']);
    expect((await a.get('/api/practice/progress')).body).toMatchObject({ d1: { tried: 2, correct: 1 }, root: { tried: 2, correct: 1 } });
    expect((await a.get('/api/practice/count?topics=d1&filter=wrong')).body).toEqual({ count: 1 });
    expect((await a.get('/api/practice/count?topics=d1&filter=new')).body).toEqual({ count: 18 });
    expect((await agent().get('/api/practice/progress')).body).toEqual({});
  });
  it('ไม่รับหัวข้อที่ไม่มีหรือไม่ได้เลือกอะไร', async () => {
    await agent().post('/api/attempts').send({ mode: 'practice', topics: ['d1', 'nowhere'] }).expect(404);
    await agent().post('/api/attempts').send({ mode: 'practice', topics: [] }).expect(400);
  });
});

describe('โหมดจำลอง', () => {
  it('ส่งทีละข้อ ไม่บอกถูกผิด ย้อนไม่ได้ และให้คะแนนตอนจบ', async () => {
    const a = agent();
    const id = await start(a, { mode: 'simulation', exam: 'fixed' });
    let view = await get(a, id);
    expect(view.seconds_left).toBeGreaterThan(19 * 60);
    expect(view.items[0].question.stem_th).toBeNull();
    for (let seq = 1; seq <= 10; seq++) {
      expect(view.items).toHaveLength(1);
      expect(view.items[0]).toMatchObject({ seq, reveal: null });
      if (seq === 5) expect((await answer(a, id, 1, ['A'])).body.items[0].seq).toBe(5);
      if (seq === 5) await answer(a, id, 7, ['A']).expect(409);
      const r = await answer(a, id, seq, [seq <= 8 ? 'A' : 'B']);
      if (seq < 10) expect(r.text).not.toMatch(/ลับ|"correct"/);
      view = r.body;
    }
    expect(view.result).toMatchObject({ correct: 8, total: 10, score: 800, passed: true });
    expect(Object.fromEntries(view.result.domains.map((d: { slug: string; total: number }) => [d.slug, d.total]))).toEqual({ d1: 6, d2: 4 });
    expect(view.items[0].reveal.explanation_th).toBe('คำอธิบายลับ');
  });
  it('adaptive จบเองระหว่างขั้นต่ำกับสูงสุด และไม่ออกข้อซ้ำ', async () => {
    const a = agent();
    const id = await start(a, { mode: 'simulation', exam: 'adaptive' });
    let view = await get(a, id);
    while (!view.result) view = (await answer(a, id, view.items[0].seq, ['B'])).body;
    expect(view.result.total).toBeGreaterThanOrEqual(10);
    expect(view.result.total).toBeLessThan(25);
    expect(view.result.passed).toBe(false);
    const codes = view.items.map((i: { reveal: { code: string } }) => i.reveal.code);
    expect(new Set(codes).size).toBe(codes.length);
  });
  it('หมดเวลาแล้วตอบเพิ่มไม่ได้ ข้อที่ไม่ได้ตอบนับว่าผิด', async () => {
    const a = agent();
    const id = await start(a, { mode: 'simulation', exam: 'fixed' });
    await answer(a, id, 1, ['A']);
    await pool.query(`UPDATE attempts SET expires_at = now() - interval '1 second' WHERE id = $1`, [id]);
    const { body } = await answer(a, id, 2, ['A']);
    expect(body.result).toMatchObject({ correct: 1, total: 10, score: 100, passed: false });
  });
  it('ชุดที่ย้อนได้แก้คำตอบได้จนกว่าจะส่ง', async () => {
    const a = agent();
    const id = await start(a, { mode: 'simulation', exam: 'review' });
    await answer(a, id, 3, ['B']);
    const changed = await answer(a, id, 3, ['A']);
    expect(changed.body.items).toHaveLength(10);
    expect(changed.text).not.toMatch(/ลับ/);
    const { body } = await a.post(`/api/attempts/${id}/finish`).send({});
    expect(body.result).toMatchObject({ correct: 1, score: 100 });
  });
  it('คลังไม่ครบจำนวนจริง ลดข้อและเวลาโดยคงสัดส่วนโดเมน', async () => {
    const a = agent();
    const view = await get(a, await start(a, { mode: 'simulation', exam: 'huge' }));
    expect(view.max_questions).toBe(33);
    expect(view.seconds_left).toBeLessThanOrEqual(33 * 60);
  });
  it('กดส่งคำตอบซ้ำพร้อมกันไม่ทำให้ข้ามข้อ', async () => {
    const a = agent();
    const id = await start(a, { mode: 'simulation', exam: 'adaptive' });
    await Promise.all([answer(a, id, 1, ['A']), answer(a, id, 1, ['B']), answer(a, id, 1, ['A'])]);
    const view = await get(a, id);
    expect(view).toMatchObject({ answered: 1 });
    expect(view.items[0].seq).toBe(2);
  });
});

describe('บัญชีและสิทธิ์', () => {
  const account = { email: 'Learner@Example.com', name: 'ทดสอบ', password: 'long-enough-1' };

  it('คนอื่นเปิดหรือตอบรอบของเราไม่ได้', async () => {
    const mine = agent();
    const other = agent();
    const id = await start(mine, { mode: 'practice', topics: ['d1'] });
    await start(other, { mode: 'practice', topics: ['d1'] });
    await other.get(`/api/attempts/${id}`).expect(404);
    await answer(other, id, 1, ['A']).expect(404);
    await request(app).get(`/api/attempts/${id}`).expect(404);
  });
  it('สมัครแล้วประวัติเดิมอยู่ครบ และเข้าจากเครื่องอื่นแล้วประวัติรวมกัน', async () => {
    const a = agent();
    await start(a, { mode: 'practice', topics: ['d1'] });
    await a.post('/api/auth/register').send(account).expect(201);
    expect((await a.get('/api/attempts')).body).toHaveLength(1);

    const b = agent();
    await start(b, { mode: 'practice', topics: ['d2'] });
    await b.post('/api/auth/login').send({ ...account, password: 'wrong-password' }).expect(401);
    await b.post('/api/auth/login').send(account).expect(200);
    expect((await b.get('/api/attempts')).body).toHaveLength(2);

    await b.post('/api/auth/logout').send({}).expect(204);
    expect((await b.get('/api/me')).body.learner).toBeNull();
    await agent().post('/api/auth/register').send(account).expect(409);
  });
  it('สมัครเป็นผู้ดูแลเองไม่ได้ และหน้าผู้ดูแลเปิดเฉพาะผู้ดูแล', async () => {
    const a = agent();
    await a.get('/api/admin/topics').expect(401);
    const { body } = await a.post('/api/auth/register').send({ ...account, email: 'x@example.com', role: 'admin' });
    expect(body.learner.role).toBe('learner');
    await a.put('/api/admin/topics/new').send({}).expect(403);

    await pool.query(`UPDATE learners SET role = 'admin' WHERE email = 'x@example.com'`);
    const body2 = { parent: 'root', title_th: 'ใหม่', title_en: 'New', summary_th: 'สรุป', lessons: ['shared'] };
    await a.put('/api/admin/topics/new').send(body2).expect(200);
    expect((await a.get('/api/topics/new')).body).toMatchObject({ title_th: 'ใหม่', breadcrumb: [{ slug: 'root' }] });
    await a.put('/api/admin/topics/root').send({ ...body2, parent: 'new' }).expect(422);
    await a.delete('/api/admin/topics/cert').expect(409);
    await a.delete('/api/admin/topics/new').expect(204);
  });
  it('ไม่รับคำขอเขียนที่ไม่ใช่ JSON', async () => {
    await request(app).post('/api/auth/logout').type('form').send('a=1').expect(415);
  });
});

describe('นำเข้าเนื้อหา', () => {
  it('นำเข้าซ้ำได้ และไม่เปิดสิ่งที่ผู้ดูแลซ่อนไว้', async () => {
    await pool.query(`UPDATE questions SET published = false WHERE code = 'p20'`);
    await seed();
    const { rows } = await pool.query(`SELECT (SELECT count(*) FROM questions) AS n, published FROM questions WHERE code = 'p20'`);
    expect(rows[0]).toEqual({ n: 41, published: false });
  });
  it('แจ้งข้อผิดพลาดทั้งหมดในครั้งเดียว และไม่บันทึกครึ่ง ๆ กลาง ๆ', async () => {
    await expect(importFiles([
      json('questions/bad.json', [question('ok-1', ['d1']), question('bad-1', ['d1'], { answer: ['Z'] }), question('bad-2', [])]),
      json('exams.json', [exam('bad', { domains: [{ topic: 'd1', weight: 50 }] })]),
    ])).rejects.toMatchObject({ details: [expect.stringContaining('bad-1'), expect.stringContaining('bad-2'), expect.stringContaining('100')] });
    await expect(importFiles([json('questions/ref.json', [question('ok-2', ['nowhere'])])])).rejects.toMatchObject({ status: 422 });
    expect((await pool.query(`SELECT 1 FROM questions WHERE code LIKE 'ok-%'`)).rowCount).toBe(0);
  });
});
