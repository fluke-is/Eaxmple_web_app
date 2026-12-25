import Link from 'next/link';
import type { TopicDraft } from '@/components/admin/topic-form';
import { api } from '@/lib/server';

export default async function AdminTopics() {
  const topics = await api<TopicDraft[]>('/admin/topics');
  const tree = (parent: string | null): React.ReactNode => {
    const list = topics.filter((t) => t.parent === parent);
    return list.length > 0 && (
      <ul className={parent ? 'ml-5 border-l border-line pl-4 sm:ml-8' : ''}>
        {list.map((t) => (
          <li key={t.slug} className="py-1">
            <div className="flex flex-wrap items-center gap-x-4">
              <Link className="link py-2" href={`/admin/topics/${t.slug}`}>{t.title_th}</Link>
              <span className="text-soft">{t.lessons.length} บทเรียน{!t.published && ' (ซ่อนอยู่)'}</span>
              <Link className="py-2 text-soft underline" href={`/admin/topics/new?parent=${t.slug}`}>เพิ่มหัวข้อย่อย<span className="sr-only">ใน {t.title_th}</span></Link>
            </div>
            {tree(t.slug)}
          </li>
        ))}
      </ul>
    );
  };
  return (
    <>
      <div className="mb-4 flex flex-wrap items-center justify-between gap-4"><h1 className="text-3xl">หัวข้อ</h1><Link className="btn btn-main" href="/admin/topics/new">เพิ่มหัวข้อ</Link></div>
      {tree(null) || <p>ยังไม่มีหัวข้อ เพิ่มหัวข้อแรกหรือนำเข้าจากไฟล์</p>}
    </>
  );
}
