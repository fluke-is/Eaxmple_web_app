'use client';
import { useState } from 'react';
import { DIFFICULTY_TH } from '@/lib/types';
import { ErrorBox, Field, OrderedPicker, Published, SlugField, useSave } from './form';

export type QuestionDraft = {
  id: string; topics: string[]; type: 'single' | 'multiple'; difficulty: 1 | 2 | 3; stem_en: string; stem_th: string;
  choices: { key: string; en: string; th: string; why_th?: string | null }[]; answer: string[]; explanation_th: string; explanation_en?: string | null;
  lesson: string | null; source: { name: string; url?: string | null; license: string }; published: boolean;
};
type Option = { slug: string; title_th: string };

export function QuestionForm({ initial, isNew, topics, lessons }: { initial: QuestionDraft; isNew: boolean; topics: Option[]; lessons: Option[] }) {
  const [q, setQ] = useState(initial);
  const set = (patch: Partial<QuestionDraft>) => setQ({ ...q, ...patch });
  const { busy, error, run } = useSave('/admin/questions');
  const setChoice = (key: string, patch: object) => set({ choices: q.choices.map((c) => (c.key === key ? { ...c, ...patch } : c)) });
  const toggle = (key: string) => set({ answer: q.type === 'single' ? [key] : q.answer.includes(key) ? q.answer.filter((k) => k !== key) : [...q.answer, key] });
  const freeKey = [...'ABCDEF'].find((k) => !q.choices.some((c) => c.key === k));
  return (
    <form className="grid max-w-3xl gap-6" onSubmit={(e) => { e.preventDefault(); void run('PUT', `/admin/questions/${q.id}`, { ...q, source: { ...q.source, url: q.source.url || null } }); }}>
      <h1 className="text-3xl">{isNew ? 'เพิ่มโจทย์' : 'แก้โจทย์'}</h1>
      <SlugField label="รหัสโจทย์" value={q.id} onChange={(id) => set({ id })} isNew={isNew} />
      <Field label="โจทย์ภาษาอังกฤษ"><textarea lang="en" className="field" rows={4} value={q.stem_en} onChange={(e) => set({ stem_en: e.target.value })} required /></Field>
      <Field label="คำแปลไทย"><textarea className="field" rows={4} value={q.stem_th} onChange={(e) => set({ stem_th: e.target.value })} required /></Field>
      <div className="grid gap-6 sm:grid-cols-2">
        <Field label="รูปแบบ"><select className="field" value={q.type} onChange={(e) => set({ type: e.target.value as QuestionDraft['type'], answer: q.answer.slice(0, 1) })}><option value="single">คำตอบเดียว</option><option value="multiple">หลายคำตอบ</option></select></Field>
        <Field label="ความยาก"><select className="field" value={q.difficulty} onChange={(e) => set({ difficulty: Number(e.target.value) as 1 | 2 | 3 })}>{Object.entries(DIFFICULTY_TH).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select></Field>
      </div>
      <fieldset className="grid gap-4">
        <legend className="font-medium">ตัวเลือก</legend>
        <p className="text-soft">ทำเครื่องหมายหน้าคำตอบที่ถูก เว็บสลับลำดับตัวเลือกให้ทุกครั้ง คำอธิบายจึงไม่ควรอ้างถึงตัวอักษร</p>
        {q.choices.map((c, i) => (
          <div key={c.key} className="grid grid-cols-[2.75rem_1fr] rounded-md bg-panel p-3">
            <input className="mt-3 size-5 accent-act" type={q.type === 'single' ? 'radio' : 'checkbox'} name="answer" checked={q.answer.includes(c.key)} onChange={() => toggle(c.key)} aria-label={`ตัวเลือก ${i + 1} ถูก`} />
            <div className="grid gap-2">
              <input lang="en" className="field" value={c.en} onChange={(e) => setChoice(c.key, { en: e.target.value })} placeholder="ภาษาอังกฤษ" aria-label={`ตัวเลือก ${i + 1} ภาษาอังกฤษ`} required />
              <input className="field" value={c.th} onChange={(e) => setChoice(c.key, { th: e.target.value })} placeholder="คำแปลไทย" aria-label={`ตัวเลือก ${i + 1} คำแปลไทย`} required />
              <input className="field" value={c.why_th ?? ''} onChange={(e) => setChoice(c.key, { why_th: e.target.value })} placeholder="ถูกหรือผิดเพราะอะไร (ไม่บังคับ)" aria-label={`เหตุผลของตัวเลือก ${i + 1}`} />
              {q.choices.length > 2 && <button type="button" className="min-h-11 justify-self-start text-bad underline" onClick={() => set({ choices: q.choices.filter((x) => x.key !== c.key), answer: q.answer.filter((k) => k !== c.key) })}>เอาตัวเลือกนี้ออก</button>}
            </div>
          </div>
        ))}
        {freeKey && <button type="button" className="btn justify-self-start" onClick={() => set({ choices: [...q.choices, { key: freeKey, en: '', th: '', why_th: '' }] })}>เพิ่มตัวเลือก</button>}
      </fieldset>
      <Field label="คำอธิบายเฉลย"><textarea className="field" rows={6} value={q.explanation_th} onChange={(e) => set({ explanation_th: e.target.value })} required /></Field>
      <OrderedPicker label="หัวข้อ" value={q.topics} onChange={(t) => set({ topics: t })} options={topics} />
      <Field label="บทเรียนที่ให้ทบทวน"><select className="field" value={q.lesson ?? ''} onChange={(e) => set({ lesson: e.target.value || null })}><option value="">ไม่ระบุ</option>{lessons.map((l) => <option key={l.slug} value={l.slug}>{l.title_th}</option>)}</select></Field>
      <div className="grid gap-6 sm:grid-cols-2">
        <Field label="ที่มา"><input className="field" value={q.source.name} onChange={(e) => set({ source: { ...q.source, name: e.target.value } })} required /></Field>
        <Field label="สิทธิ์ใช้งาน"><input className="field" value={q.source.license} onChange={(e) => set({ source: { ...q.source, license: e.target.value } })} required /></Field>
      </div>
      <Field label="ลิงก์ที่มา"><input className="field" type="url" value={q.source.url ?? ''} onChange={(e) => set({ source: { ...q.source, url: e.target.value } })} /></Field>
      <Published value={q.published} onChange={(published) => set({ published })} />
      <ErrorBox error={error} />
      <button className="btn btn-main justify-self-start" disabled={busy}>บันทึกโจทย์</button>
    </form>
  );
}
