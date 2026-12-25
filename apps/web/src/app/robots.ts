import type { MetadataRoute } from 'next';
import { SITE_URL } from '@/lib/site';

// อ่าน SITE_URL ตอนรัน ไม่ใช่ตอน build
export const dynamic = 'force-dynamic';

export default function robots(): MetadataRoute.Robots {
  return { rules: { userAgent: '*', disallow: ['/api/', '/admin'] }, sitemap: `${SITE_URL}/sitemap.xml` };
}
