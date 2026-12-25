import type { ErrorRequestHandler } from 'express';
import { ZodError } from 'zod';

/** ข้อผิดพลาดที่ผู้ใช้แก้ได้ ข้อความถูกส่งไปแสดงบนหน้าเว็บ */
export class HttpError extends Error {
  constructor(readonly status: number, message: string, readonly details?: string[]) {
    super(message);
  }
}
export const notFound = (what: string) => new HttpError(404, `ไม่พบ${what}`);

export const zodIssues = (err: ZodError) =>
  err.issues.map((i) => (i.path.length ? `${i.path.join('.')}: ${i.message}` : i.message));

export const errorHandler: ErrorRequestHandler = (err, req, res, _next) => {
  if (err instanceof HttpError) {
    res.status(err.status).json({ error: err.message, details: err.details });
    return;
  }
  if (err instanceof ZodError) {
    res.status(400).json({ error: 'ข้อมูลที่ส่งมาไม่ถูกต้อง', details: zodIssues(err) });
    return;
  }
  // body-parser: JSON ผิดรูปแบบหรือใหญ่เกินกำหนด
  if (typeof err?.status === 'number' && err.status >= 400 && err.status < 500) {
    res.status(err.status).json({ error: 'อ่านข้อมูลที่ส่งมาไม่ได้' });
    return;
  }
  console.error(JSON.stringify({ level: 'error', reqId: res.locals.reqId, path: req.path, err: err?.stack ?? String(err) }));
  res.status(500).json({ error: 'ระบบขัดข้อง ลองใหม่อีกครั้ง', reqId: res.locals.reqId });
};
