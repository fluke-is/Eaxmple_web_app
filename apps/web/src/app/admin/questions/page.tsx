import Link from 'next/link';
import type { TopicDraft } from '@/components/admin/topic-form';
import { api } from '@/lib/server';
import { DIFFICULTY_TH } from '@/lib/types';

type Search = { search?: string; topic?: string; page?: string };

export default async function AdminQuestions({ searchParams }: { searchParams: Promise<Search> }) {
  const { search = '', topic = '', page = '1' } = await searchParams;
  const query = (p: number) => new URLSearchParams({ search, topic, page: String(p) }).toString();
  const [r, topics] = await Promise.all([
    api<{ total: number; page: number; items: { id: string; stem_en: string; difficulty: 1 | 2 | 3; published: boolean }[] }>(`/admin/questions?${query(Math.max(1, parseInt(page, 10) || 1))}`),
    api<TopicDraft[]>('/admin/topics'),
  ]);
  return (
    <>
      <div className="mb-4 flex flex-wrap items-center justify-between gap-4"><h1 className="text-3xl">โจทย์</h1><Link className="btn btn-main" href="/admin/questions/new">เพิ่มโจทย์</Link></div>
      <form className="mb-5 grid gap-3 sm:grid-cols-[1fr_1fr_auto]">
        <input className="field" name="search" defaultValue={search} placeholder="ค้นจากโจทย์หรือรหัส" aria-label="ค้นหา" />
        <select className="field" name="topic" defaultValue={topic} aria-label="หัวข้อ"><option value="">ทุกหัวข้อ</option>{topics.map((t) => <option key={t.slug} value={t.slug}>{t.title_th}</option>)}</select>
        <button className="btn">ค้นหา</button>
      </form>
      <p className="mb-2 text-soft">{r.total ? `พบ ${r.total} ข้อ` : 'ไม่พบโจทย์ตามที่ค้นหา'}</p>
      <ul className="border-t border-line">
        {r.items.map((q) => (
          <li key={q.id} className="border-b border-line py-3">
            <Link className="link line-clamp-2" lang="en" href={`/admin/questions/${q.id}`}>{q.stem_en}</Link>
            <p className="text-soft"><code>{q.id}</code> ระดับ{DIFFICULTY_TH[q.difficulty]}{!q.published && ' (ซ่อนอยู่)'}</p>
          </li>
        ))}
      </ul>
      <nav aria-label="หน้า" className="mt-5 flex gap-3">
        {r.page > 1 && <Link className="btn" href={`?${query(r.page - 1)}`}>หน้าก่อน</Link>}
        {r.page * 30 < r.total && <Link className="btn" href={`?${query(r.page + 1)}`}>หน้าถัดไป</Link>}
      </nav>
    </>
  );
}
