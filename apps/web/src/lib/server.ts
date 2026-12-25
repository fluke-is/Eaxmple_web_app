import 'server-only';
import { cookies } from 'next/headers';
import { notFound } from 'next/navigation';
import { cache } from 'react';
import type { Learner } from './types';

/** เรียก Express จากฝั่งเซิร์ฟเวอร์พร้อมคุกกี้ของผู้ใช้ */
export const api = cache(async <T>(path: string): Promise<T> => {
  const sid = (await cookies()).get('sid');
  const res = await fetch(`${process.env.API_URL ?? 'http://localhost:4000'}/api${path}`, {
    cache: 'no-store',
    headers: sid ? { cookie: `sid=${sid.value}` } : {},
  });
  if (res.status === 404) notFound();
  if (!res.ok) throw new Error(`API ${path} ตอบ ${res.status}`);
  return res.json();
}) as <T>(path: string) => Promise<T>;

export const getLearner = async () => (await api<{ learner: Learner | null }>('/me')).learner;
