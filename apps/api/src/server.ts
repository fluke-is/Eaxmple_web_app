import { createApp } from './app.js';
import { pool } from './db.js';
import { migrate } from './migrate.js';

if (!process.env.DATABASE_URL) throw new Error('ต้องตั้งค่า DATABASE_URL');
await migrate();
await pool.query('DELETE FROM sessions WHERE expires_at < now()');
const port = Number(process.env.API_PORT ?? 4000);
const server = createApp().listen(port, () => console.log(JSON.stringify({ level: 'info', msg: 'api ready', port })));

for (const signal of ['SIGINT', 'SIGTERM'] as const) {
  process.once(signal, () => server.close(() => void pool.end()));
}
