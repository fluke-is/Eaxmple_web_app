import { readdir, readFile } from 'node:fs/promises';
import { join, relative, resolve } from 'node:path';
import { pool } from '../db.js';
import { HttpError } from '../errors.js';
import { importFiles } from '../importer.js';
import { migrate } from '../migrate.js';

const arg = process.argv[2];
if (!arg) {
  console.error('วิธีใช้: npm run content:import -- <โฟลเดอร์เนื้อหา>');
  process.exit(1);
}
// npm เปลี่ยนโฟลเดอร์ทำงานเป็น apps/api จึงอ้างจากที่ที่ผู้ใช้สั่ง
const root = resolve(process.env.INIT_CWD ?? '.', arg);

try {
  const entries = await readdir(root, { recursive: true, withFileTypes: true });
  const files = await Promise.all(
    entries.filter((e) => e.isFile() && /\.(json|md)$/.test(e.name)).map(async (e) => {
      const full = join(e.parentPath, e.name);
      return { path: relative(root, full), text: await readFile(full, 'utf8') };
    }),
  );
  await migrate();
  const n = await importFiles(files);
  console.log(`นำเข้าแล้ว: ${n.topics} หัวข้อ, ${n.lessons} บทเรียน, ${n.questions} ข้อสอบ, ${n.exams} ชุดข้อสอบ`);
} catch (err) {
  if (!(err instanceof HttpError)) throw err;
  console.error([err.message, ...(err.details ?? []).map((d) => `- ${d}`)].join('\n'));
  process.exitCode = 1;
} finally {
  await pool.end();
}
