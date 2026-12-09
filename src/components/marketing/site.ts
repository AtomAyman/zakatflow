/**
 * Facts about the website that more than one page uses. Change them here,
 * not in the pages.
 *
 * Before launch: the contact mailbox must exist, and the legal entity and
 * governing law must be filled in (pages show "to be confirmed" until then).
 */
export const SITE = {
    /**
     * The public address. Canonical links, the sitemap and structured data
     * always point here, even on preview deployments (which are not indexed).
     */
    url: (process.env.NEXT_PUBLIC_SITE_URL || 'https://zakatfolio.com').replace(/\/$/, ''),
    /**
     * Official profiles elsewhere (LinkedIn, X, GitHub, Product Hunt, Wikidata...).
     * Add each one as it is created: search engines and AI assistants use these
     * links to tell that they all belong to the same Zakatfolio.
     */
    sameAs: [] as string[],
    /** One inbox for support, privacy, press and security; the subject line routes it. */
    email: 'hello@zakatfolio.com',
    /** Date shown on the privacy policy, terms and cookie policy. */
    legalUpdated: '8 December 2026',
} as const;

export const LEGAL: {
    /** The company or person that runs Zakatfolio, with its registered address. */
    entity: string | null;
    /** The law that governs the terms, e.g. "the laws of Ontario, Canada". */
    governingLaw: string | null;
} = {
    entity: null,
    governingLaw: null,
};

export const mailto = (subject: string) => `mailto:${SITE.email}?subject=${encodeURIComponent(subject)}`;

/** localStorage key that remembers the cookie notice was dismissed. */
export const COOKIE_NOTICE_KEY = 'zf.cookieNotice';
