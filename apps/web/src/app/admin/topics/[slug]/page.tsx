import { notFound } from 'next/navigation';
import { TopicForm, type TopicDraft } from '@/components/admin/topic-form';
import { api } from '@/lib/server';

export default async function EditTopic({ params, searchParams }: { params: Promise<{ slug: string }>; searchParams: Promise<{ parent?: string }> }) {
  const { slug } = await params;
  const [topics, lessons] = await Promise.all([api<TopicDraft[]>('/admin/topics'), api<{ slug: string; title_th: string }[]>('/admin/lessons')]);
  const isNew = slug === 'new';
  const parent = (await searchParams).parent ?? null;
  const topic: TopicDraft | undefined = isNew
    ? { slug: '', parent, order: topics.filter((t) => t.parent === parent).length + 1, title_th: '', title_en: '', summary_th: '', lessons: [], published: true }
    : topics.find((t) => t.slug === slug);
  if (!topic) notFound();
  return <TopicForm initial={topic} isNew={isNew} parents={topics.filter((t) => t.slug !== slug).map((t) => ({ slug: t.slug, title: t.title_th }))} lessons={lessons} />;
}
