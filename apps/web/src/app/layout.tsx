import '@fontsource/bai-jamjuree/500.css';
import '@fontsource/bai-jamjuree/600.css';
import '@fontsource/ibm-plex-sans-thai-looped/400.css';
import '@fontsource/ibm-plex-sans-thai-looped/500.css';
import '@fontsource/ibm-plex-sans-thai-looped/700.css';
import '@fontsource/ibm-plex-mono/400.css';
import './globals.css';
import type { Metadata, Viewport } from 'next';
import Link from 'next/link';
import { connection } from 'next/server';
import { Header } from '@/components/header';
import { SITE_NAME, SITE_URL } from '@/lib/site';

const description = 'เรียนความปลอดภัยไซเบอร์เป็นภาษาไทยตั้งแต่เครือข่ายพื้นฐาน พร้อมโจทย์ภาษาอังกฤษที่มีคำแปลและเฉลย และข้อสอบจำลอง ISC2 CC';

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: { default: `${SITE_NAME} | เรียนไซเบอร์จากศูนย์จนสอบ ISC2 CC`, template: `%s | ${SITE_NAME}` },
  description,
  openGraph: { type: 'website', locale: 'th_TH', siteName: SITE_NAME },
  twitter: { card: 'summary_large_image' },
};

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  themeColor: [
    { media: '(prefers-color-scheme: light)', color: '#ffffff' },
    { media: '(prefers-color-scheme: dark)', color: '#1f2c3c' },
  ],
};

const themeScript = `(function(){var t;try{t=localStorage.getItem('theme')}catch(e){}
document.documentElement.dataset.theme=t==='dark'||t==='light'?t:matchMedia('(prefers-color-scheme: dark)').matches?'dark':'light'})()`;

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  // เนื้อหามาจากฐานข้อมูลทุกหน้า จึงวาดตอนมีคนเปิดเสมอ ไม่ต้องมี API ตอน build
  await connection();
  return (
    <html lang="th" suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeScript }} />
      </head>
      <body className="flex min-h-dvh flex-col">
        <a href="#main" className="btn btn-main fixed top-2 left-2 z-30 -translate-y-20 focus:translate-y-0">ข้ามไปเนื้อหา</a>
        <Header />
        <main id="main" className="mx-auto w-full max-w-6xl flex-1 px-4 py-8 sm:px-6 sm:py-12">{children}</main>
        <footer className="border-t border-line text-soft">
          <p className="mx-auto max-w-6xl px-4 py-6 sm:px-6">
            {SITE_NAME}จัดทำขึ้นเพื่อการเรียนรู้ ไม่มีความเกี่ยวข้องกับ ISC2 และไม่ได้ใช้ข้อสอบจากห้องสอบจริง{' '}
            <Link className="underline underline-offset-4 hover:text-ink" href="/credits">ที่มาของโจทย์และสิทธิ์ใช้งาน</Link>
          </p>
        </footer>
      </body>
    </html>
  );
}
