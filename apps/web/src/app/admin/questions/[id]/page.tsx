import { QuestionForm, type QuestionDraft } from '@/components/admin/question-form';
import type { TopicDraft } from '@/components/admin/topic-form';
import { api } from '@/lib/server';

export default async function EditQuestion({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const isNew = id === 'new';
  const [topics, lessons] = await Promise.all([api<TopicDraft[]>('/admin/topics'), api<{ slug: string; title_th: string }[]>('/admin/lessons')]);
  const question: QuestionDraft = isNew
    ? {
        id: '', topics: [], type: 'single', difficulty: 1, stem_en: '', stem_th: '', answer: [], explanation_th: '', lesson: null, published: true,
        choices: ['A', 'B', 'C', 'D'].map((key) => ({ key, en: '', th: '', why_th: '' })), source: { name: 'เขียนขึ้นใหม่', url: null, license: 'original' },
      }
    : await api<QuestionDraft>(`/admin/questions/${encodeURIComponent(id)}`);
  return <QuestionForm initial={question} isNew={isNew} topics={topics.map((t) => ({ slug: t.slug, title_th: t.title_th }))} lessons={lessons} />;
}
