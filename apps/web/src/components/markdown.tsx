import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';

/** HTML ดิบในเนื้อหาไม่ถูกแสดงผล จึงแทรกสคริปต์ผ่านบทเรียนไม่ได้ */
export function Markdown({ children, tight }: { children: string; tight?: boolean }) {
  return (
    <div className={`prose ${tight ? 'prose-tight' : ''}`}>
      <ReactMarkdown
        remarkPlugins={[remarkGfm]}
        components={{
          table: ({ node: _node, ...p }) => <div className="table-wrap" tabIndex={0}><table {...p} /></div>,
          pre: ({ node: _node, ...p }) => <pre tabIndex={0} {...p} />,
        }}
      >
        {children}
      </ReactMarkdown>
    </div>
  );
}
