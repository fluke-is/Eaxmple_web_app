import Link from 'next/link';
import { api } from '@/lib/server';

export default async function AdminLessons() {
  const lessons = await api<{ slug: string; title_th: string; published: boolean }[]>('/admin/lessons');
  return (
    <>
      <div className="mb-4 flex flex-wrap items-center justify-between gap-4"><h1 className="text-3xl">บทเรียน</h1><Link className="btn btn-main" href="/admin/lessons/new">เพิ่มบทเรียน</Link></div>
      <ul className="border-t border-line">
        {lessons.map((l) => <li key={l.slug} className="border-b border-line py-2"><Link className="link inline-block py-1" href={`/admin/lessons/${l.slug}`}>{l.title_th}</Link>{!l.published && <span className="text-soft"> (ซ่อนอยู่)</span>}</li>)}
      </ul>
      {!lessons.length && <p className="mt-4">ยังไม่มีบทเรียน</p>}
    </>
  );
}
