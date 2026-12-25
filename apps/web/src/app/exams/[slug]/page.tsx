import type { Metadata } from 'next';
import { Breadcrumb } from '@/components/breadcrumb';
import { ExamStart } from '@/components/exam-start';
import { JsonLd } from '@/components/json-ld';
import { Markdown } from '@/components/markdown';
import { api } from '@/lib/server';
import { openGraph, SITE_URL } from '@/lib/site';
import type { Exam } from '@/lib/types';

type Props = { params: Promise<{ slug: string }> };
const load = async (params: Props['params']) => api<Exam>(`/exams/${encodeURIComponent((await params).slug)}`);

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const e = await load(params);
  return { title: e.title_th, description: e.summary_th, alternates: { canonical: `/exams/${e.slug}` }, openGraph: openGraph(e.title_th, e.summary_th, `/exams/${e.slug}`) };
}

const range = (e: Exam) => (e.min_questions === e.max_questions ? `${e.max_questions}` : `${e.min_questions} ถึง ${e.max_questions}`);

export default async function ExamPage({ params }: Props) {
  const e = await load(params);
  const minutes = Math.ceil((e.minutes * e.playable) / e.max_questions);
  const rules: [string, string][] = [
    ['จำนวนข้อ', `${range(e)} ข้อ`],
    ['เวลา', `${e.minutes} นาที`],
    ['เกณฑ์ผ่าน', `${e.pass_score} จาก ${e.max_score}`],
    ['การย้อนกลับ', e.allow_back ? 'ย้อนไปแก้คำตอบได้' : 'ตอบแล้วย้อนกลับไม่ได้'],
    ['รูปแบบ', e.adaptive ? 'ความยากปรับตามคำตอบ และอาจจบก่อนครบทุกข้อ' : 'ทุกคนได้จำนวนข้อเท่ากัน'],
  ];
  return (
    <div className="max-w-4xl">
      <Breadcrumb items={[{ href: '/exams', title: 'จำลองสอบ' }, { href: `/exams/${e.slug}`, title: e.title_th }]} />
      <h1 className="text-4xl">{e.title_th}</h1>
      <p lang="en" className="mt-1 text-lg text-soft">{e.title_en}</p>
      <p className="mt-4 text-lg">{e.summary_th}</p>

      <h2 className="mt-10 text-2xl">กติกา</h2>
      <dl className="mt-3 border-t border-line">
        {rules.map(([k, v]) => (
          <div key={k} className="grid gap-x-6 border-b border-line py-3 sm:grid-cols-[11rem_1fr]"><dt className="text-soft">{k}</dt><dd className="font-medium">{v}</dd></div>
        ))}
      </dl>

      <h2 className="mt-10 text-2xl">สัดส่วนแต่ละโดเมน</h2>
      <ul className="mt-4 grid gap-4">
        {e.domains.map((d, i) => (
          <li key={d.slug}>
            <p className="flex justify-between gap-4"><span>{d.title_th}</span><span className="font-medium">{d.weight}%</span></p>
            <span data-on className={`wire wire-${i % 4} mt-1 block h-2`} style={{ width: `${(d.weight / Math.max(...e.domains.map((x) => x.weight))) * 100}%` }} aria-hidden />
          </li>
        ))}
      </ul>
      {e.notes_th && <div className="mt-10"><Markdown>{e.notes_th}</Markdown></div>}

      <section className="mt-10 rounded-md bg-panel p-5 sm:p-7" aria-labelledby="start">
        <h2 id="start" className="text-2xl">เริ่มสอบ</h2>
        {e.playable === 0 ? (
          <p className="mt-2">ชุดนี้ยังไม่มีข้อสอบในคลัง</p>
        ) : (
          <>
            {e.playable < e.max_questions && (
              <p className="mt-3 rounded-md bg-warn-bg px-4 py-3">
                คลังข้อสอบยังไม่พอสำหรับข้อสอบเต็มชุด รอบนี้จึงย่อเหลือ {e.playable} ข้อในเวลา {minutes} นาที โดยคงสัดส่วนโดเมนไว้เท่าเดิม
              </p>
            )}
            <ExamStart slug={e.slug} />
          </>
        )}
      </section>
      <p className="mt-6 text-soft">
        ที่มาของกติกา: {e.source.url ? <a className="link" href={e.source.url} rel="noopener">{e.source.name}</a> : e.source.name}
        {e.source.checked && ` (ตรวจเมื่อ ${new Date(e.source.checked).toLocaleDateString('th-TH', { dateStyle: 'long', timeZone: 'UTC' })})`}
      </p>
      <JsonLd data={{ '@context': 'https://schema.org', '@type': 'Quiz', name: e.title_th, description: e.summary_th, url: `${SITE_URL}/exams/${e.slug}`, inLanguage: ['en', 'th'], educationalAlignment: { '@type': 'AlignmentObject', targetName: e.title_en } }} />
    </div>
  );
}
