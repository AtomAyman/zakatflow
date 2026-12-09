import { afterEach, describe, expect, it, vi } from 'vitest';
import { buildHtml, sendEmail, subjectFor } from './email';
import { unsubscribeToken, verifyUnsubscribeToken } from './token';

afterEach(() => vi.unstubAllEnvs());

describe('sendEmail', () => {
    it('sends a reminder with a one-click unsubscribe header', async () => {
        vi.stubEnv('RESEND_API_KEY', 're_test');
        const calls: { url: string; body: Record<string, unknown> }[] = [];
        const fetchImpl = (async (url: string, init: RequestInit) => {
            calls.push({ url, body: JSON.parse(String(init.body)) });
            return new Response(JSON.stringify({ id: 'em_1' }), { status: 200 });
        }) as unknown as typeof fetch;
        const id = await sendEmail('a@example.com', '7day', { anniversaryDate: 'Monday 15 February 2027', unsubscribe: 'https://x/u?e=a&t=b' }, fetchImpl);
        expect(id).toBe('em_1');
        const body = calls[0].body as { to: string[]; subject: string; html: string; headers: Record<string, string> };
        expect(body.to).toEqual(['a@example.com']);
        expect(body.subject).toBe('Your Zakat date is in 7 days');
        expect(body.headers['List-Unsubscribe']).toBe('<https://x/u?e=a&t=b>');
        expect(body.headers['List-Unsubscribe-Post']).toBe('List-Unsubscribe=One-Click');
        expect(body.html).toContain('Turn off these reminders');
        expect(body.html).toContain('Monday 15 February 2027');
    });
});

describe('late reminders', () => {
    it('state the real number of days', () => {
        expect(subjectFor('30day', { daysAway: 12 })).toBe('Your Zakat date is in 12 days');
        expect(subjectFor('7day', { daysAway: 1 })).toBe('Your Zakat date is tomorrow');
        expect(subjectFor('30day')).toBe('Your Zakat date is in 30 days');
        expect(buildHtml('30day', { daysAway: 12 })).toContain('is 12 days away');
    });
});

describe('unsubscribe token', () => {
    it('only verifies for the address it was made for', () => {
        const t = unsubscribeToken('a@example.com', 'k');
        expect(verifyUnsubscribeToken('a@example.com', t, 'k')).toBe(true);
        expect(verifyUnsubscribeToken('b@example.com', t, 'k')).toBe(false);
        expect(verifyUnsubscribeToken('a@example.com', t, 'other')).toBe(false);
    });
});
