import Link from 'next/link';
import type { TopicNode } from '@/lib/types';

export const isEmpty = (t: Pick<TopicNode, 'lesson_count' | 'question_count'>) => !t.lesson_count && !t.question_count;

export const countText = (t: Pick<TopicNode, 'lesson_count' | 'question_count'>) =>
  [t.lesson_count && `${t.lesson_count} บทเรียน`, t.question_count && `${t.question_count} โจทย์`].filter(Boolean).join(' และ ') || 'เร็ว ๆ นี้';

/** สายด้านซ้ายแบ่งเป็นท่อนตามบทเรียน ท่อนที่เรียนจบแล้วเป็นสีทึบ */
export function TopicRow({ topic, heading: H = 'h3' }: { topic: TopicNode; heading?: 'h2' | 'h3' }) {
  const percent = topic.lesson_count ? (topic.done_count / topic.lesson_count) * 100 : 0;
  return (
    <li className="grid grid-cols-[3rem_1fr] items-start gap-4 border-b border-line py-5 sm:grid-cols-[7rem_1fr] sm:gap-6">
      <span className={`wire wire-${topic.wire % 4} relative mt-3 h-2.5 overflow-hidden`} aria-hidden>
        <span data-on className={`wire wire-${topic.wire % 4} absolute inset-y-0 left-0 rounded-none`} style={{ width: `${percent}%` }} />
      </span>
      <div className="min-w-0">
        <H className="text-xl">
          <Link href={`/topics/${topic.slug}`} className="hover:underline">{topic.title_th}</Link>
        </H>
        <p className="mt-1 max-w-2xl text-soft">{topic.summary_th}</p>
        <p className="mt-2">
          {countText(topic)}
          {topic.done_count > 0 && <span className="text-good"> เรียนจบแล้ว {topic.done_count} บท</span>}
        </p>
        {topic.question_count > 0 && <Link className="link inline-block py-2" href={`/practice?topic=${topic.slug}`}>ฝึกโจทย์โมดูลนี้<span className="sr-only"> {topic.title_th}</span></Link>}
        {topic.children.length > 0 && (
          <ul className="mt-3 flex flex-wrap gap-2">
            {topic.children.map((c) => (
              <li key={c.slug}><Link className="block rounded-md bg-sunken px-3 py-1.5 hover:underline" href={`/topics/${c.slug}`}>{c.title_th}</Link></li>
            ))}
          </ul>
        )}
      </div>
    </li>
  );
}
