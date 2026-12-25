'use client';
import { useEffect, useState } from 'react';
import { call } from '@/lib/client';
import { StartButton } from './start-button';

function Choices<T extends string | number>({ legend, name, value, onChange, options }: {
  legend: string; name: string; value: T; onChange: (v: T) => void; options: { value: T; label: string }[];
}) {
  return (
    <fieldset>
      <legend className="mb-2 font-medium">{legend}</legend>
      <div className="flex flex-wrap gap-2">
        {options.map((o) => (
          <label key={o.value} className="btn has-checked:border-act has-checked:bg-act has-checked:text-act-ink has-focus-visible:outline-3 has-focus-visible:outline-offset-2 has-focus-visible:outline-act">
            <input type="radio" className="sr-only" name={name} checked={value === o.value} onChange={() => onChange(o.value)} />
            {o.label}
          </label>
        ))}
      </div>
    </fieldset>
  );
}

export type Module = { slug: string; title: string; questions: number; parents: string[]; tried: number; correct: number };

const ALL = 500;

export function PracticeForm({ modules, initial }: { modules: Module[]; initial: string[] }) {
  // เลือกหัวข้อแม่แล้วหัวข้อย่อยรวมอยู่ในนั้น จึงเก็บเฉพาะตัวบนสุดที่เลือก
  const topmost = (slugs: string[]) => slugs.filter((s) => !modules.find((m) => m.slug === s)?.parents.some((p) => slugs.includes(p)));
  const [selected, setSelected] = useState(() => topmost(initial));
  const [count, setCount] = useState(10);
  const [difficulty, setDifficulty] = useState(0);
  const [filter, setFilter] = useState<'all' | 'new' | 'wrong'>('all');
  const [found, setFound] = useState<{ query: string; count: number } | null>(null);

  const query = selected.length ? `topics=${selected.join(',')}&filter=${filter}${difficulty ? `&difficulty=${difficulty}` : ''}` : '';
  useEffect(() => {
    if (!query) return;
    let live = true;
    // นับไม่สำเร็จก็ยังเริ่มฝึกได้ เซิร์ฟเวอร์ตรวจอีกครั้งตอนเริ่ม
    call<{ count: number }>('GET', `/practice/count?${query}`).then((r) => live && setFound({ query, count: r.count }), () => {});
    return () => { live = false; };
  }, [query]);
  const available = found?.query === query ? found.count : null;

  const toggle = (m: Module) =>
    setSelected((s) => (s.includes(m.slug) ? s.filter((x) => x !== m.slug) : topmost([...s, m.slug])));

  const status = !selected.length
    ? 'เลือกอย่างน้อยหนึ่งโมดูลก่อนเริ่ม'
    : available === null
      ? 'กำลังนับโจทย์'
      : available === 0
        ? { all: 'ไม่มีโจทย์ระดับนี้ในโมดูลที่เลือก', new: 'ทำครบทุกข้อตามที่เลือกแล้ว', wrong: 'ไม่มีข้อที่ตอบผิดค้างอยู่' }[filter]
        : `รอบนี้ ${Math.min(count, available)} ข้อ จาก ${available} ข้อที่ตรงกับที่เลือก`;

  return (
    <div className="mt-8 grid gap-8 lg:gap-y-10 lg:grid-cols-[1fr_22rem] lg:gap-14">
      <fieldset className="min-w-0">
        <legend className="font-display text-2xl font-semibold">โมดูล</legend>
        <ul className="mt-4 border-t border-line">
          {modules.map((m) => {
            const included = m.parents.some((p) => selected.includes(p));
            return (
              <li key={m.slug} className="border-b border-line" style={{ paddingLeft: `${m.parents.length * 1.5}rem` }}>
                <label className={`flex items-start gap-4 py-3 ${included ? 'cursor-default!' : ''}`}>
                  <input type="checkbox" className="mt-1.5 size-5 shrink-0 accent-act" checked={included || selected.includes(m.slug)} disabled={included} onChange={() => toggle(m)} />
                  <span className="min-w-0 flex-1">
                    <span className="block font-medium">{m.title}</span>
                    <span className="block text-soft">
                      {m.questions} ข้อ{m.tried > 0 && ` ทำแล้ว ${m.tried} ข้อ ถูก ${m.correct} ข้อ (${Math.round((m.correct / m.tried) * 100)}%)`}
                    </span>
                  </span>
                </label>
              </li>
            );
          })}
        </ul>
      </fieldset>
      <div className="max-lg:contents lg:sticky lg:top-24 lg:grid lg:gap-7 lg:self-start">
        <Choices legend="จำนวนข้อ" name="count" value={count} onChange={setCount} options={[...[5, 10, 20, 50].map((n) => ({ value: n, label: `${n} ข้อ` })), { value: ALL, label: 'ทั้งหมด' }]} />
        <Choices legend="ความยาก" name="difficulty" value={difficulty} onChange={setDifficulty} options={[{ value: 0, label: 'ทุกระดับ' }, { value: 1, label: 'ง่าย' }, { value: 2, label: 'ปานกลาง' }, { value: 3, label: 'ยาก' }]} />
        <Choices legend="เลือกจาก" name="filter" value={filter} onChange={setFilter} options={[{ value: 'all', label: 'ทุกข้อ' }, { value: 'new', label: 'ข้อที่ยังไม่เคยทำ' }, { value: 'wrong', label: 'ข้อที่ตอบผิดล่าสุด' }]} />
        <div className="max-lg:sticky max-lg:bottom-0 max-lg:-mx-4 max-lg:border-t max-lg:border-line max-lg:bg-panel max-lg:px-4 max-lg:py-3 sm:max-lg:-mx-6 sm:max-lg:px-6">
          <p role="status" className="mb-2">{status}</p>
          <StartButton main disabled={!selected.length || available === 0} body={{ mode: 'practice', topics: selected, count, difficulty: difficulty || null, filter }}>เริ่มฝึก</StartButton>
        </div>
      </div>
    </div>
  );
}
