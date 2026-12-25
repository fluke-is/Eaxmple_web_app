import Link from 'next/link';
import { SITE_URL } from '@/lib/site';
import { JsonLd } from './json-ld';

export function Breadcrumb({ items }: { items: { href: string; title: string }[] }) {
  return (
    <nav aria-label="ตำแหน่งในเว็บ" className="mb-4 text-soft">
      <ol className="flex flex-wrap gap-x-2">
        {items.map((it, i) => (
          <li key={it.href} className="flex gap-x-2">
            {i > 0 && <span aria-hidden>/</span>}
            <Link href={it.href} className="inline-block py-1 hover:text-ink hover:underline">{it.title}</Link>
          </li>
        ))}
      </ol>
      <JsonLd
        data={{
          '@context': 'https://schema.org', '@type': 'BreadcrumbList',
          itemListElement: items.map((it, i) => ({ '@type': 'ListItem', position: i + 1, name: it.title, item: SITE_URL + it.href })),
        }}
      />
    </nav>
  );
}
