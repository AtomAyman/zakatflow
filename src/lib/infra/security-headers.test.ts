import { describe, expect, it } from 'vitest';
import { contentSecurityPolicy, securityHeaders, sentryCspReportUri } from './security-headers';

const get = (h: { key: string; value: string }[], key: string) => h.find((x) => x.key === key)?.value;

describe('securityHeaders', () => {
    it('sends CSP report-only until enforcement is switched on', () => {
        const prod = { VERCEL_ENV: 'production' };
        expect(get(securityHeaders(prod), 'Content-Security-Policy-Report-Only')).toBeTruthy();
        expect(get(securityHeaders(prod), 'Content-Security-Policy')).toBeUndefined();
        expect(get(securityHeaders({ ...prod, CSP_ENFORCE: 'true' }), 'Content-Security-Policy')).toBeTruthy();
    });

    it('keeps production indexable and hides everything else', () => {
        expect(get(securityHeaders({ VERCEL_ENV: 'production' }), 'X-Robots-Tag')).toBeUndefined();
        expect(get(securityHeaders({ VERCEL_ENV: 'preview', VERCEL_GIT_COMMIT_REF: 'staging' }), 'X-Robots-Tag')).toBe('noindex, nofollow');
        expect(get(securityHeaders({ VERCEL_ENV: 'preview' }), 'X-Robots-Tag')).toBe('noindex, nofollow');
    });

    it('sends HSTS on deployed environments only', () => {
        expect(get(securityHeaders({ VERCEL_ENV: 'production' }), 'Strict-Transport-Security')).toContain('max-age=63072000');
        expect(get(securityHeaders({}), 'Strict-Transport-Security')).toBeUndefined();
    });
});

describe('contentSecurityPolicy', () => {
    it('blocks framing and plugins, and allows Google sign-in and Picker', () => {
        const csp = contentSecurityPolicy({ VERCEL_ENV: 'production' });
        expect(csp).toContain("frame-ancestors 'none'");
        expect(csp).toContain("object-src 'none'");
        expect(csp).toContain('https://apis.google.com');
        expect(csp).toContain('frame-src https://docs.google.com');
        expect(csp).not.toContain("'unsafe-eval'");
    });

    it('allows the configured dataset host', () => {
        const csp = contentSecurityPolicy({ NEXT_PUBLIC_ZAKAT_DATASET_URL: 'https://data.zakatfolio.com/dataset/' });
        expect(csp).toContain('https://data.zakatfolio.com');
    });

    it('reports violations to Sentry when a DSN is set', () => {
        const csp = contentSecurityPolicy({ VERCEL_ENV: 'production', NEXT_PUBLIC_SENTRY_DSN: 'https://abc@o1.ingest.us.sentry.io/42' });
        expect(csp).toContain('report-uri https://o1.ingest.us.sentry.io/api/42/security/?sentry_key=abc&sentry_environment=production');
        expect(csp).toContain('https://*.ingest.us.sentry.io');
    });
});

describe('sentryCspReportUri', () => {
    it('returns null for a missing or malformed DSN', () => {
        expect(sentryCspReportUri(undefined, 'production')).toBeNull();
        expect(sentryCspReportUri('not a url', 'production')).toBeNull();
    });
});
