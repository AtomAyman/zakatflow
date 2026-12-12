import { createHmac, timingSafeEqual } from 'node:crypto';

/**
 * Unsubscribe links carry the email and an HMAC of it, so a link works
 * without signing in but can't be forged for someone else's address.
 */
function secret(): string {
    const s = process.env.REMINDERS_SECRET || process.env.NEXTAUTH_SECRET;
    if (!s) throw new Error('REMINDERS_SECRET or NEXTAUTH_SECRET must be set');
    return s;
}

export function unsubscribeToken(email: string, key = secret()): string {
    return createHmac('sha256', key).update(`unsubscribe:${email}`).digest('base64url');
}

export function verifyUnsubscribeToken(email: string, token: string, key = secret()): boolean {
    const a = Buffer.from(unsubscribeToken(email, key));
    const b = Buffer.from(token);
    return a.length === b.length && timingSafeEqual(a, b);
}

export function unsubscribeUrl(appUrl: string, email: string): string {
    const q = new URLSearchParams({ e: email, t: unsubscribeToken(email) });
    return `${appUrl}/api/reminders/unsubscribe?${q}`;
}
