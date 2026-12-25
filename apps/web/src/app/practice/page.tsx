import type { Metadata } from 'next';
import { PracticeForm } from '@/components/practice-form';
import { api } from '@/lib/server';
import type { TopicNode } from '@/lib/types';

export const metadata: Metadata = {
  title: 'ฝึกทำโจทย์ไซเบอร์ พร้อมคำแปลและเฉลย',
  description: 'โจทย์ภาษาอังกฤษพร้อมคำแปลไทย ตอบแล้วเห็นเฉลยและคำอธิบายทันที เลือกหัวข้อ จำนวนข้อ และระดับความยากได้',
  alternates: { canonical: '/practice' },
};

export default async function Practice({ searchParams }: { searchParams: Promise<{ topic?: string | string[] }> }) {
  const topics = await api<TopicNode[]>('/topics');
  const options: { slug: string; label: string; count: number }[] = [];
  const walk = (nodes: TopicNode[], depth: number) =>
    nodes.forEach((n) => {
      if (n.question_count) options.push({ slug: n.slug, label: `${'\u2003'.repeat(depth)}${n.title_th}`, count: n.question_count });
      walk(n.children, depth + 1);
    });
  walk(topics, 0);
  const { topic } = await searchParams;
  return (
    <>
      <h1 className="text-4xl">ฝึกทำโจทย์</h1>
      <p className="mt-3 max-w-2xl text-soft">ไม่จับเวลา ตอบแล้วเห็นเฉลยพร้อมคำอธิบายทันที ออกกลางทางแล้วกลับมาทำต่อได้จากหน้าผลของฉัน</p>
      {options.length ? (
        <PracticeForm options={options} initial={options.find((o) => o.slug === topic)?.slug ?? options[0]!.slug} />
      ) : (
        <p className="mt-6">ยังไม่มีโจทย์ในคลัง</p>
      )}
    </>
  );
}
