import type { Metadata } from 'next';
import Link from 'next/link';
import { Cable } from '@/components/cable';
import { JsonLd } from '@/components/json-ld';
import { TopicRow } from '@/components/topic-row';
import { api } from '@/lib/server';
import { SITE_NAME, SITE_URL } from '@/lib/site';
import type { Exam, TopicNode, TopicPage } from '@/lib/types';

export const metadata: Metadata = { alternates: { canonical: '/' } };

/** หัวข้อแรกที่มีบทเรียน ไล่ตามลำดับที่จัดไว้ */
function firstWithLessons(nodes: TopicNode[]): TopicNode | undefined {
  for (const n of nodes) {
    if (!n.lesson_count) continue;
    return firstWithLessons(n.children) ?? n;
  }
}

export default async function Home() {
  const [topics, exams] = await Promise.all([api<TopicNode[]>('/topics'), api<Exam[]>('/exams')]);
  const first = firstWithLessons(topics);
  const lessons = first ? (await api<TopicPage>(`/topics/${first.slug}`)).lessons : [];
  const next = lessons.find((l) => !l.done) ?? lessons[0];
  const started = topics.some((t) => t.done_count > 0);
  return (
    <>
      <section className="grid items-center gap-8 md:grid-cols-[1.15fr_1fr] md:gap-12">
        <div>
          <h1 className="text-4xl leading-tight sm:text-5xl lg:text-6xl lg:leading-[1.2]">เรียนไซเบอร์ตั้งแต่สายเส้นแรก</h1>
          <p className="mt-5 max-w-xl text-lg text-soft">
            เริ่มจากเครือข่ายพื้นฐานโดยไม่ต้องรู้อะไรมาก่อน อ่านบทเรียนภาษาไทย แล้วฝึกโจทย์ภาษาอังกฤษที่มีคำแปลและเฉลยทุกข้อ
          </p>
          <div className="mt-7 flex flex-wrap gap-3">
            {next && first && <Link className="btn btn-main" href={`/lessons/${next.slug}?topic=${first.slug}`}>{started ? 'เรียนต่อ' : 'เริ่มบทแรก'}</Link>}
            <Link className="btn" href="/practice">ลองทำโจทย์</Link>
          </div>
        </div>
        <div className="-mr-4 max-md:order-first max-md:ml-[20%] sm:-mr-6 md:-mr-6"><Cable /></div>
      </section>

      {topics.map((root) => (
        <section key={root.slug} className="mt-16" aria-labelledby={`t-${root.slug}`}>
          <h2 id={`t-${root.slug}`} className="text-3xl"><Link href={`/topics/${root.slug}`} className="hover:underline">{root.title_th}</Link></h2>
          <p className="mt-2 max-w-2xl text-soft">{root.summary_th}</p>
          <ul className="mt-4 border-t border-line">
            {(root.children.length ? root.children : [root]).map((t) => <TopicRow key={t.slug} topic={t} />)}
          </ul>
        </section>
      ))}

      {exams.length > 0 && (
        <section className="mt-16" aria-labelledby="exams">
          <h2 id="exams" className="text-3xl">ซ้อมสอบด้วยกติกาจริง</h2>
          <ul className="mt-5 grid gap-4">
            {exams.map((e) => (
              <li key={e.slug} className="flex flex-wrap items-center justify-between gap-5 rounded-md bg-panel p-5 sm:p-7">
                <div className="max-w-2xl">
                  <h3 className="text-xl">{e.title_th}</h3>
                  <p className="mt-1 text-soft">{e.summary_th}</p>
                </div>
                <Link className="btn btn-main" href={`/exams/${e.slug}`}>ดูกติกาและเริ่มสอบ</Link>
              </li>
            ))}
          </ul>
        </section>
      )}
      <JsonLd data={{ '@context': 'https://schema.org', '@type': 'WebSite', name: SITE_NAME, url: SITE_URL, inLanguage: 'th' }} />
    </>
  );
}
