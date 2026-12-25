import type { Metadata } from 'next';
import Link from 'next/link';
import { redirect } from 'next/navigation';
import { getLearner } from '@/lib/server';

export const metadata: Metadata = { title: 'จัดการเนื้อหา', robots: { index: false } };

/** กันการแสดงผลเท่านั้น สิทธิ์จริงตรวจที่ API ทุกคำขอ */
export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  if ((await getLearner())?.role !== 'admin') redirect('/account');
  return (
    <>
      <nav aria-label="จัดการเนื้อหา" className="mb-8 flex flex-wrap gap-2">
        {[['/admin', 'หัวข้อ'], ['/admin/lessons', 'บทเรียน'], ['/admin/questions', 'โจทย์'], ['/admin/import', 'นำเข้าไฟล์']].map(([href, label]) => <Link key={href} className="btn" href={href!}>{label}</Link>)}
      </nav>
      {children}
    </>
  );
}
