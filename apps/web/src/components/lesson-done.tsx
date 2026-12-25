'use client';
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { call, errorText } from '@/lib/client';

export function LessonDone({ slug, done, next }: { slug: string; done: boolean; next: string | null }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const save = async (value: boolean) => {
    setBusy(true);
    setError('');
    try {
      await call('PUT', `/lessons/${slug}/done`, { done: value });
      if (value && next) router.push(next);
      router.refresh();
    } catch (err) {
      setError(errorText(err));
    }
    setBusy(false);
  };
  return (
    <div>
      {done ? (
        <div className="flex flex-wrap items-center gap-3">
          <p className="font-medium text-good">เรียนบทนี้จบแล้ว</p>
          <button type="button" className="btn" disabled={busy} onClick={() => save(false)}>ทำเครื่องหมายว่ายังไม่จบ</button>
        </div>
      ) : (
        <button type="button" className="btn btn-main" disabled={busy} onClick={() => save(true)}>{next ? 'เรียนจบแล้ว ไปบทถัดไป' : 'เรียนจบแล้ว'}</button>
      )}
      {error && <p role="alert" className="mt-2 text-bad">{error}</p>}
    </div>
  );
}
