/**
 * Reminder and receipt emails, sent through Resend.
 *
 * Emails never contain financial figures (brand guide §8): they say what is
 * coming up and link to the app, where the numbers are.
 */

import { appEnv } from '@/lib/infra/app-env';

export type EmailType = '30day' | '7day' | 'dayof' | 'receipt';

export const appUrl = () => (process.env.NEXTAUTH_URL || 'https://zakatfolio.com').replace(/\/$/, '');
const fromEmail = () => process.env.FROM_EMAIL || 'Zakatfolio <noreply@zakatfolio.com>';

export const SUBJECTS: Record<EmailType, string> = {
    '30day': 'Your Zakat date is in 30 days',
    '7day': 'Your Zakat date is in 7 days',
    dayof: 'Today is your Zakat date',
    receipt: 'Your Zakat payments are recorded',
};

export const isEmailType = (t: unknown): t is EmailType => typeof t === 'string' && Object.hasOwn(SUBJECTS, t);

export function escapeHtml(value: unknown): string {
    return String(value ?? '')
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;')
        .replace(/'/g, '&#39;');
}

// Brand colours (docs/brand/tokens.css). Emails stay light even in dark-mode mail apps.
const INK = '#10292B';
const STONE = '#4A6466';
const LAGOON = '#0E6A66';
const HAIRLINE = '#D5E1E1';

function layout(heading: string, body: string, cta: { label: string; href: string }, unsubscribe?: string): string {
    const APP_URL = appUrl();
    const off = unsubscribe
        ? `<a href="${escapeHtml(unsubscribe)}" style="color:${LAGOON};">Turn off these reminders</a>, or change them in <a href="${APP_URL}/dashboard/settings" style="color:${LAGOON};">Settings</a>.`
        : `You can turn reminders off in <a href="${APP_URL}/dashboard/settings" style="color:${LAGOON};">Settings</a>.`;
    return `<!doctype html>
<html><head><meta name="color-scheme" content="light only"><meta name="supported-color-schemes" content="light"></head>
<body style="margin:0;padding:0;background:#F4F7F7;">
  <div style="font-family:'Hanken Grotesk',-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,sans-serif;max-width:560px;margin:0 auto;background:#FFFFFF;color:${INK};">
    <div style="padding:24px 32px;border-bottom:1px solid ${HAIRLINE};">
      <a href="${APP_URL}" style="text-decoration:none;color:${INK};">
        <img src="${APP_URL}/brand/zakatfolio-mark-48.png" width="24" height="24" alt="" style="vertical-align:middle;border:0;" />
        <span style="font-family:'Instrument Serif',Georgia,'Times New Roman',serif;font-size:22px;vertical-align:middle;margin-left:8px;">Zakatfolio</span>
      </a>
    </div>
    <div style="padding:32px;">
      <h1 style="margin:0 0 12px;font-family:'Instrument Serif',Georgia,'Times New Roman',serif;font-weight:400;font-size:30px;line-height:1.2;color:${INK};">${heading}</h1>
      ${body}
      <p style="margin:28px 0 0;">
        <a href="${cta.href}" style="display:inline-block;background:${LAGOON};color:#FFFFFF;text-decoration:none;font-weight:600;font-size:15px;padding:11px 20px;border-radius:10px;">${cta.label}</a>
      </p>
    </div>
    <div style="padding:20px 32px;border-top:1px solid ${HAIRLINE};font-size:12px;line-height:1.6;color:${STONE};">
      <strong style="color:${INK};">Zakat, made clear.</strong> Your numbers stay in your own spreadsheet.<br/>
      Your financial details stay in your Google Sheet; this email contains none of them.<br/>
      ${off}
    </div>
  </div>
</body></html>`;
}

const para = (text: string) =>
    `<p style="margin:0 0 12px;font-size:16px;line-height:1.625;color:${STONE};">${text}</p>`;

export interface EmailData {
    name?: string;
    /** Human-readable Zakat date, e.g. "Thursday 18 February 2027 (1 Ramadan 1448)". */
    anniversaryDate?: string;
    /** One-click unsubscribe link (reminder emails only). */
    unsubscribe?: string;
}

export function buildHtml(type: EmailType, data: EmailData): string {
    const APP_URL = appUrl();
    const name = escapeHtml(typeof data.name === 'string' && data.name ? data.name : '');
    const greeting = para(`Assalamu alaikum${name ? ` ${name}` : ''},`);
    const date = escapeHtml(data.anniversaryDate);
    const dashboard = { label: 'Review my Zakat', href: `${APP_URL}/dashboard` };

    if (type === 'receipt') {
        return layout(
            'Your payments are recorded.',
            greeting +
                para('Your Zakat payments are saved to your sheet. May Allah accept them from you.') +
                para('You can see each payment, and what is left to pay, in Zakatfolio.'),
            { label: 'See my payments', href: `${APP_URL}/dashboard/donations` }
        );
    }
    if (type === 'dayof') {
        return layout(
            'Today is your Zakat date.',
            greeting + para('Your Zakat year completes today. Your numbers are ready to review, and you can mark payments as paid as you make them.'),
            dashboard,
            data.unsubscribe
        );
    }
    const days = type === '30day' ? 30 : 7;
    return layout(
        `Your Zakat date is in ${days} days.`,
        greeting +
            para(`Your Zakat date${date ? `, ${date},` : ''} is ${days} days away. Your numbers are ready to review.`) +
            para('Check that your balances are up to date, then see what is due.'),
        dashboard,
        data.unsubscribe
    );
}

/**
 * Outside production, mail only goes to addresses on EMAIL_ALLOWLIST
 * (comma-separated; an entry starting with "@" allows a whole domain), so a
 * test on staging or a preview can never email a real user.
 */
export function canEmail(to: string, env = appEnv(), allowlist = process.env.EMAIL_ALLOWLIST ?? ''): boolean {
    if (env === 'production') return true;
    const addr = to.trim().toLowerCase();
    return allowlist
        .split(',')
        .map((a) => a.trim().toLowerCase())
        .filter(Boolean)
        .some((a) => (a.startsWith('@') ? addr.endsWith(a) : addr === a));
}

/**
 * Send one email through Resend. Throws on failure. Returns the Resend id, or
 * "" when the address isn't allowed in this environment (see canEmail).
 */
export async function sendEmail(to: string, type: EmailType, data: EmailData, fetchImpl: typeof fetch = fetch): Promise<string> {
    if (!canEmail(to)) {
        console.warn(`Email not sent: ${appEnv()} only sends to EMAIL_ALLOWLIST addresses.`);
        return '';
    }
    const key = process.env.RESEND_API_KEY;
    if (!key) throw new Error('RESEND_API_KEY is not set');
    const headers: Record<string, string> = {};
    if (data.unsubscribe) {
        // One-click unsubscribe (RFC 8058), which Gmail and Yahoo expect from bulk senders.
        headers['List-Unsubscribe'] = `<${data.unsubscribe}>`;
        headers['List-Unsubscribe-Post'] = 'List-Unsubscribe=One-Click';
    }
    const res = await fetchImpl('https://api.resend.com/emails', {
        method: 'POST',
        headers: { Authorization: `Bearer ${key}`, 'Content-Type': 'application/json' },
        body: JSON.stringify({
            from: fromEmail(),
            to: [to],
            subject: SUBJECTS[type],
            html: buildHtml(type, data),
            ...(Object.keys(headers).length ? { headers } : {}),
        }),
    });
    if (!res.ok) throw new Error(`Resend error ${res.status}: ${await res.text().catch(() => '')}`);
    const result = (await res.json().catch(() => ({}))) as { id?: string };
    return result.id ?? '';
}
