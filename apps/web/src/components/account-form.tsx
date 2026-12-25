'use client';
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { ApiError, call, errorText } from '@/lib/client';

export function AccountForm() {
  const router = useRouter();
  const [isNew, setIsNew] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  return (
    <div className="max-w-md">
      <h1 className="text-4xl">{isNew ? 'สมัครสมาชิก' : 'เข้าสู่ระบบ'}</h1>
      <p className="mt-3 text-soft">เรียนและทำโจทย์ได้โดยไม่ต้องมีบัญชี บัญชีช่วยให้ความคืบหน้าตามไปทุกเครื่อง</p>
      <form
        className="mt-6 grid gap-5"
        onSubmit={async (e) => {
          e.preventDefault();
          setBusy(true);
          setError('');
          try {
            await call('POST', isNew ? '/auth/register' : '/auth/login', Object.fromEntries(new FormData(e.currentTarget)));
            router.push('/history');
            router.refresh();
          } catch (err) {
            setError(err instanceof ApiError && err.details.length ? err.details.map((d) => d.replace(/^\w+: /, '')).join(' ') : errorText(err));
            setBusy(false);
          }
        }}
      >
        {isNew && <label>ชื่อที่ใช้แสดง<input className="field mt-1" name="name" autoComplete="nickname" required maxLength={80} /></label>}
        <label>อีเมล<input className="field mt-1" name="email" type="email" autoComplete="email" required /></label>
        <label>
          รหัสผ่าน{isNew && <span className="text-soft"> (อย่างน้อย 10 ตัว)</span>}
          <input className="field mt-1" name="password" type="password" autoComplete={isNew ? 'new-password' : 'current-password'} required minLength={isNew ? 10 : undefined} />
        </label>
        {error && <p role="alert" className="text-bad">{error}</p>}
        <button className="btn btn-main" disabled={busy}>{isNew ? 'สมัครสมาชิก' : 'เข้าสู่ระบบ'}</button>
      </form>
      <button type="button" className="mt-5 min-h-11 text-act underline underline-offset-4" onClick={() => { setIsNew(!isNew); setError(''); }}>
        {isNew ? 'มีบัญชีแล้ว เข้าสู่ระบบ' : 'ยังไม่มีบัญชี สมัครสมาชิก'}
      </button>
    </div>
  );
}

export function LogoutButton() {
  const router = useRouter();
  return <button type="button" className="btn" onClick={async () => { await call('POST', '/auth/logout'); router.refresh(); }}>ออกจากระบบ</button>;
}
