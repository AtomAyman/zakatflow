import type { MetadataRoute } from 'next';
import { HELP_TOPICS } from '@/components/marketing/help-articles';
import { SITE } from '@/components/marketing/site';
import { abs } from '@/lib/seo';

type Freq = MetadataRoute.Sitemap[number]['changeFrequency'];

/** Bump a page's date when its content changes meaningfully. */
const SITE_UPDATED = '2026-12-09';

const PAGES: { path: string; priority: number; changeFrequency: Freq; updated?: string }[] = [
    { path: '/', priority: 1, changeFrequency: 'weekly' },
    { path: '/try', priority: 0.9, changeFrequency: 'monthly' },
    { path: '/how-it-works', priority: 0.8, changeFrequency: 'monthly' },
    { path: '/help', priority: 0.7, changeFrequency: 'weekly' },
    { path: '/about', priority: 0.6, changeFrequency: 'monthly' },
    { path: '/security', priority: 0.5, changeFrequency: 'monthly' },
    { path: '/contact', priority: 0.5, changeFrequency: 'yearly' },
    { path: '/newsroom', priority: 0.5, changeFrequency: 'monthly' },
    { path: '/privacy', priority: 0.4, changeFrequency: 'yearly', updated: SITE.legalUpdated },
    { path: '/terms', priority: 0.3, changeFrequency: 'yearly', updated: SITE.legalUpdated },
    { path: '/cookies', priority: 0.3, changeFrequency: 'yearly', updated: SITE.legalUpdated },
];

export default function sitemap(): MetadataRoute.Sitemap {
    const pages = PAGES.map((p) => ({
        url: abs(p.path),
        lastModified: new Date(p.updated ?? SITE_UPDATED),
        changeFrequency: p.changeFrequency,
        priority: p.priority,
    }));
    const articles = HELP_TOPICS.flatMap((t) => t.articles).map((a) => ({
        url: abs(`/help/${a.id}`),
        lastModified: new Date(SITE_UPDATED),
        changeFrequency: 'monthly' as Freq,
        priority: 0.6,
    }));
    return [...pages, ...articles];
}
