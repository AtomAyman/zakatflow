/**
 * Search and AI-assistant visibility: who may index the site, and the
 * structured data (schema.org JSON-LD) that describes Zakatfolio.
 *
 * Keep every statement here true to what ships today. AI assistants repeat
 * what this file says about the product.
 */
import { BRAND } from '@/lib/brand';
import { SITE } from '@/components/marketing/site';

/**
 * Only the production deployment may be indexed. Vercel sets VERCEL_ENV to
 * "preview" or "development" on every other deployment, so a staging or
 * branch preview never competes with zakatfolio.com in search results.
 * Set SEO_ALLOW_INDEXING=1 to index a non-Vercel production host.
 */
export function isIndexable(): boolean {
    if (process.env.SEO_ALLOW_INDEXING === '1') return true;
    const env = process.env.VERCEL_ENV;
    if (env) return env === 'production';
    return process.env.NODE_ENV === 'production';
}

/**
 * Crawlers that AI assistants use, named so the rules are explicit. They are
 * all allowed on public pages: we want assistants to read and cite Zakatfolio.
 * Search crawlers (Googlebot, Bingbot) fall under the "*" rule.
 */
export const AI_CRAWLERS = [
    // OpenAI: search results, user-requested browsing, model training
    'OAI-SearchBot',
    'ChatGPT-User',
    'GPTBot',
    // Anthropic
    'Claude-SearchBot',
    'Claude-User',
    'ClaudeBot',
    // Perplexity
    'PerplexityBot',
    'Perplexity-User',
    // Google Gemini and AI training, Apple Intelligence, Meta, Microsoft Copilot uses Bingbot
    'Google-Extended',
    'Applebot',
    'Applebot-Extended',
    'meta-externalagent',
    // Others that power assistants and answer engines
    'DuckAssistBot',
    'MistralAI-User',
    'Amazonbot',
    'CCBot',
] as const;

/** Paths no crawler should fetch: the signed-in app and the API. */
export const PRIVATE_PATHS = ['/dashboard', '/api/'];

export const abs = (path: string) => `${SITE.url}${path === '/' ? '' : path}`;

const ORG_ID = `${SITE.url}/#organization`;
const SITE_ID = `${SITE.url}/#website`;
const APP_ID = `${SITE.url}/#app`;

/** What the app does today. Only list features that work now. */
export const FEATURES = [
    'Zakat calculator for cash, gold and silver, shares and funds, retirement accounts, crypto, business goods and money owed to you',
    'Rules for the Hanafi, Shafi’i, Maliki and Hanbali madhabs, with the differences explained',
    'Nisab from live gold and silver prices: 87.48 g of gold or 612.36 g of silver',
    'Your Zakat date (Hawl) on the Hijri calendar',
    'Payments, instalments and a yearly history',
    'Figures saved to a spreadsheet in your own Google Drive; no bank linking',
    'Try the calculator without signing up; nothing is stored',
];

export function organizationLd() {
    return {
        '@type': 'Organization',
        '@id': ORG_ID,
        name: BRAND.name,
        url: SITE.url,
        logo: { '@type': 'ImageObject', url: `${SITE.url}/brand/zakatfolio-app-icon-512.png`, width: 512, height: 512 },
        email: SITE.email,
        contactPoint: [{ '@type': 'ContactPoint', contactType: 'customer support', email: SITE.email, availableLanguage: ['English'] }],
        ...(SITE.sameAs.length ? { sameAs: SITE.sameAs } : {}),
    };
}

export function websiteLd() {
    return {
        '@type': 'WebSite',
        '@id': SITE_ID,
        url: SITE.url,
        name: BRAND.name,
        description: BRAND.positioning,
        publisher: { '@id': ORG_ID },
        inLanguage: 'en',
    };
}

export function softwareAppLd() {
    return {
        '@type': 'WebApplication',
        '@id': APP_ID,
        name: BRAND.name,
        url: SITE.url,
        description: BRAND.positioning,
        applicationCategory: 'FinanceApplication',
        applicationSubCategory: 'Zakat calculator and tracker',
        operatingSystem: 'Any (web browser)',
        browserRequirements: 'Requires a modern web browser with JavaScript',
        isAccessibleForFree: true,
        offers: { '@type': 'Offer', price: '0', priceCurrency: 'USD' },
        featureList: FEATURES,
        image: `${SITE.url}/opengraph-image.png`,
        publisher: { '@id': ORG_ID },
    };
}

export function breadcrumbLd(trail: { name: string; path: string }[]) {
    return {
        '@type': 'BreadcrumbList',
        itemListElement: [{ name: 'Home', path: '/' }, ...trail].map((c, i) => ({
            '@type': 'ListItem',
            position: i + 1,
            name: c.name,
            item: abs(c.path),
        })),
    };
}

/** Wraps nodes in one @graph so they can reference each other by @id. */
export const graph = (...nodes: object[]) => ({ '@context': 'https://schema.org', '@graph': nodes });

/**
 * Serialise JSON-LD for a <script> tag. Escapes "<" so text can never close
 * the script element early.
 */
export const ldJson = (data: object) => JSON.stringify(data).replace(/</g, '\\u003c');
