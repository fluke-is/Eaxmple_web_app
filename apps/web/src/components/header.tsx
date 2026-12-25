import Link from 'next/link';
import { getLearner } from '@/lib/server';
import { SITE_NAME } from '@/lib/site';
import { AccountLink, NavLinks } from './nav';
import { ThemeToggle } from './theme-toggle';

export async function Header() {
  const learner = await getLearner();
  return (
    <header className="sticky top-0 z-20 border-b border-line bg-panel">
      <div className="mx-auto flex max-w-6xl flex-wrap items-center gap-x-2 px-4 sm:px-6">
        <Link href="/" className="mr-auto flex min-h-14 items-center gap-3 font-display text-xl font-semibold">
          <span className="grid gap-[3px]" aria-hidden>
            {[0, 1, 2, 3].map((i) => <span key={i} data-on className={`wire wire-${i} h-1 w-6`} style={{ marginLeft: i * 2 }} />)}
          </span>
          {SITE_NAME}
        </Link>
        <div className="order-2 flex items-center md:order-3">
          <ThemeToggle />
          <AccountLink name={learner?.name ?? null} />
        </div>
        <NavLinks admin={learner?.role === 'admin'} />
      </div>
    </header>
  );
}
