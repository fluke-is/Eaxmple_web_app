import { createHash, randomBytes, scrypt as scryptCb, timingSafeEqual } from 'node:crypto';
import { promisify } from 'node:util';
import { Router, type Request, type RequestHandler, type Response } from 'express';
import { rateLimit } from 'express-rate-limit';
import { z } from 'zod';
import { one, pool, tx, type Db } from './db.js';
import { HttpError } from './errors.js';

const scrypt = promisify<string, Buffer, number, { N: number; r: number; p: number; maxmem: number }, Buffer>(scryptCb);
const SCRYPT = { N: 2 ** 15, r: 8, p: 3, maxmem: 64 * 1024 * 1024 };
const COOKIE = 'sid';
const SESSION_DAYS = 180;

export type Learner = { id: number; email: string | null; name: string | null; role: 'learner' | 'admin' };

export async function hashPassword(password: string): Promise<string> {
  const salt = randomBytes(16);
  return `${salt.toString('base64')}:${(await scrypt(password, salt, 32, SCRYPT)).toString('base64')}`;
}
async function verifyPassword(password: string, stored: string): Promise<boolean> {
  const [salt, hash] = stored.split(':').map((s) => Buffer.from(s, 'base64'));
  return timingSafeEqual(await scrypt(password, salt!, 32, SCRYPT), hash!);
}
// ใช้เทียบเมื่อไม่มีบัญชี เพื่อให้เวลาตอบไม่บอกว่าอีเมลนั้นมีอยู่หรือไม่
const dummyHash = hashPassword(randomBytes(16).toString('hex'));

const sha256 = (s: string) => createHash('sha256').update(s).digest();

function readToken(req: Request): string | undefined {
  return req.headers.cookie?.split(';').map((c) => c.trim()).find((c) => c.startsWith(`${COOKIE}=`))?.slice(COOKIE.length + 1);
}

async function startSession(db: Db, res: Response, learnerId: number) {
  const token = randomBytes(32).toString('base64url');
  await db.query(`INSERT INTO sessions (token_hash, learner_id, expires_at) VALUES ($1, $2, now() + make_interval(days => $3))`, [sha256(token), learnerId, SESSION_DAYS]);
  res.cookie(COOKIE, token, {
    httpOnly: true, sameSite: 'lax', secure: process.env.COOKIE_SECURE !== 'false', path: '/', maxAge: SESSION_DAYS * 86_400_000,
  });
}

export const loadLearner: RequestHandler = async (req, res, next) => {
  const token = readToken(req);
  if (token) {
    res.locals.learner = await one<Learner>(
      pool,
      'SELECT l.id, l.email, l.name, l.role FROM sessions s JOIN learners l ON l.id = s.learner_id WHERE s.token_hash = $1 AND s.expires_at > now()',
      [sha256(token)],
    );
  }
  next();
};

export const currentLearner = (res: Response) => res.locals.learner as Learner | undefined;

/** ผู้เรียนเริ่มใช้ได้โดยไม่ต้องสมัคร แถวถูกสร้างเมื่อมีอะไรต้องบันทึกจริง */
export async function ensureLearner(res: Response): Promise<Learner> {
  const existing = currentLearner(res);
  if (existing) return existing;
  const learner = await tx(async (db) => {
    const l = await one<Learner>(db, 'INSERT INTO learners DEFAULT VALUES RETURNING id, email, name, role');
    await startSession(db, res, l!.id);
    return l!;
  });
  res.locals.learner = learner;
  return learner;
}

export const requireAdmin: RequestHandler = (_req, res, next) => {
  const l = currentLearner(res);
  if (!l?.email) throw new HttpError(401, 'เข้าสู่ระบบก่อน');
  if (l.role !== 'admin') throw new HttpError(403, 'บัญชีนี้ไม่ใช่ผู้ดูแล');
  next();
};

const email = z.string().trim().toLowerCase().max(254).email('รูปแบบอีเมลไม่ถูกต้อง');
const registerBody = z.object({
  email,
  name: z.string().trim().min(1, 'ใส่ชื่อ').max(80),
  password: z.string().min(10, 'รหัสผ่านต้องยาวอย่างน้อย 10 ตัว').max(200),
});
const loginBody = z.object({ email, password: z.string().max(200) });

const limits = { windowMs: 15 * 60_000, standardHeaders: true, legacyHeaders: false, message: { error: 'ลองหลายครั้งเกินไป รอ 15 นาทีแล้วลองใหม่' } } as const;
const byIp = rateLimit({ ...limits, limit: 50 });
const byEmail = rateLimit({
  ...limits, limit: 10, skipSuccessfulRequests: true,
  keyGenerator: (req) => `email:${String(req.body?.email ?? '').trim().toLowerCase()}`,
});

const publicLearner = (l: Learner | undefined) => (l?.email ? { email: l.email, name: l.name, role: l.role } : null);

export const authRouter = Router();

authRouter.get('/me', (_req, res) => {
  res.json({ learner: publicLearner(currentLearner(res)) });
});

authRouter.post('/auth/register', byIp, async (req, res) => {
  const body = registerBody.parse(req.body);
  const hash = await hashPassword(body.password);
  const current = currentLearner(res);
  const old = readToken(req);
  const learner = await tx(async (db) => {
    if (await one(db, 'SELECT 1 FROM learners WHERE email = $1', [body.email])) throw new HttpError(409, 'อีเมลนี้มีบัญชีแล้ว เข้าสู่ระบบแทน');
    // เปลี่ยนผู้เรียนชั่วคราวให้เป็นบัญชี ความคืบหน้าเดิมจึงอยู่ครบ
    const l = current && !current.email
      ? await one<Learner>(db, 'UPDATE learners SET email = $2, name = $3, password_hash = $4 WHERE id = $1 AND email IS NULL RETURNING id, email, name, role', [current.id, body.email, body.name, hash])
      : await one<Learner>(db, 'INSERT INTO learners (email, name, password_hash) VALUES ($1, $2, $3) RETURNING id, email, name, role', [body.email, body.name, hash]);
    if (!l) throw new HttpError(409, 'สมัครไปแล้วจากอีกหน้าต่างหนึ่ง โหลดหน้านี้ใหม่');
    if (old) await db.query('DELETE FROM sessions WHERE token_hash = $1', [sha256(old)]);
    await startSession(db, res, l.id);
    return l;
  }).catch((err) => {
    if (err?.code === '23505') throw new HttpError(409, 'อีเมลนี้มีบัญชีแล้ว เข้าสู่ระบบแทน');
    throw err;
  });
  res.status(201).json({ learner: publicLearner(learner) });
});

authRouter.post('/auth/login', byIp, byEmail, async (req, res) => {
  const body = loginBody.parse(req.body);
  const found = await one<Learner & { password_hash: string }>(pool, 'SELECT id, email, name, role, password_hash FROM learners WHERE email = $1', [body.email]);
  const ok = await verifyPassword(body.password, found?.password_hash ?? (await dummyHash));
  if (!found || !ok) throw new HttpError(401, 'อีเมลหรือรหัสผ่านไม่ถูกต้อง');

  const current = currentLearner(res);
  const old = readToken(req);
  await tx(async (db) => {
    if (current && !current.email) {
      await db.query('UPDATE attempts SET learner_id = $2 WHERE learner_id = $1', [current.id, found.id]);
      await db.query(
        `INSERT INTO lesson_progress (learner_id, lesson_id, completed_at)
         SELECT $2, lesson_id, completed_at FROM lesson_progress WHERE learner_id = $1 ON CONFLICT DO NOTHING`,
        [current.id, found.id],
      );
      await db.query('DELETE FROM learners WHERE id = $1 AND email IS NULL', [current.id]);
    }
    if (old) await db.query('DELETE FROM sessions WHERE token_hash = $1', [sha256(old)]);
    await startSession(db, res, found.id);
  });
  res.json({ learner: publicLearner(found) });
});

authRouter.post('/auth/logout', async (req, res) => {
  const token = readToken(req);
  if (token) await pool.query('DELETE FROM sessions WHERE token_hash = $1', [sha256(token)]);
  res.clearCookie(COOKIE, { path: '/' });
  res.status(204).end();
});
