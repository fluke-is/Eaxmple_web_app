export const SITE_NAME = process.env.SITE_NAME ?? 'ฝึกสอน';
export const SITE_URL = (process.env.SITE_URL ?? 'http://localhost:3000').replace(/\/$/, '');

/** openGraph ของหน้าย่อยแทนที่ของ layout ทั้งก้อน จึงต้องใส่ชื่อเว็บและรูปซ้ำทุกหน้า */
export const openGraph = (title: string, description: string, url: string) => ({
  title, description, url, siteName: SITE_NAME, locale: 'th_TH',
  images: [{ url: '/opengraph-image.png', width: 1200, height: 630, alt: 'เรียนไซเบอร์ตั้งแต่สายเส้นแรก' }],
});
