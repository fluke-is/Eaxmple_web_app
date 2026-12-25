import type { Metadata } from 'next';
import { Markdown } from '@/components/markdown';
import { api } from '@/lib/server';

export const metadata: Metadata = { title: 'ที่มาของโจทย์และสิทธิ์ใช้งาน', description: 'แหล่งที่มาและสัญญาอนุญาตของโจทย์ทุกข้อในเว็บ', alternates: { canonical: '/credits' } };

type Credits = { body_md: string; sources: { name: string; license: string; url: string | null; questions: number }[] };

export default async function CreditsPage() {
  const c = await api<Credits>('/credits');
  return (
    <>
      <h1 className="text-4xl">ที่มาของโจทย์และสิทธิ์ใช้งาน</h1>
      <ul className="mt-6 max-w-3xl border-t border-line">
        {c.sources.map((s) => (
          <li key={s.name + s.license} className="border-b border-line py-3">
            {s.url ? <a className="link" href={s.url} rel="noopener">{s.name}</a> : s.name}
            <span className="block text-soft">{s.questions} ข้อ สิทธิ์ใช้งาน: {s.license}</span>
          </li>
        ))}
      </ul>
      {/* ไฟล์เครดิตมีหัวเรื่องระดับ # ของตัวเอง ซึ่งซ้ำกับหัวเรื่องหน้านี้ */}
      <div className="mt-10"><Markdown>{c.body_md.replace(/^\s*# .*\n/, '')}</Markdown></div>
    </>
  );
}
