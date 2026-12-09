/**
 * Shared Sentry settings for browser, server and edge.
 *
 * Privacy first: Zakatfolio handles people's wealth, so reports carry no
 * personal data. No IPs or cookies (sendDefaultPii off), no request bodies,
 * no session replay, and any email address or long number that slips into a
 * message is masked before it leaves the app.
 */
import type { ErrorEvent } from '@sentry/nextjs';
import { resolveAppEnv } from './app-env';

const EMAIL = /[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/gi;
/** Amounts and account numbers: any run of 4+ digits, with separators. */
const NUMBER = /\d[\d,.\s]{3,}\d/g;

export const scrub = (text: string): string => text.replace(EMAIL, '[email]').replace(NUMBER, '[number]');

export function beforeSend(event: ErrorEvent): ErrorEvent | null {
    if (event.request) {
        delete event.request.data;
        delete event.request.cookies;
        if (event.request.query_string) event.request.query_string = '[redacted]';
        if (event.request.headers) {
            for (const h of Object.keys(event.request.headers)) {
                if (/authorization|cookie|token/i.test(h)) delete event.request.headers[h];
            }
        }
    }
    if (event.user) event.user = { id: event.user.id };
    if (event.message) event.message = scrub(event.message);
    for (const ex of event.exception?.values ?? []) {
        if (ex.value) ex.value = scrub(ex.value);
    }
    for (const b of event.breadcrumbs ?? []) {
        if (b.message) b.message = scrub(b.message);
        if (b.data?.url && typeof b.data.url === 'string') b.data.url = b.data.url.split('?')[0];
    }
    return event;
}

export function sentryOptions(dsn: string | undefined) {
    const environment = resolveAppEnv(process.env);
    return {
        dsn,
        enabled: Boolean(dsn) && environment !== 'development',
        environment,
        release: process.env.NEXT_PUBLIC_VERCEL_GIT_COMMIT_SHA || process.env.VERCEL_GIT_COMMIT_SHA || undefined,
        sendDefaultPii: false,
        // A small sample of performance traces is enough on the free plan.
        tracesSampleRate: environment === 'production' ? 0.05 : 0.2,
        beforeSend,
    };
}
