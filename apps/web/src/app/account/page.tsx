import type { Metadata } from 'next';
import { AccountForm, LogoutButton } from '@/components/account-form';
import { getLearner } from '@/lib/server';

export const metadata: Metadata = { title: 'บัญชีของฉัน', robots: { index: false } };

export default async function Account() {
  const learner = await getLearner();
  return learner ? (
    <>
      <h1 className="text-4xl">{learner.name}</h1>
      <p className="mt-2 mb-6 text-soft">{learner.email}{learner.role === 'admin' && ' (ผู้ดูแล)'}</p>
      <LogoutButton />
    </>
  ) : (
    <AccountForm />
  );
}
