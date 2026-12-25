import type { Metadata } from 'next';
import Link from 'next/link';
import { api } from '@/lib/server';
import type { Exam } from '@/lib/types';

export const metadata: Metadata = {
  title: 'จำลองสอบใบรับรองด้วยกติกาจริง',
  description: 'ข้อสอบจำลองจับเวลา ใช้จำนวนข้อ สัดส่วนโดเมน และกติกาตามข้อสอบจริง พร้อมผลแยกรายโดเมน',
  alternates: { canonical: '/exams' },
};

export default async function Exams() {
  const exams = await api<Exam[]>('/exams');
  return (
    <>
      <h1 className="text-4xl">จำลองสอบ</h1>
      <p className="mt-3 max-w-2xl text-soft">จับเวลาและใช้กติกาเหมือนห้องสอบ เฉลยจะเปิดให้ดูหลังส่งข้อสอบแล้ว</p>
      <ul className="mt-8 grid gap-4">
        {exams.map((e) => (
          <li key={e.slug} className="flex flex-wrap items-center justify-between gap-5 rounded-md bg-panel p-5 sm:p-7">
            <div className="max-w-2xl">
              <h2 className="text-xl">{e.title_th}</h2>
              <p className="mt-1 text-soft">{e.summary_th}</p>
            </div>
            <Link className="btn btn-main" href={`/exams/${e.slug}`}>ดูกติกาและเริ่มสอบ</Link>
          </li>
        ))}
      </ul>
      {!exams.length && <p>ยังไม่มีชุดข้อสอบที่เปิดให้ทำ</p>}
    </>
  );
}
