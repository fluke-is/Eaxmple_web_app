'use client';
import Link from 'next/link';
import { useEffect, useRef, useState } from 'react';
import type { Attempt } from '@/lib/types';
import { Question } from './question';

export function Result({ attempt: a }: { attempt: Attempt }) {
  const r = a.result!;
  const [onlyWrong, setOnlyWrong] = useState(r.correct < r.total);
  const [thai, setThai] = useState(true);
  const heading = useRef<HTMLHeadingElement>(null);
  useEffect(() => {
    window.scrollTo({ top: 0 });
    heading.current?.focus({ preventScroll: true });
  }, []);
  const percent = r.total ? Math.round((r.correct / r.total) * 100) : 0;
  const items = a.items.filter((i) => !onlyWrong || !i.reveal?.correct);
  const weakest = [...r.domains].sort((x, y) => x.correct / x.total - y.correct / y.total)[0];
  return (
    <div className="mx-auto max-w-3xl">
      <p className="text-soft">{a.title_th}</p>
      <h1 ref={heading} tabIndex={-1} className={`mt-1 outline-none text-4xl ${r.passed === null ? '' : r.passed ? 'text-good' : 'text-bad'}`}>
        {r.passed === null ? (r.total ? `ตอบถูก ${r.correct} จาก ${r.total} ข้อ` : 'ยังไม่ได้ตอบข้อไหน') : r.passed ? 'ผ่านเกณฑ์จำลอง' : 'ยังไม่ผ่านเกณฑ์จำลอง'}
      </h1>
      {r.score !== null && (
        <>
          <p className="mt-3 text-lg">คะแนนประมาณ <strong>{r.score}</strong> จาก {r.max_score} (เกณฑ์ {r.pass_score}) ตอบถูก {r.correct} จาก {r.total} ข้อ คิดเป็น {percent}%</p>
          <p className="mt-2 max-w-2xl text-soft">
            {a.adaptive ? 'คะแนนคิดจากระดับความยากของข้อที่ตอบถูก จึงไม่เท่ากับเปอร์เซ็นต์ที่ถูก ' : ''}
            ผู้จัดสอบไม่เปิดเผยสูตรคะแนนจริง ใช้ตัวเลขนี้ดูความพร้อมเท่านั้น
          </p>
        </>
      )}

      {r.domains.length > 0 && (
        <section className="mt-10" aria-labelledby="domains">
          <h2 id="domains" className="text-2xl">ผลแยกตามหัวข้อ</h2>
          <ul className="mt-4 grid gap-4">
            {r.domains.map((d) => {
              const p = Math.round((d.correct / d.total) * 100);
              return (
                <li key={d.slug}>
                  <p className="flex flex-wrap justify-between gap-x-4"><Link className="hover:underline" href={`/topics/${d.slug}`}>{d.title_th}</Link><span>{d.correct}/{d.total} ข้อ ({p}%)</span></p>
                  <span className="wire wire-2 mt-1 flex h-2.5 overflow-hidden" aria-hidden><span data-on className="wire wire-2 rounded-none" style={{ width: `${p}%` }} /></span>
                  <Link className="link inline-block py-2" href={`/practice?topic=${d.slug}`}>ฝึกเฉพาะโมดูลนี้<span className="sr-only"> {d.title_th}</span></Link>
                </li>
              );
            })}
          </ul>
          {weakest && weakest.correct < weakest.total && (
            <p className="mt-5">หัวข้อที่ควรทบทวนก่อนคือ <Link className="link" href={`/practice?topic=${weakest.slug}`}>{weakest.title_th}</Link></p>
          )}
        </section>
      )}
      <div className="mt-8 flex flex-wrap gap-3">
        <Link className="btn btn-main" href={a.exam ? `/exams/${a.exam}` : `/practice${a.topics.length ? `?${a.topics.map((t) => `topic=${t}`).join('&')}` : ''}`}>{a.exam ? 'สอบอีกรอบ' : 'ฝึกอีกรอบ'}</Link>
        <Link className="btn" href="/history">ดูผลทั้งหมด</Link>
      </div>

      {a.items.length > 0 && (
        <section className="mt-12" aria-labelledby="review">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 id="review" className="text-2xl">เฉลย</h2>
            <div className="flex flex-wrap gap-2">
              <button type="button" className="btn" aria-pressed={thai} onClick={() => setThai(!thai)}>{thai ? 'ซ่อนคำแปลไทย' : 'แสดงคำแปลไทย'}</button>
              {r.correct < r.total && r.correct > 0 && <button type="button" className="btn" onClick={() => setOnlyWrong(!onlyWrong)}>{onlyWrong ? `ดูทั้ง ${r.total} ข้อ` : `ดูเฉพาะ ${r.total - r.correct} ข้อที่ผิด`}</button>}
            </div>
          </div>
          <ol className="mt-4">
            {items.map((i) => (
              <li key={i.seq} className="border-t border-line py-8">
                <p className="mb-2 text-soft">ข้อ {i.seq}</p>
                <Question item={i} thai={thai} selected={i.response ?? []} />
              </li>
            ))}
          </ol>
        </section>
      )}
    </div>
  );
}
