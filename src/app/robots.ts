import type { MetadataRoute } from 'next';
import { SITE } from '@/components/marketing/site';
import { AI_CRAWLERS, PRIVATE_PATHS, isIndexable } from '@/lib/seo';

/**
 * Production: public pages are open to search engines and AI assistants; the
 * signed-in app and the API are not. Every other deployment (previews,
 * staging) is closed to all crawlers.
 */
export default function robots(): MetadataRoute.Robots {
    if (!isIndexable()) {
        return { rules: [{ userAgent: '*', disallow: '/' }] };
    }
    return {
        rules: [
            { userAgent: '*', allow: '/', disallow: PRIVATE_PATHS },
            { userAgent: [...AI_CRAWLERS], allow: '/', disallow: PRIVATE_PATHS },
        ],
        sitemap: `${SITE.url}/sitemap.xml`,
        host: SITE.url,
    };
}
