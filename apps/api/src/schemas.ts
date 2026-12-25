import { z } from 'zod';

const slug = z.string().max(100).regex(/^[a-z0-9]+(-[a-z0-9]+)*$/, 'ใช้ได้เฉพาะ a-z 0-9 และ -');
const text = (max: number) => z.string().trim().min(1, 'ต้องไม่เว้นว่าง').max(max);
const url = z.string().url().refine((u) => /^https?:/i.test(u), 'ต้องเป็นลิงก์ http หรือ https');
const unique = (xs: string[]) => new Set(xs).size === xs.length;
const slugs = z.array(slug).refine(unique, 'มีรายการซ้ำ');
const published = z.boolean().optional();

export const topicSchema = z.object({
  slug,
  parent: slug.nullable().default(null),
  order: z.number().int().default(0),
  title_th: text(200),
  title_en: text(200),
  summary_th: text(300),
  lessons: slugs.default([]),
  published,
});

export const lessonSchema = z.object({
  slug,
  title_th: text(200),
  title_en: text(200),
  summary_th: text(300),
  minutes: z.number().int().positive().max(600),
  level: z.enum(['beginner', 'intermediate', 'advanced']),
  quiz: slugs.default([]),
  sources: z.array(z.object({ name: text(300), url: url.nullish() })).default([]),
  body: text(200_000),
  published,
});

export const questionSchema = z
  .object({
    id: slug,
    topics: slugs.min(1),
    type: z.enum(['single', 'multiple']),
    difficulty: z.union([z.literal(1), z.literal(2), z.literal(3)]),
    stem_en: text(5000),
    stem_th: text(5000),
    choices: z
      .array(z.object({ key: z.string().regex(/^[A-F]$/), en: text(2000), th: text(2000), why_th: z.string().max(5000).nullish() }))
      .min(2)
      .max(6),
    answer: z.array(z.string()).min(1).refine(unique, 'มีรายการซ้ำ'),
    explanation_th: text(10_000),
    explanation_en: z.string().max(10_000).nullish(),
    lesson: slug.nullish(),
    source: z.object({ name: text(300), url: url.nullish(), license: text(200) }),
    published,
  })
  .superRefine((q, ctx) => {
    const keys = q.choices.map((c) => c.key);
    if (!unique(keys)) ctx.addIssue({ code: 'custom', path: ['choices'], message: 'key ซ้ำกัน' });
    if (!q.answer.every((a) => keys.includes(a))) ctx.addIssue({ code: 'custom', path: ['answer'], message: 'ไม่ตรงกับตัวเลือก' });
    if (q.type === 'single' && q.answer.length !== 1) ctx.addIssue({ code: 'custom', path: ['answer'], message: 'แบบ single ต้องมีคำตอบเดียว' });
  });

export const examSchema = z
  .object({
    slug,
    topic: slug,
    title_th: text(200),
    title_en: text(200),
    summary_th: text(300),
    min_questions: z.number().int().positive().max(500),
    max_questions: z.number().int().positive().max(500),
    minutes: z.number().int().positive().max(1000),
    pass_score: z.number().int().positive(),
    max_score: z.number().int().positive(),
    adaptive: z.boolean(),
    allow_back: z.boolean(),
    domains: z.array(z.object({ topic: slug, weight: z.number().positive() })).min(1),
    notes_th: z.string().max(20_000).default(''),
    source: z.object({ name: text(300), url: url.nullish(), checked: z.string().max(30).nullish() }),
    published,
  })
  .superRefine((e, ctx) => {
    const issue = (path: string, message: string) => ctx.addIssue({ code: 'custom', path: [path], message });
    if (e.max_questions < e.min_questions) issue('max_questions', 'ต้องไม่น้อยกว่า min_questions');
    if (e.max_score < e.pass_score) issue('max_score', 'ต้องไม่น้อยกว่า pass_score');
    if (e.adaptive && e.allow_back) issue('allow_back', 'ข้อสอบแบบ adaptive ย้อนกลับไม่ได้');
    if (!unique(e.domains.map((d) => d.topic))) issue('domains', 'มีโดเมนซ้ำ');
    // ค่าทางการปัดเศษมาแล้ว รวมกันอาจได้ 99.9
    if (Math.abs(e.domains.reduce((s, d) => s + d.weight, 0) - 100) > 0.5) issue('domains', 'weight รวมกันต้องได้ 100');
  });

export type Topic = z.infer<typeof topicSchema>;
export type Lesson = z.infer<typeof lessonSchema>;
export type Question = z.infer<typeof questionSchema>;
export type Exam = z.infer<typeof examSchema>;
