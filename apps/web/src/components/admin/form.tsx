'use client';
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { ApiError, call, errorText } from '@/lib/client';

export function useSave(back: string) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<{ text: string; details: string[] } | null>(null);
  const run = async (method: 'PUT' | 'DELETE', path: string, body?: unknown) => {
    setBusy(true);
    setError(null);
    try {
      await call(method, path, body);
      router.push(back);
      router.refresh();
    } catch (err) {
      setError({ text: errorText(err), details: err instanceof ApiError ? err.details : [] });
      setBusy(false);
    }
  };
  return { busy, error, run };
}

export function ErrorBox({ error }: { error: { text: string; details: string[] } | null }) {
  if (!error) return null;
  return (
    <div role="alert" className="rounded-md bg-bad-bg px-4 py-3 text-bad">
      <p>{error.text}</p>
      {error.details.length > 0 && <ul className="mt-1 max-h-72 list-disc overflow-y-auto pl-5">{error.details.map((d) => <li key={d}>{d}</li>)}</ul>}
    </div>
  );
}

export function Field({ label, hint, children }: { label: string; hint?: string; children: React.ReactNode }) {
  return <label className="block"><span className="font-medium">{label}</span>{hint && <span className="block text-soft">{hint}</span>}<span className="mt-1 block">{children}</span></label>;
}

export function SlugField({ value, onChange, isNew, label }: { value: string; onChange: (v: string) => void; isNew: boolean; label: string }) {
  return (
    <Field label={label} hint={isNew ? 'ใช้ a-z 0-9 และ - เท่านั้น ตั้งแล้วเปลี่ยนไม่ได้' : undefined}>
      <input className="field font-mono" value={value} onChange={(e) => onChange(e.target.value)} disabled={!isNew} required pattern="[a-z0-9]+(-[a-z0-9]+)*" />
    </Field>
  );
}

export function Published({ value, onChange }: { value: boolean; onChange: (v: boolean) => void }) {
  return <label className="flex min-h-11 items-center gap-3"><input type="checkbox" className="size-5 accent-act" checked={value} onChange={(e) => onChange(e.target.checked)} />แสดงบนเว็บ</label>;
}

/** เลือกหลายรายการแบบมีลำดับ */
export function OrderedPicker({ label, value, onChange, options }: { label: string; value: string[]; onChange: (v: string[]) => void; options: { slug: string; title_th: string }[] }) {
  const title = (s: string) => options.find((o) => o.slug === s)?.title_th ?? s;
  const move = (i: number, by: number) => {
    const next = [...value];
    [next[i], next[i + by]] = [next[i + by]!, next[i]!];
    onChange(next);
  };
  return (
    <fieldset>
      <legend className="font-medium">{label}</legend>
      <ol className="mt-1 list-decimal pl-7">
        {value.map((s, i) => (
          <li key={s}>
            <span className="flex flex-wrap items-center gap-x-4">
              <span className="mr-auto">{title(s)}</span>
              <button type="button" className="min-h-11 underline disabled:opacity-40" disabled={i === 0} onClick={() => move(i, -1)}>ขึ้น</button>
              <button type="button" className="min-h-11 underline disabled:opacity-40" disabled={i === value.length - 1} onClick={() => move(i, 1)}>ลง</button>
              <button type="button" className="min-h-11 text-bad underline" onClick={() => onChange(value.filter((x) => x !== s))}>เอาออก</button>
            </span>
          </li>
        ))}
      </ol>
      <select className="field mt-2" aria-label={`เพิ่ม${label}`} value="" onChange={(e) => onChange([...value, e.target.value])}>
        <option value="" disabled>เลือกเพื่อเพิ่ม</option>
        {options.filter((o) => !value.includes(o.slug)).map((o) => <option key={o.slug} value={o.slug}>{o.title_th}</option>)}
      </select>
    </fieldset>
  );
}
