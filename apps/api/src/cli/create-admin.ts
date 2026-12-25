import { createInterface } from 'node:readline/promises';
import { hashPassword } from '../auth.js';
import { pool } from '../db.js';
import { migrate } from '../migrate.js';

/** สร้างผู้ดูแล หรือเลื่อนบัญชีเดิมเป็นผู้ดูแลพร้อมตั้งรหัสผ่านใหม่ */
const email = process.argv[2]?.trim().toLowerCase();
if (!email?.includes('@')) {
  console.error('วิธีใช้: npm run admin:create -- you@example.com');
  process.exit(1);
}
const rl = createInterface({ input: process.stdin, output: process.stdout });
const password = process.env.ADMIN_PASSWORD ?? (await rl.question('รหัสผ่าน (อย่างน้อย 10 ตัว): '));
rl.close();
if (password.length < 10) {
  console.error('รหัสผ่านสั้นเกินไป');
  process.exit(1);
}
await migrate();
await pool.query(
  `INSERT INTO learners (email, name, password_hash, role) VALUES ($1, 'ผู้ดูแล', $2, 'admin')
   ON CONFLICT (email) DO UPDATE SET role = 'admin', password_hash = excluded.password_hash`,
  [email, await hashPassword(password)],
);
await pool.query('DELETE FROM sessions s USING learners l WHERE l.id = s.learner_id AND l.email = $1', [email]);
console.log(`${email} เป็นผู้ดูแลแล้ว`);
await pool.end();
