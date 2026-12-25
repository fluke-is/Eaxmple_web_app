import type { Metadata } from 'next';
import Link from 'next/link';

export const metadata: Metadata = { title: 'ไม่พบหน้านี้', robots: { index: false } };

export default function NotFound() {
  return (
    <div className="py-10">
      <h1 className="text-3xl">ไม่พบหน้านี้</h1>
      <p className="mt-3 max-w-xl text-soft">ลิงก์อาจพิมพ์ผิด เนื้อหาถูกย้าย หรือรอบทำข้อสอบนี้เป็นของบัญชีอื่น</p>
      <Link href="/topics" className="btn btn-main mt-6">ดูหัวข้อเรียนทั้งหมด</Link>
    </div>
  );
}
