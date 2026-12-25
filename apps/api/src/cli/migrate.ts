import { pool } from '../db.js';
import { migrate } from '../migrate.js';

const applied = await migrate();
console.log(applied.length ? `อัปเดตฐานข้อมูล: ${applied.join(', ')}` : 'ฐานข้อมูลเป็นรุ่นล่าสุดแล้ว');
await pool.end();
