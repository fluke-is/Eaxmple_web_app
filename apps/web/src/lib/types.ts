export type TopicNode = {
  slug: string; title_th: string; title_en: string; summary_th: string; wire: number;
  lesson_count: number; done_count: number; question_count: number; children: TopicNode[];
};
export type LessonItem = { slug: string; title_th: string; title_en: string; summary_th: string; minutes: number; level: Level; done: boolean };
export type TopicPage = TopicNode & {
  breadcrumb: { slug: string; title_th: string }[];
  lessons: LessonItem[];
  exams: { slug: string; title_th: string; summary_th: string }[];
};
export type Level = 'beginner' | 'intermediate' | 'advanced';
export type LessonPage = {
  slug: string; title_th: string; title_en: string; summary_th: string; body_md: string; minutes: number; level: Level;
  sources: { name: string; url?: string | null }[]; updated_at: string; done: boolean; quiz_count: number;
  topic: { slug: string; title_th: string } | null;
  topics: { slug: string; title_th: string }[];
  siblings: { slug: string; title_th: string; done: boolean }[];
};
export type Exam = {
  slug: string; title_th: string; title_en: string; summary_th: string; topic: string;
  min_questions: number; max_questions: number; minutes: number; pass_score: number; max_score: number;
  adaptive: boolean; allow_back: boolean; notes_th: string; playable: number;
  source: { name: string; url?: string | null; checked?: string | null };
  domains: { slug: string; title_th: string; title_en: string; weight: number; questions: number }[];
};
export type Learner = { email: string; name: string; role: 'learner' | 'admin' };
export type AttemptItem = {
  seq: number; flagged: boolean; response: string[] | null;
  question: { type: 'single' | 'multiple'; pick: number; stem_en: string; stem_th: string | null; choices: { key: string; en: string; th: string | null }[] };
  reveal: null | {
    correct: boolean; answer: string[]; explanation_th: string; explanation_en: string | null; why: Record<string, string | null>;
    code: string; difficulty: 1 | 2 | 3; domain: string | null; source: { name: string; url?: string | null; license: string };
    lesson: { slug: string; title_th: string } | null;
  };
};
export type Attempt = {
  id: string; mode: 'practice' | 'simulation'; title_th: string; exam: string | null; topic: string | null;
  adaptive: boolean; allow_back: boolean; thai_help: boolean; min_questions: number; max_questions: number;
  started_at: string; finished_at: string | null; seconds_left: number | null; answered: number; items: AttemptItem[];
  result: null | {
    correct: number; total: number; score: number | null; passed: boolean | null; pass_score: number | null; max_score: number | null;
    domains: { slug: string; title_th: string; correct: number; total: number }[];
  };
};
export type AttemptSummary = {
  id: string; mode: Attempt['mode']; title_th: string; started_at: string; finished: boolean; score: number | null; passed: boolean | null;
  max_score: number | null; max_questions: number; answered: number; correct: number; total: number;
};

export const LEVEL_TH: Record<Level, string> = { beginner: 'เริ่มต้น', intermediate: 'ปานกลาง', advanced: 'สูง' };
export const DIFFICULTY_TH = { 1: 'ง่าย', 2: 'ปานกลาง', 3: 'ยาก' } as const;
