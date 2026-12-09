/**
 * HTTP security headers for every response, built at config time
 * (next.config.ts). Plain header values, so the same list can move to a
 * Cloudflare `_headers` file or Worker when hosting moves.
 */
import { resolveAppEnv, type AppEnv } from './app-env';

type EnvLike = Record<string, string | undefined>;

export interface HeaderPair {
    key: string;
    value: string;
}

const origin = (url: string | undefined): string | null => {
    if (!url) return null;
    try {
        return new URL(url).origin;
    } catch {
        return null;
    }
};

/**
 * Sentry's CSP report endpoint for a DSN such as
 * https://KEY@o123.ingest.us.sentry.io/456 → .../api/456/security/?sentry_key=KEY
 */
export function sentryCspReportUri(dsn: string | undefined, env: AppEnv): string | null {
    if (!dsn) return null;
    try {
        const u = new URL(dsn);
        const project = u.pathname.replace(/^\//, '');
        if (!u.username || !project) return null;
        return `${u.protocol}//${u.host}/api/${project}/security/?sentry_key=${u.username}&sentry_environment=${env}`;
    } catch {
        return null;
    }
}

/**
 * Content Security Policy: the only places the app may load code, frames and
 * data from. Google (sign-in, Drive Picker, Sheets), the public Zakat
 * dataset, Sentry and Cloudflare Web Analytics.
 *
 * 'unsafe-inline' scripts are still needed because statically rendered
 * pages can't carry per-request nonces; everything else is locked down.
 */
export function contentSecurityPolicy(env: EnvLike): string {
    const appEnv = resolveAppEnv(env);
    const dataset = origin(env.NEXT_PUBLIC_ZAKAT_DATASET_URL) ?? 'https://atomayman.github.io';
    const sentry = env.NEXT_PUBLIC_SENTRY_DSN ? 'https://*.ingest.sentry.io https://*.ingest.us.sentry.io https://*.ingest.de.sentry.io' : '';
    const dev = appEnv === 'development';
    const report = sentryCspReportUri(env.NEXT_PUBLIC_SENTRY_DSN, appEnv);

    const directives: Record<string, string[]> = {
        'default-src': ["'self'"],
        'script-src': [
            "'self'",
            "'unsafe-inline'",
            "'wasm-unsafe-eval'", // screenshot reader (Tesseract WASM)
            ...(dev ? ["'unsafe-eval'"] : []), // React dev tooling
            'https://apis.google.com',
            'https://static.cloudflareinsights.com',
        ],
        'style-src': ["'self'", "'unsafe-inline'"],
        'img-src': ["'self'", 'data:', 'blob:', 'https://*.googleusercontent.com', 'https://*.gstatic.com', 'https://*.google.com'],
        'font-src': ["'self'", 'data:'],
        'connect-src': [
            "'self'",
            'https://*.googleapis.com',
            dataset,
            'https://cloudflareinsights.com',
            ...(sentry ? [sentry] : []),
            ...(dev ? ['ws:'] : []),
        ],
        'frame-src': ['https://docs.google.com', 'https://drive.google.com', 'https://accounts.google.com', 'https://content.googleapis.com'],
        'worker-src': ["'self'", 'blob:'],
        'object-src': ["'none'"],
        'base-uri': ["'self'"],
        'form-action': ["'self'", 'https://accounts.google.com'],
        'frame-ancestors': ["'none'"],
        ...(dev ? {} : { 'upgrade-insecure-requests': [] }),
        ...(report ? { 'report-uri': [report] } : {}),
    };
    return Object.entries(directives)
        .map(([k, v]) => [k, ...v].join(' '))
        .join('; ');
}

/**
 * All security headers. CSP is sent as Report-Only until CSP_ENFORCE=true,
 * so a missed source shows up in Sentry instead of breaking a page.
 * Anything that isn't production also gets noindex, so search engines and AI
 * crawlers never list staging or previews.
 */
export function securityHeaders(env: EnvLike): HeaderPair[] {
    const appEnv = resolveAppEnv(env);
    const enforce = env.CSP_ENFORCE === 'true';
    const headers: HeaderPair[] = [
        { key: enforce ? 'Content-Security-Policy' : 'Content-Security-Policy-Report-Only', value: contentSecurityPolicy(env) },
        { key: 'X-Content-Type-Options', value: 'nosniff' },
        { key: 'X-Frame-Options', value: 'DENY' },
        { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
        { key: 'Permissions-Policy', value: 'camera=(), microphone=(), geolocation=(), payment=(), usb=(), interest-cohort=()' },
        // Google sign-in and the Drive Picker open popups that talk back to this window.
        { key: 'Cross-Origin-Opener-Policy', value: 'same-origin-allow-popups' },
    ];
    if (appEnv !== 'development') {
        headers.push({ key: 'Strict-Transport-Security', value: 'max-age=63072000; includeSubDomains' });
    }
    if (appEnv !== 'production') {
        headers.push({ key: 'X-Robots-Tag', value: 'noindex, nofollow' });
    }
    return headers;
}
