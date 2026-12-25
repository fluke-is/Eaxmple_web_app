'use client';
import { useCallback, useEffect, useRef, useState } from 'react';
import { call, errorText } from '@/lib/client';
import type { Attempt } from '@/lib/types';
import { Question } from './question';
import { Result } from './result';

const clock = (s: number) => {
  const h = Math.floor(s / 3600);
  const two = (n: number) => String(n).padStart(2, '0');
  return `${h ? `${h}:` : ''}${two(Math.floor((s % 3600) / 60))}:${two(s % 60)}`;
};

function useCountdown(seconds: number | null, onEnd: () => void) {
  const [left, setLeft] = useState(seconds);
  const end = useRef(onEnd);
  useEffect(() => { end.current = onEnd; });
  useEffect(() => {
    setLeft(seconds);
    if (seconds === null) return;
    const deadline = Date.now() + seconds * 1000;
    const timer = setInterval(() => {
      const now = Math.max(0, Math.ceil((deadline - Date.now()) / 1000));
      setLeft(now);
      if (now === 0) {
        clearInterval(timer);
        end.current();
      }
    }, 500);
    return () => clearInterval(timer);
  }, [seconds]);
  return left;
}

export function Player({ initial }: { initial: Attempt }) {
  const [a, setA] = useState(initial);
  const linear = a.mode === 'simulation' && !a.allow_back;
  const [seq, setSeq] = useState(() => (initial.items.find((i) => !i.response) ?? initial.items[0])?.seq ?? 1);
  const [draft, setDraft] = useState<Record<number, string[]>>({});
  const [thai, setThai] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const heading = useRef<HTMLHeadingElement>(null);
  const dialog = useRef<HTMLDialogElement>(null);

  const item = linear ? a.items[0] : (a.items.find((i) => i.seq === seq) ?? a.items[0]);
  const selected = item ? (draft[item.seq] ?? item.response ?? []) : [];
  const unanswered = a.max_questions - a.answered;

  const run = useCallback(async (request: () => Promise<Attempt>) => {
    setBusy(true);
    setError('');
    try {
      const next = await request();
      setA(next);
      return next;
    } catch (err) {
      setError(errorText(err));
    } finally {
      setBusy(false);
    }
  }, []);

  const left = useCountdown(a.seconds_left, () => void run(() => call('GET', `/attempts/${a.id}`)));

  // เปลี่ยนข้อแล้วเลื่อนไปต้นโจทย์ ทั้งสำหรับสายตาและโปรแกรมอ่านจอ
  const current = item?.seq;
  const first = useRef(true);
  useEffect(() => {
    if (first.current) {
      first.current = false;
      return;
    }
    window.scrollTo({ top: 0 });
    heading.current?.focus({ preventScroll: true });
  }, [current]);

  if (a.result) return <Result attempt={a} />;
  if (!item) return null;

  const select = (key: string) =>
    setDraft((d) => ({
      ...d,
      [item.seq]: item.question.type === 'single' ? [key] : selected.includes(key) ? selected.filter((k) => k !== key) : [...selected, key],
    }));

  const nextOpen = a.items.find((i) => !i.response && i.seq > item.seq) ?? a.items.find((i) => !i.response && i.seq !== item.seq);
  const submit = async () => {
    const next = await run(() => call('POST', `/attempts/${a.id}/answers`, { seq: item.seq, response: selected }));
    if (next && !next.result && a.mode === 'simulation' && a.allow_back) setSeq(Math.min(item.seq + 1, a.items.length));
  };
  const finish = async () => {
    dialog.current?.close();
    await run(() => call('POST', `/attempts/${a.id}/finish`));
  };
  const flag = async () => {
    const flagged = !item.flagged;
    try {
      await call('PUT', `/attempts/${a.id}/flags/${item.seq}`, { flagged });
      setA((p) => ({ ...p, items: p.items.map((i) => (i.seq === item.seq ? { ...i, flagged } : i)) }));
    } catch (err) {
      setError(errorText(err));
    }
  };

  const done = item.reveal !== null;
  return (
    <div className="mx-auto max-w-3xl">
      <div className="flex flex-wrap items-center justify-between gap-x-6 gap-y-2">
        <h1 className="text-lg">{a.title_th}</h1>
        {left !== null && (
          <p role="timer" className={`rounded-md px-3 py-1 font-display text-xl font-semibold tabular-nums ${left <= 300 ? 'bg-bad-bg text-bad' : 'bg-panel'}`}>
            <span className="sr-only">เวลาที่เหลือ </span>{clock(left)}
          </p>
        )}
      </div>
      <p className="mt-2 text-soft">
        ข้อ {item.seq}{a.adaptive ? ` (ทั้งหมด ${a.min_questions === a.max_questions ? '' : `${a.min_questions} ถึง `}${a.max_questions} ข้อ)` : ` จาก ${a.max_questions}`}
      </p>
      <div className="mt-2 flex h-2.5 overflow-hidden rounded-full" aria-hidden>
        {Array.from({ length: a.max_questions }, (_, i) => (
          <span key={i} data-on={linear ? i < a.answered : a.items[i]?.response != null} className="wire wire-2 flex-1 rounded-none shadow-none" />
        ))}
      </div>
      <p className="sr-only" role="status">{left !== null && left <= 300 && left > 0 ? 'เหลือเวลาไม่ถึง 5 นาที' : ''}</p>

      {item.question.stem_th && (
        <button type="button" className="mt-5 min-h-11 text-act underline underline-offset-4" aria-pressed={thai} onClick={() => setThai(!thai)}>
          {thai ? 'ซ่อนคำแปลไทย' : 'แสดงคำแปลไทย'}
        </button>
      )}
      <form
        className={item.question.stem_th ? 'mt-2' : 'mt-6'}
        onSubmit={(e) => {
          e.preventDefault();
          if (!busy && !done && selected.length) void submit();
        }}
      >
        <Question key={item.seq} item={item} thai={thai} selected={selected} onSelect={select} headingRef={heading} />
        {error && <p role="alert" className="mt-4 rounded-md bg-bad-bg px-4 py-3 text-bad">{error}</p>}
        <div className="mt-6 flex flex-wrap items-center gap-3">
          {done ? (
            nextOpen
              ? <button key="next" type="button" className="btn btn-main" onClick={() => setSeq(nextOpen.seq)}>ข้อถัดไป</button>
              : <button key="end" type="button" className="btn btn-main" disabled={busy} onClick={finish}>ดูผล</button>
          ) : (
            <button key="submit" type="submit" className="btn btn-main" disabled={busy || !selected.length}>
              {a.mode === 'practice' ? 'ตรวจคำตอบ' : linear ? 'ยืนยันคำตอบ' : 'บันทึกคำตอบ'}
            </button>
          )}
          {!linear && a.mode === 'simulation' && <button type="button" className="btn" aria-pressed={item.flagged} onClick={flag}>{item.flagged ? 'เลิกปักธง' : 'ปักธงไว้กลับมาดู'}</button>}
          <button type="button" className="ml-auto min-h-11 text-soft underline underline-offset-4 hover:text-ink" onClick={() => dialog.current?.showModal()}>
            {a.mode === 'practice' ? 'จบการฝึก' : 'ส่งข้อสอบ'}
          </button>
        </div>
      </form>

      {!linear && a.items.length > 1 && (
        <nav aria-label="ไปยังข้อ" className="mt-10 border-t border-line pt-5">
          <ol className="flex flex-wrap gap-2">
            {a.items.map((i) => {
              const tone = i.reveal ? (i.reveal.correct ? 'bg-good-bg text-good' : 'bg-bad-bg text-bad') : i.flagged ? 'bg-warn-bg text-warn' : i.response ? 'bg-sunken font-bold' : 'bg-panel';
              const state = i.reveal ? (i.reveal.correct ? 'ตอบถูก' : 'ตอบผิด') : [i.response ? 'ตอบแล้ว' : 'ยังไม่ตอบ', i.flagged && 'ปักธง'].filter(Boolean).join(' ');
              return (
                <li key={i.seq}>
                  <button type="button" onClick={() => setSeq(i.seq)} aria-current={i.seq === item.seq ? 'step' : undefined} aria-label={`ข้อ ${i.seq} ${state}`}
                    className={`size-11 rounded-md tabular-nums ${tone} ${i.seq === item.seq ? 'shadow-[inset_0_0_0_2px_var(--act)]' : ''}`}>{i.seq}</button>
                </li>
              );
            })}
          </ol>
        </nav>
      )}

      <dialog ref={dialog} className="m-auto w-[min(28rem,calc(100%-2rem))] rounded-md bg-panel p-6 text-ink backdrop:bg-black/50" aria-labelledby="end-title">
        <h2 id="end-title" className="text-xl">{a.mode === 'practice' ? 'จบการฝึกรอบนี้' : 'ส่งข้อสอบตอนนี้'}</h2>
        <p className="mt-2">
          {a.mode === 'practice'
            ? `ตอบแล้ว ${a.answered} ข้อ ข้อที่ยังไม่ตอบจะไม่นับในผล`
            : a.adaptive
              ? `ตอบแล้ว ${a.answered} ข้อ ${a.answered < a.min_questions ? `ยังไม่ครบขั้นต่ำ ${a.min_questions} ข้อ ผลจะเป็นไม่ผ่าน` : ''}`
              : `ยังไม่ได้ตอบ ${unanswered} ข้อ ข้อเหล่านี้จะนับว่าผิด`}
        </p>
        <div className="mt-5 flex flex-wrap gap-3">
          <button type="button" className="btn btn-main" onClick={finish}>{a.mode === 'practice' ? 'จบการฝึก' : 'ส่งข้อสอบ'}</button>
          <button type="button" className="btn" onClick={() => dialog.current?.close()}>ทำต่อ</button>
        </div>
      </dialog>
    </div>
  );
}
