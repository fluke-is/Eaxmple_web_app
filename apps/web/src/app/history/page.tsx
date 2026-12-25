import type { Metadata } from 'next';
import Link from 'next/link';
import { api, getLearner } from '@/lib/server';
import type { AttemptSummary } from '@/lib/types';

export const metadata: Metadata = { title: 'ผลของฉัน', robots: { index: false } };

const when = new Intl.DateTimeFormat('th-TH', { dateStyle: 'medium', timeStyle: 'short', timeZone: 'Asia/Bangkok' });

export default async function History() {
  const [list, learner] = await Promise.all([api<AttemptSummary[]>('/attempts'), getLearner()]);
  return (
    <>
      <h1 className="text-4xl">ผลของฉัน</h1>
      {!learner && (
        <p className="mt-4 max-w-2xl rounded-md bg-warn-bg px-4 py-3">ผลเก็บไว้กับเบราว์เซอร์นี้เท่านั้น <Link className="link" href="/account">สมัครสมาชิก</Link>เพื่อเปิดดูจากเครื่องอื่นได้ ผลเดิมจะตามไปด้วย</p>
      )}
      {list.length ? (
        <ul className="mt-6 border-t border-line">
          {list.map((a) => (
            <li key={a.id} className="flex flex-wrap items-center justify-between gap-x-6 gap-y-2 border-b border-line py-4">
              <div className="min-w-0">
                <h2 className="text-lg"><Link className="hover:underline" href={`/attempts/${a.id}`}>{a.title_th}</Link></h2>
                <p className="text-soft">{a.mode === 'simulation' ? 'จำลองสอบ' : 'ฝึกทำโจทย์'} {when.format(new Date(a.started_at))}</p>
              </div>
              {!a.finished ? (
                <Link className="btn" href={`/attempts/${a.id}`}>ทำต่อ (ตอบแล้ว {a.answered} ข้อ)</Link>
              ) : (
                <p className="text-right">
                  {a.passed !== null && <strong className={a.passed ? 'text-good' : 'text-bad'}>{a.passed ? 'ผ่าน' : 'ยังไม่ผ่าน'} {a.score}/{a.max_score}</strong>}
                  <span className="block">{a.passed === null && !a.answered ? 'ไม่ได้ตอบ' : `ถูก ${a.correct} จาก ${a.total} ข้อ`}</span>
                </p>
              )}
            </li>
          ))}
        </ul>
      ) : (
        <div className="mt-6"><p className="mb-4">ยังไม่มีผลการทำโจทย์</p><Link className="btn btn-main" href="/practice">เริ่มฝึกทำโจทย์</Link></div>
      )}
    </>
  );
}
