import { randomUUID } from 'node:crypto';
import express from 'express';
import { adminRouter } from './admin.js';
import { attemptsRouter } from './attempts.js';
import { authRouter, loadLearner, requireAdmin } from './auth.js';
import { contentRouter } from './content.js';
import { pool } from './db.js';
import { errorHandler, HttpError } from './errors.js';

export function createApp() {
  const app = express();
  app.disable('x-powered-by');
  // Express อยู่หลัง Next.js เสมอ จึงเชื่อ X-Forwarded-For แค่หนึ่งชั้น
  app.set('trust proxy', 1);

  app.use((req, res, next) => {
    res.locals.reqId = randomUUID();
    res.setHeader('X-Request-Id', res.locals.reqId);
    res.setHeader('Cache-Control', 'no-store');
    const start = performance.now();
    res.on('finish', () => {
      if (process.env.NODE_ENV === 'test' || req.path === '/healthz') return;
      console.log(JSON.stringify({ level: 'info', reqId: res.locals.reqId, method: req.method, path: req.originalUrl.split('?')[0], status: res.statusCode, ms: Math.round(performance.now() - start) }));
    });
    next();
  });

  app.get('/healthz', async (_req, res) => {
    await pool.query('SELECT 1');
    res.json({ ok: true });
  });

  // ฟอร์มข้ามเว็บส่ง JSON ไม่ได้โดยไม่ผ่าน CORS ซึ่งเราไม่เปิด จึงกัน CSRF ร่วมกับคุกกี้ SameSite=Lax
  app.use((req, _res, next) => {
    // POST เป็นวิธีเดียวที่ฟอร์มส่งได้ PUT และ DELETE ข้ามเว็บถูก preflight กันอยู่แล้ว
    if (req.method === 'POST' && !req.is('application/json')) throw new HttpError(415, 'ต้องส่งข้อมูลเป็น JSON');
    next();
  });

  const api = express.Router();
  api.use(loadLearner);
  // ตรวจสิทธิ์ผู้ดูแลก่อนอ่าน body ขนาดใหญ่
  api.use('/admin', requireAdmin, express.json({ limit: '9mb' }), adminRouter);
  api.use(express.json({ limit: '50kb' }));
  api.use(authRouter, contentRouter, attemptsRouter);
  app.use('/api', api);

  app.use(() => {
    throw new HttpError(404, 'ไม่พบเส้นทางนี้');
  });
  app.use(errorHandler);
  return app;
}
