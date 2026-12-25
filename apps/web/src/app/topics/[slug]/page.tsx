import type { Metadata } from 'next';
import Link from 'next/link';
import { Breadcrumb } from '@/components/breadcrumb';
import { JsonLd } from '@/components/json-ld';
import { StartButton } from '@/components/start-button';
import { countText, isEmpty, TopicRow } from '@/components/topic-row';
import { api } from '@/lib/server';
import { openGraph, SITE_NAME, SITE_URL } from '@/lib/site';
import { LEVEL_TH, type TopicPage } from '@/lib/types';

type Props = { params: Promise<{ slug: string }> };
const load = async (params: Props['params']) => api<TopicPage>(`/topics/${encodeURIComponent((await params).slug)}`);

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const t = await load(params);
  return {
    title: t.title_th === t.title_en ? t.title_th : `${t.title_th} (${t.title_en})`,
    description: t.summary_th,
    robots: isEmpty(t) ? { index: false } : undefined,
    alternates: { canonical: `/topics/${t.slug}` },
    openGraph: openGraph(t.title_th, t.summary_th, `/topics/${t.slug}`),
  };
}

export default async function Topic({ params }: Props) {
  const t = await load(params);
  const url = `${SITE_URL}/topics/${t.slug}`;
  return (
    <>
      <Breadcrumb items={[{ href: '/topics', title: 'หัวข้อเรียน' }, ...t.breadcrumb.map((b) => ({ href: `/topics/${b.slug}`, title: b.title_th })), { href: `/topics/${t.slug}`, title: t.title_th }]} />
      <h1 className="text-4xl">{t.title_th}</h1>
      {t.title_en !== t.title_th && <p lang="en" className="mt-1 text-lg text-soft">{t.title_en}</p>}
      <p className="mt-4 max-w-2xl text-lg">{t.summary_th}</p>
      {isEmpty(t) ? (
        <div className="mt-8 rounded-md bg-panel p-5 sm:p-7">
          <h2 className="text-xl">หัวข้อนี้กำลังจะมา</h2>
          <p className="mt-1 mb-4 text-soft">บทเรียนและโจทย์ยังเขียนไม่เสร็จ ระหว่างนี้เริ่มจากหัวข้ออื่นได้ก่อน</p>
          <Link className="btn" href="/topics">ดูหัวข้อที่เรียนได้แล้ว</Link>
        </div>
      ) : (
        <p className="mt-2 text-soft">{countText(t)}{!t.lesson_count && ' บทเรียนกำลังจะตามมา'}</p>
      )}
      {t.question_count > 0 && (
        <div className="mt-6 flex flex-wrap items-start gap-3">
          <StartButton body={{ mode: 'practice', topics: [t.slug], count: 10 }}>ฝึกโจทย์โมดูลนี้ {Math.min(10, t.question_count)} ข้อ</StartButton>
          <Link className="btn" href={`/practice?topic=${t.slug}`}>เลือกจำนวนและความยาก</Link>
        </div>
      )}

      {t.exams.map((e) => (
        <section key={e.slug} className="mt-8 flex flex-wrap items-center justify-between gap-5 rounded-md bg-panel p-5 sm:p-7">
          <div className="max-w-2xl">
            <h2 className="text-xl">{e.title_th}</h2>
            <p className="mt-1 text-soft">{e.summary_th}</p>
          </div>
          <Link className="btn btn-main" href={`/exams/${e.slug}`}>ดูกติกาและเริ่มสอบ</Link>
        </section>
      ))}

      {t.lessons.length > 0 && (
        <section className="mt-12" aria-labelledby="lessons">
          <h2 id="lessons" className="text-2xl">บทเรียน</h2>
          <ol className="mt-5">
            {t.lessons.map((l) => (
              <li key={l.slug} className="grid grid-cols-[0.75rem_1fr] gap-5 sm:gap-7">
                <span data-on={l.done} className={`wire wire-${t.wire % 4} rounded-none border-b-2 border-bg`} aria-hidden />
                <div className="pb-8">
                  <h3 className="text-xl"><Link href={`/lessons/${l.slug}?topic=${t.slug}`} className="hover:underline">{l.title_th}</Link></h3>
                  <p className="mt-1 max-w-2xl text-soft">{l.summary_th}</p>
                  <p className="mt-1">อ่าน {l.minutes} นาที ระดับ{LEVEL_TH[l.level]}{l.done && <span className="text-good"> เรียนจบแล้ว</span>}</p>
                </div>
              </li>
            ))}
          </ol>
        </section>
      )}

      {t.children.length > 0 && (
        <section className="mt-12" aria-labelledby="children">
          <h2 id="children" className="text-2xl">หัวข้อย่อย</h2>
          <ul className="mt-4 border-t border-line">{t.children.map((c) => <TopicRow key={c.slug} topic={c} />)}</ul>
        </section>
      )}
      <JsonLd
        data={{
          '@context': 'https://schema.org', '@type': 'Course', name: t.title_th, alternateName: t.title_en, description: t.summary_th, url, inLanguage: 'th',
          isAccessibleForFree: true, provider: { '@type': 'Organization', name: SITE_NAME, url: SITE_URL },
          hasPart: t.lessons.map((l) => ({ '@type': 'LearningResource', name: l.title_th, url: `${SITE_URL}/lessons/${l.slug}` })),
        }}
      />
    </>
  );
}
