import Link from 'next/link';
import { DIFFICULTY_TH, type AttemptItem } from '@/lib/types';
import { Markdown } from './markdown';

const LABELS = 'ABCDEF';

export function Question({ item, thai, selected, onSelect, headingRef }: {
  item: AttemptItem; thai: boolean; selected: string[]; onSelect?: (key: string) => void; headingRef?: React.Ref<HTMLHeadingElement>;
}) {
  const { question: q, reveal } = item;
  const many = q.type === 'multiple';
  return (
    <div>
      <h2 ref={headingRef} tabIndex={-1} lang="en" className="font-sans text-xl leading-relaxed font-medium whitespace-pre-line outline-none">{q.stem_en}</h2>
      {thai && q.stem_th && <p className="mt-3 whitespace-pre-line text-soft">{q.stem_th}</p>}
      {many && <p className="mt-3 font-medium">เลือก {q.pick} ข้อ</p>}
      <ul className="mt-5 grid gap-2.5">
        {q.choices.map((c, i) => {
          const picked = selected.includes(c.key);
          const right = reveal?.answer.includes(c.key);
          const tone = !reveal
            ? 'border-line bg-panel has-checked:border-act has-checked:shadow-[inset_0_0_0_1px_var(--act)] has-focus-visible:outline-3 has-focus-visible:outline-act'
            : right ? 'border-good bg-good-bg' : picked ? 'border-bad bg-bad-bg' : 'border-line bg-panel';
          const why = reveal?.why[c.key];
          const text = (
            <span className="min-w-0 flex-1">
              <span lang="en" className="block">{c.en}</span>
              {thai && c.th && c.th !== c.en && <span className="block text-soft">{c.th}</span>}
              {reveal && (right || picked) && (
                <strong className={`mt-1 block ${right ? 'text-good' : 'text-bad'}`}>{right ? (picked ? 'คำตอบที่ถูก และคุณเลือกข้อนี้' : 'คำตอบที่ถูก') : 'คุณเลือกข้อนี้'}</strong>
              )}
              {why && <span className="mt-1 block">{why}</span>}
            </span>
          );
          const badge = <span aria-hidden className={`grid size-8 shrink-0 place-items-center font-display font-semibold ${many ? 'rounded-sm' : 'rounded-full'} ${picked ? 'bg-act text-act-ink' : 'bg-sunken'}`}>{LABELS[i]}</span>;
          return (
            <li key={c.key}>
              {reveal ? (
                <div className={`flex items-start gap-3 rounded-md border p-3.5 ${tone}`}>{badge}{text}</div>
              ) : (
                <label className={`flex items-start gap-3 rounded-md border p-3.5 hover:border-soft ${tone}`}>
                  <input type={many ? 'checkbox' : 'radio'} name={`q${item.seq}`} className="sr-only" checked={picked} onChange={() => onSelect?.(c.key)} />
                  {badge}{text}
                </label>
              )}
            </li>
          );
        })}
      </ul>
      {reveal && (
        <section className="mt-6 rounded-md bg-panel p-5" aria-label="คำอธิบาย">
          <h3 className={`text-lg ${reveal.correct ? 'text-good' : 'text-bad'}`}>{reveal.correct ? 'ตอบถูก' : item.response ? 'ยังไม่ถูก' : 'ไม่ได้ตอบ'}</h3>
          <div className="mt-2"><Markdown tight>{reveal.explanation_th}</Markdown></div>
          {reveal.explanation_en && <details className="mt-3"><summary className="py-1 text-act">คำอธิบายภาษาอังกฤษ</summary><div lang="en" className="mt-2"><Markdown tight>{reveal.explanation_en}</Markdown></div></details>}
          {reveal.lesson && <p className="mt-3"><Link className="link" href={`/lessons/${reveal.lesson.slug}`} target="_blank">ทบทวนบทเรียน {reveal.lesson.title_th}</Link></p>}
          <p className="mt-3 text-sm text-soft">
            ระดับ{DIFFICULTY_TH[reveal.difficulty]} ที่มา: {reveal.source.url ? <a className="underline" href={reveal.source.url} rel="noopener" target="_blank">{reveal.source.name}</a> : reveal.source.name} ({reveal.source.license})
          </p>
        </section>
      )}
    </div>
  );
}
