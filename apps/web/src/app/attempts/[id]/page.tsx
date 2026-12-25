import type { Metadata } from 'next';
import { Player } from '@/components/player';
import { api } from '@/lib/server';
import type { Attempt } from '@/lib/types';

export const metadata: Metadata = { title: 'ทำข้อสอบ', robots: { index: false } };

export default async function AttemptPage({ params }: { params: Promise<{ id: string }> }) {
  const attempt = await api<Attempt>(`/attempts/${encodeURIComponent((await params).id)}`);
  return <Player key={attempt.id} initial={attempt} />;
}
