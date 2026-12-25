'use client';
import { useState } from 'react';
import { LEVEL_TH, type Level } from '@/lib/types';
import { Markdown } from '../markdown';
import { ErrorBox, Field, Published, SlugField, useSave } from './form';

export type LessonDraft = {
  slug: string; title_th: string; title_en: string; summary_th: string; minutes: number; level: Level; body: string;
  quiz: string[]; sources: { name: string; url?: string | null }[]; published: boolean;
};

export function LessonForm({ initial, isNew }: { initial: LessonDraft; isNew: boolean }) {
  const [l, setL] = useState(initial);
  const [quiz, setQuiz] = useState(initial.quiz.join('\n'));
  const [sources, setSources] = useState(initial.sources.map((s) => (s.url ? `${s.name} | ${s.url}` : s.name)).join('\n'));
  const [preview, setPreview] = useState(false);
  const set = (patch: Partial<LessonDraft>) => setL({ ...l, ...patch });
  const { busy, error, run } = useSave('/admin/lessons');
  const lines = (s: string) => s.split('\n').map((x) => x.trim()).filter(Boolean);
  return (
    <form
      className="grid max-w-3xl gap-6"
      onSubmit={(e) => {
        e.preventDefault();
        void run('PUT', `/admin/lessons/${l.slug}`, {
          ...l,
          quiz: lines(quiz),
          sources: lines(sources).map((s) => { const [name, url] = s.split(' | '); return { name, url: url?.trim() || null }; }),
        });
      }}
    >
      <h1 className="text-3xl">{isNew ? 'เพิ่มบทเรียน' : initial.title_th}</h1>
      <Field label="ชื่อภาษาไทย"><input className="field" value={l.title_th} onChange={(e) => set({ title_th: e.target.value })} required maxLength={200} /></Field>
      <Field label="ชื่อภาษาอังกฤษ"><input className="field" value={l.title_en} onChange={(e) => set({ title_en: e.target.value })} required maxLength={200} /></Field>
      <SlugField label="ชื่อในลิงก์" value={l.slug} onChange={(slug) => set({ slug })} isNew={isNew} />
      <Field label="คำอธิบายสั้น" hint="แสดงในรายการบทเรียนและผลการค้นหาของ Google"><textarea className="field" rows={3} value={l.summary_th} onChange={(e) => set({ summary_th: e.target.value })} required maxLength={300} /></Field>
      <div className="grid gap-6 sm:grid-cols-2">
        <Field label="เวลาอ่าน (นาที)"><input className="field" type="number" min={1} max={600} value={l.minutes} onChange={(e) => set({ minutes: Number(e.target.value) })} required /></Field>
        <Field label="ระดับ"><select className="field" value={l.level} onChange={(e) => set({ level: e.target.value as Level })}>{Object.entries(LEVEL_TH).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select></Field>
      </div>
      <div>
        <div className="mb-1 flex items-center justify-between"><span className="font-medium" id="body-label">เนื้อหา (Markdown)</span><button type="button" className="min-h-11 text-act underline" onClick={() => setPreview(!preview)}>{preview ? 'แก้ไข' : 'ดูตัวอย่าง'}</button></div>
        {preview ? <div className="rounded-md bg-panel p-5"><Markdown>{l.body}</Markdown></div> : <textarea aria-labelledby="body-label" className="field font-mono leading-relaxed" rows={22} value={l.body} onChange={(e) => set({ body: e.target.value })} required />}
      </div>
      <Field label="โจทย์ท้ายบท" hint="ใส่รหัสโจทย์บรรทัดละหนึ่งข้อ"><textarea className="field font-mono" rows={4} value={quiz} onChange={(e) => setQuiz(e.target.value)} /></Field>
      <Field label="แหล่งอ้างอิง" hint="บรรทัดละหนึ่งแหล่ง เช่น RFC 1122 | https://example.com"><textarea className="field" rows={3} value={sources} onChange={(e) => setSources(e.target.value)} /></Field>
      <Published value={l.published} onChange={(published) => set({ published })} />
      <ErrorBox error={error} />
      <button className="btn btn-main justify-self-start" disabled={busy}>บันทึกบทเรียน</button>
      {isNew && <p className="text-soft">บันทึกแล้วไปที่หน้าหัวข้อ เพื่อเลือกว่าบทนี้อยู่ในหัวข้อใดบ้าง</p>}
    </form>
  );
}
