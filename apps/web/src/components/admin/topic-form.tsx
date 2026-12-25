'use client';
import { useRef, useState } from 'react';
import { ErrorBox, Field, OrderedPicker, Published, SlugField, useSave } from './form';

export type TopicDraft = { slug: string; parent: string | null; order: number; title_th: string; title_en: string; summary_th: string; lessons: string[]; published: boolean };

export function TopicForm({ initial, isNew, parents, lessons }: { initial: TopicDraft; isNew: boolean; parents: { slug: string; title: string }[]; lessons: { slug: string; title_th: string }[] }) {
  const [t, setT] = useState(initial);
  const set = (patch: Partial<TopicDraft>) => setT({ ...t, ...patch });
  const { busy, error, run } = useSave('/admin');
  const dialog = useRef<HTMLDialogElement>(null);
  return (
    <form className="grid max-w-2xl gap-6" onSubmit={(e) => { e.preventDefault(); void run('PUT', `/admin/topics/${t.slug}`, t); }}>
      <h1 className="text-3xl">{isNew ? 'เพิ่มหัวข้อ' : initial.title_th}</h1>
      <Field label="ชื่อภาษาไทย"><input className="field" value={t.title_th} onChange={(e) => set({ title_th: e.target.value })} required maxLength={200} /></Field>
      <Field label="ชื่อภาษาอังกฤษ"><input className="field" value={t.title_en} onChange={(e) => set({ title_en: e.target.value })} required maxLength={200} /></Field>
      <SlugField label="ชื่อในลิงก์" value={t.slug} onChange={(slug) => set({ slug })} isNew={isNew} />
      <Field label="คำอธิบายสั้น" hint="แสดงในรายการหัวข้อและผลการค้นหาของ Google"><textarea className="field" rows={3} value={t.summary_th} onChange={(e) => set({ summary_th: e.target.value })} required maxLength={300} /></Field>
      <Field label="อยู่ภายใต้หัวข้อ">
        <select className="field" value={t.parent ?? ''} onChange={(e) => set({ parent: e.target.value || null })}>
          <option value="">ไม่มี (เป็นหัวข้อหลัก)</option>
          {parents.map((p) => <option key={p.slug} value={p.slug}>{p.title}</option>)}
        </select>
      </Field>
      <Field label="ลำดับ" hint="เลขน้อยขึ้นก่อน"><input className="field max-w-32" type="number" value={t.order} onChange={(e) => set({ order: Number(e.target.value) })} /></Field>
      <OrderedPicker label="บทเรียน" value={t.lessons} onChange={(l) => set({ lessons: l })} options={lessons} />
      <Published value={t.published} onChange={(published) => set({ published })} />
      <ErrorBox error={error} />
      <div className="flex flex-wrap gap-3">
        <button className="btn btn-main" disabled={busy}>บันทึกหัวข้อ</button>
        {!isNew && <button type="button" className="btn text-bad" disabled={busy} onClick={() => dialog.current?.showModal()}>ลบหัวข้อ</button>}
      </div>
      <dialog ref={dialog} className="m-auto w-[min(28rem,calc(100%-2rem))] rounded-md bg-panel p-6 text-ink backdrop:bg-black/50">
        <h2 className="text-xl">ลบหัวข้อ {initial.title_th}</h2>
        <p className="mt-2">ลบแล้วกู้คืนไม่ได้ บทเรียนและโจทย์ในหัวข้อนี้จะยังอยู่ แต่ไม่ผูกกับหัวข้อนี้แล้ว</p>
        <div className="mt-5 flex gap-3">
          <button type="button" className="btn text-bad" onClick={() => { dialog.current?.close(); void run('DELETE', `/admin/topics/${t.slug}`); }}>ลบหัวข้อ</button>
          <button type="button" className="btn" onClick={() => dialog.current?.close()}>เก็บไว้</button>
        </div>
      </dialog>
    </form>
  );
}
