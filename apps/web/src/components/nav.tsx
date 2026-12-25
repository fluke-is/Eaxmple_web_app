'use client';
import Link from 'next/link';
import { usePathname } from 'next/navigation';

const LINKS = [
  { href: '/topics', label: 'หัวข้อเรียน', also: '/lessons' },
  { href: '/practice', label: 'ฝึกทำโจทย์' },
  { href: '/exams', label: 'จำลองสอบ' },
  { href: '/history', label: 'ผลของฉัน' },
];

export function NavLinks({ admin }: { admin: boolean }) {
  const path = usePathname();
  return (
    <nav aria-label="เมนูหลัก" className="order-3 -mx-4 w-[calc(100%+2rem)] overflow-x-auto px-2 md:order-2 md:mx-0 md:w-auto md:px-0">
      <ul className="flex">
        {[...LINKS, ...(admin ? [{ href: '/admin', label: 'จัดการเนื้อหา', also: undefined }] : [])].map((l) => {
          const on = path.startsWith(l.href) || (l.also && path.startsWith(l.also));
          return (
            <li key={l.href}>
              <Link
                href={l.href}
                aria-current={on ? 'page' : undefined}
                className={`flex min-h-11 items-center border-b-3 px-2.5 whitespace-nowrap md:min-h-14 md:px-3 ${on ? 'border-act font-bold text-ink' : 'border-transparent text-soft hover:text-ink'}`}
              >
                {l.label}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}

export function AccountLink({ name }: { name: string | null }) {
  return (
    <Link href="/account" className="flex min-h-11 max-w-36 items-center px-2 text-soft hover:text-ink">
      <span className="truncate">{name ?? 'เข้าสู่ระบบ'}</span>
    </Link>
  );
}
