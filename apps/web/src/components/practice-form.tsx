'use client';
import { useState } from 'react';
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

export function PracticeForm({ options, initial }: { options: { slug: string; label: string; count: number }[]; initial: string }) {
  const [topic, setTopic] = useState(initial);
  const [count, setCount] = useState(10);
  const [difficulty, setDifficulty] = useState(0);
  const [filter, setFilter] = useState<'all' | 'new' | 'wrong'>('all');
  return (
    <div className="mt-8 grid max-w-2xl gap-7">
      <label className="block">
        <span className="mb-2 block font-medium">หัวข้อ</span>
        <select className="field" value={topic} onChange={(e) => setTopic(e.target.value)}>
          {options.map((o) => <option key={o.slug} value={o.slug}>{o.label} ({o.count} ข้อ)</option>)}
        </select>
      </label>
      <Choices legend="จำนวนข้อ" name="count" value={count} onChange={setCount} options={[5, 10, 20, 50, 100].map((n) => ({ value: n, label: `${n} ข้อ` }))} />
      <Choices legend="ความยาก" name="difficulty" value={difficulty} onChange={setDifficulty} options={[{ value: 0, label: 'ทุกระดับ' }, { value: 1, label: 'ง่าย' }, { value: 2, label: 'ปานกลาง' }, { value: 3, label: 'ยาก' }]} />
      <Choices legend="เลือกจาก" name="filter" value={filter} onChange={setFilter} options={[{ value: 'all', label: 'ทุกข้อ' }, { value: 'new', label: 'ข้อที่ยังไม่เคยทำ' }, { value: 'wrong', label: 'ข้อที่ตอบผิดล่าสุด' }]} />
      <StartButton main body={{ mode: 'practice', topic, count, difficulty: difficulty || null, filter }}>เริ่มฝึก</StartButton>
    </div>
  );
}
