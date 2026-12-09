import { describe, expect, it } from 'vitest';
import type { ErrorEvent } from '@sentry/nextjs';
import { beforeSend, scrub } from './sentry-options';

describe('Sentry scrubbing', () => {
    it('masks emails and amounts', () => {
        expect(scrub('Failed for ayman@example.com with 12,345.67 in savings')).toBe('Failed for [email] with [number] in savings');
        expect(scrub('Error 500')).toBe('Error 500');
    });

    it('drops request bodies, cookies, auth headers and user details', () => {
        const event = {
            type: undefined,
            message: 'Sheet save failed for a@b.co',
            request: {
                data: '{"cash":50000}',
                cookies: { session: 'x' },
                query_string: 'e=a@b.co&t=tok',
                headers: { Authorization: 'Bearer x', Cookie: 'y', 'User-Agent': 'z' },
            },
            user: { id: 'u1', email: 'a@b.co', ip_address: '1.2.3.4' },
            exception: { values: [{ value: 'Bad total 98765' }] },
            breadcrumbs: [{ message: 'fetch', data: { url: 'https://x/api?e=a@b.co' } }],
        } as unknown as ErrorEvent;
        const out = beforeSend(event)!;
        expect(out.request?.data).toBeUndefined();
        expect(out.request?.cookies).toBeUndefined();
        expect(out.request?.query_string).toBe('[redacted]');
        expect(out.request?.headers).toEqual({ 'User-Agent': 'z' });
        expect(out.user).toEqual({ id: 'u1' });
        expect(out.message).toBe('Sheet save failed for [email]');
        expect(out.exception?.values?.[0].value).toBe('Bad total [number]');
        expect(out.breadcrumbs?.[0].data?.url).toBe('https://x/api');
    });
});
