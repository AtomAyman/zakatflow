import type { MetadataRoute } from 'next';
import { SITE } from '@/components/marketing/site';

/** Public pages are open to search engines; the signed-in app and the API are not. */
export default function robots(): MetadataRoute.Robots {
    return {
        rules: [{ userAgent: '*', allow: '/', disallow: ['/dashboard', '/api/'] }],
        sitemap: `${SITE.url}/sitemap.xml`,
        host: SITE.url,
    };
}
