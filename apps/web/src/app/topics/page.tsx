import type { Metadata } from 'next';
import { TopicRow } from '@/components/topic-row';
import { api } from '@/lib/server';
import type { TopicNode } from '@/lib/types';

export const metadata: Metadata = {
  title: 'หัวข้อเรียนทั้งหมด',
  description: 'เลือกหัวข้อที่อยากเรียน ตั้งแต่เครือข่ายพื้นฐานจนถึงเตรียมสอบใบรับรอง',
  alternates: { canonical: '/topics' },
};

export default async function Topics() {
  const topics = await api<TopicNode[]>('/topics');
  return (
    <>
      <h1 className="text-4xl">หัวข้อเรียนทั้งหมด</h1>
      <p className="mt-3 max-w-2xl text-soft">สายลายสลับขาวคือยังไม่ได้เรียน ช่วงที่เป็นสีทึบคือเรียนจบแล้ว</p>
      {topics.length ? (
        <ul className="mt-6 border-t border-line">{topics.map((t) => <TopicRow key={t.slug} topic={t} heading="h2" />)}</ul>
      ) : (
        <p className="mt-6">ยังไม่มีหัวข้อที่เปิดให้เรียน</p>
      )}
    </>
  );
}
