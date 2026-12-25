'use client';
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { call, errorText } from '@/lib/client';

export function StartButton({ body, children, main, disabled }: { body: object; children: React.ReactNode; main?: boolean; disabled?: boolean }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  return (
    <div>
      <button
        type="button"
        className={`btn ${main ? 'btn-main' : ''}`}
        disabled={busy || disabled}
        onClick={async () => {
          setBusy(true);
          setError('');
          try {
            const { id } = await call<{ id: string }>('POST', '/attempts', body);
            router.push(`/attempts/${id}`);
          } catch (err) {
            setError(errorText(err));
            setBusy(false);
          }
        }}
      >
        {busy ? 'กำลังเตรียมข้อสอบ' : children}
      </button>
      {error && <p role="alert" className="mt-2 text-bad">{error}</p>}
    </div>
  );
}
