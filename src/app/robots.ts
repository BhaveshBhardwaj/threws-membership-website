import type { MetadataRoute } from 'next';
import { getAppBaseUrl } from '@/lib/app-url';

export default function robots(): MetadataRoute.Robots {
  const baseUrl = getAppBaseUrl();
  return {
    rules: [
      {
        userAgent: '*',
        allow: '/',
        disallow: ['/admin', '/portal', '/api'],
      },
    ],
    sitemap: `${baseUrl}/sitemap.xml`,
  };
}
