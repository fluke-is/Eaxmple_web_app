import { LessonForm, type LessonDraft } from '@/components/admin/lesson-form';
import { api } from '@/lib/server';

export default async function EditLesson({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const isNew = slug === 'new';
  const lesson: LessonDraft = isNew
    ? { slug: '', title_th: '', title_en: '', summary_th: '', minutes: 10, level: 'beginner', body: '', quiz: [], sources: [], published: true }
    : await api<LessonDraft>(`/admin/lessons/${encodeURIComponent(slug)}`);
  return <LessonForm initial={lesson} isNew={isNew} />;
}
