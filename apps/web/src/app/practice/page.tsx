import type { Metadata } from 'next';
import { PracticeForm, type Module } from '@/components/practice-form';
import { api } from '@/lib/server';
import type { TopicNode } from '@/lib/types';

export const metadata: Metadata = {
  title: 'ฝึกโจทย์ไซเบอร์แยกตามโมดูล พร้อมคำแปลและเฉลย',
  description: 'เลือกฝึกเฉพาะโมดูลที่อยากเก่งขึ้น โจทย์ภาษาอังกฤษพร้อมคำแปลไทย ตอบแล้วเห็นเฉลยและคำอธิบายทันที',
  alternates: { canonical: '/practice' },
};

export default async function Practice({ searchParams }: { searchParams: Promise<{ topic?: string | string[] }> }) {
  const [topics, progress] = await Promise.all([
    api<TopicNode[]>('/topics'),
    api<Record<string, { tried: number; correct: number }>>('/practice/progress'),
  ]);
  const modules: Module[] = [];
  const walk = (nodes: TopicNode[], parents: string[]) =>
    nodes.forEach((n) => {
      if (n.question_count) modules.push({ slug: n.slug, title: n.title_th, questions: n.question_count, parents, ...(progress[n.slug] ?? { tried: 0, correct: 0 }) });
      walk(n.children, [...parents, n.slug]);
    });
  walk(topics, []);
  const { topic = [] } = await searchParams;
  const wanted = [topic].flat();
  return (
    <>
      <h1 className="text-4xl">ฝึกทำโจทย์</h1>
      <p className="mt-3 max-w-2xl text-soft">เลือกโมดูลเดียวหรือหลายโมดูลก็ได้ ไม่จับเวลา ตอบแล้วเห็นเฉลยทันที ออกกลางทางแล้วกลับมาทำต่อได้จากหน้าผลของฉัน</p>
      {modules.length ? (
        <PracticeForm key={wanted.join()} modules={modules} initial={modules.filter((m) => wanted.includes(m.slug)).map((m) => m.slug)} />
      ) : (
        <p className="mt-6">ยังไม่มีโจทย์ในคลัง</p>
      )}
    </>
  );
}
