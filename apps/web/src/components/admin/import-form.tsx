'use client';
import { useState } from 'react';
import { ApiError, call, errorText } from '@/lib/client';
import { ErrorBox } from './form';

type Counts = { topics: number; lessons: number; questions: number; exams: number };

export function ImportForm() {
  const [files, setFiles] = useState<File[]>([]);
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState<Counts | null>(null);
  const [error, setError] = useState<{ text: string; details: string[] } | null>(null);
  return (
    <form
      className="grid max-w-2xl gap-5"
      onSubmit={async (e) => {
        e.preventDefault();
        setBusy(true);
        setDone(null);
        setError(null);
        try {
          const body = { files: await Promise.all(files.map(async (f) => ({ path: f.webkitRelativePath || f.name, text: await f.text() }))) };
          setDone(await call<Counts>('POST', '/admin/import', body));
        } catch (err) {
          setError({ text: errorText(err), details: err instanceof ApiError ? err.details : [] });
        }
        setBusy(false);
      }}
    >
      <input
        type="file" multiple className="field" aria-label="โฟลเดอร์เนื้อหา" ref={(el) => el?.setAttribute('webkitdirectory', '')}
        onChange={(e) => setFiles([...(e.target.files ?? [])].filter((f) => /\.(json|md)$/.test(f.name)))}
      />
      <button className="btn btn-main justify-self-start" disabled={busy || !files.length}>{busy ? 'กำลังนำเข้า' : files.length ? `นำเข้า ${files.length} ไฟล์` : 'นำเข้า'}</button>
      {done && <p role="status" className="rounded-md bg-good-bg px-4 py-3 text-good">นำเข้าแล้ว {done.topics} หัวข้อ {done.lessons} บทเรียน {done.questions} โจทย์ {done.exams} ชุดข้อสอบ</p>}
      <ErrorBox error={error} />
    </form>
  );
}
