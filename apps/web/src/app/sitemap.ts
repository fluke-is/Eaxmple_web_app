import type { MetadataRoute } from 'next';
import { api } from '@/lib/server';
import { SITE_URL } from '@/lib/site';

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const pages = await api<{ path: string; updated_at: string }[]>('/sitemap');
  return [
    ...['/', '/topics', '/practice', '/exams'].map((p) => ({ url: SITE_URL + p })),
    ...pages.map((p) => ({ url: SITE_URL + p.path, lastModified: p.updated_at })),
  ];
}
