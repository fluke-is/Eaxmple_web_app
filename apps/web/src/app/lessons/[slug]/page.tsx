import type { Metadata } from 'next';
import Link from 'next/link';
import { Breadcrumb } from '@/components/breadcrumb';
import { JsonLd } from '@/components/json-ld';
import { LessonDone } from '@/components/lesson-done';
import { Markdown } from '@/components/markdown';
import { StartButton } from '@/components/start-button';
import { api } from '@/lib/server';
import { openGraph, SITE_NAME, SITE_URL } from '@/lib/site';
import { LEVEL_TH, type LessonPage } from '@/lib/types';

type Props = { params: Promise<{ slug: string }>; searchParams: Promise<{ topic?: string | string[] }> };
async function load({ params, searchParams }: Props) {
  const { topic } = await searchParams;
  const query = typeof topic === 'string' ? `?topic=${encodeURIComponent(topic)}` : '';
  return api<LessonPage>(`/lessons/${encodeURIComponent((await params).slug)}${query}`);
}

export async function generateMetadata(props: Props): Promise<Metadata> {
  const l = await load(props);
  return {
    title: l.title_th,
    description: l.summary_th,
    // บทเดียวกันเปิดจากหลายหัวข้อได้ แต่ให้ Google เห็นเป็นหน้าเดียว
    alternates: { canonical: `/lessons/${l.slug}` },
    openGraph: { ...openGraph(l.title_th, l.summary_th, `/lessons/${l.slug}`), type: 'article', modifiedTime: l.updated_at },
  };
}

export default async function Lesson(props: Props) {
  const l = await load(props);
  const at = l.siblings.findIndex((s) => s.slug === l.slug);
  const href = (slug: string) => `/lessons/${slug}${l.topic ? `?topic=${l.topic.slug}` : ''}`;
  const prev = l.siblings[at - 1];
  const next = l.siblings[at + 1];
  const others = l.topics.filter((t) => t.slug !== l.topic?.slug);

  const list = (
    <ol>
      {l.siblings.map((s) => (
        <li key={s.slug} className="grid grid-cols-[0.5rem_1fr] gap-4">
          <span data-on={s.done} className="wire wire-2 rounded-none border-b-2 border-bg" aria-hidden />
          <Link href={href(s.slug)} aria-current={s.slug === l.slug ? 'page' : undefined} className={`py-2 hover:underline ${s.slug === l.slug ? 'font-bold' : 'text-soft'}`}>
            {s.title_th}{s.done && <span className="sr-only"> (เรียนจบแล้ว)</span>}
          </Link>
        </li>
      ))}
    </ol>
  );

  return (
    <div className="grid gap-10 lg:grid-cols-[1fr_17rem] lg:gap-14">
      <article className="min-w-0">
        <Breadcrumb items={[{ href: '/topics', title: 'หัวข้อเรียน' }, ...(l.topic ? [{ href: `/topics/${l.topic.slug}`, title: l.topic.title_th }] : []), { href: `/lessons/${l.slug}`, title: l.title_th }]} />
        <h1 className="text-3xl sm:text-4xl">{l.title_th}</h1>
        {l.title_en !== l.title_th && <p lang="en" className="mt-1 text-lg text-soft">{l.title_en}</p>}
        <p className="mt-3 text-soft">อ่าน {l.minutes} นาที ระดับ{LEVEL_TH[l.level]}</p>
        {l.siblings.length > 1 && (
          <details className="mt-5 rounded-md bg-panel lg:hidden">
            <summary className="min-h-11 px-4 py-2.5 font-medium">บทเรียนในหัวข้อนี้ ({at + 1} จาก {l.siblings.length})</summary>
            <div className="px-4 pb-4">{list}</div>
          </details>
        )}
        <div className="mt-8 text-[1.0625rem]"><Markdown>{l.body_md}</Markdown></div>

        {l.sources.length > 0 && (
          <section className="mt-10 max-w-[44rem] text-soft">
            <h2 className="text-lg">แหล่งอ้างอิง</h2>
            <ul className="mt-1 list-disc pl-6">
              {l.sources.map((s) => <li key={s.name}>{s.url ? <a className="link" href={s.url} rel="noopener">{s.name}</a> : s.name}</li>)}
            </ul>
          </section>
        )}
        {others.length > 0 && (
          <p className="mt-6 text-soft">บทนี้ใช้ในหัวข้ออื่นด้วย: {others.map((t, i) => <span key={t.slug}>{i > 0 && ', '}<Link className="link" href={`/topics/${t.slug}`}>{t.title_th}</Link></span>)}</p>
        )}

        {l.quiz_count > 0 && (
          <section className="mt-10 max-w-[44rem] rounded-md bg-panel p-5 sm:p-7">
            <h2 className="text-xl">วัดผลท้ายบท</h2>
            <p className="mt-1 mb-4 text-soft">{l.quiz_count} ข้อ ตอบแล้วเห็นเฉลยพร้อมคำอธิบายทันที</p>
            <StartButton body={{ mode: 'practice', lesson: l.slug }}>ทำโจทย์ท้ายบท</StartButton>
          </section>
        )}
        <div className="mt-8"><LessonDone slug={l.slug} done={l.done} next={next ? href(next.slug) : null} /></div>
        <nav aria-label="บทก่อนหน้าและถัดไป" className="mt-10 flex max-w-[44rem] flex-wrap justify-between gap-4 border-t border-line pt-5">
          {prev ? <Link className="link" href={href(prev.slug)}>บทก่อนหน้า: {prev.title_th}</Link> : <span />}
          {next && <Link className="link sm:text-right" href={href(next.slug)}>บทถัดไป: {next.title_th}</Link>}
        </nav>
      </article>
      {l.siblings.length > 1 && (
        <aside className="max-lg:hidden">
          <div className="sticky top-24 max-h-[calc(100dvh-7rem)] overflow-y-auto">
            <h2 className="mb-3 text-lg">{l.topic!.title_th}</h2>
            {list}
          </div>
        </aside>
      )}
      <JsonLd
        data={{
          '@context': 'https://schema.org', '@type': 'LearningResource', name: l.title_th, alternateName: l.title_en, description: l.summary_th,
          url: `${SITE_URL}/lessons/${l.slug}`, inLanguage: 'th', isAccessibleForFree: true, dateModified: l.updated_at,
          timeRequired: `PT${l.minutes}M`, educationalLevel: l.level, publisher: { '@type': 'Organization', name: SITE_NAME },
        }}
      />
    </div>
  );
}
