import { NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';

/**
 * POST /api/email/remind
 * Sends Zakat anniversary reminders via Resend.
 *
 * Requires a signed-in session. The email is always sent to the signed-in
 * user's own address — callers cannot choose the recipient. At most
 * RATE_LIMIT emails per user per hour (see note on rateLimited).
 *
 * Body: {
 *   type: '30day' | '7day' | 'dayof' | 'receipt'
 *   data: { name?: string; anniversaryDate?: string }
 * }
 *
 * Emails never contain financial figures (brand guide §8): they say what is
 * coming up and link to the app, where the numbers are.
 */

const RESEND_API_KEY = process.env.RESEND_API_KEY;
const FROM_EMAIL = process.env.FROM_EMAIL || 'Zakatfolio <noreply@zakatfolio.com>';
const APP_URL = (process.env.NEXTAUTH_URL || 'https://zakatfolio.com').replace(/\/$/, '');

const subjects: Record<string, string> = {
    '30day': 'Your Zakat date is in 30 days',
    '7day': 'Your Zakat date is in 7 days',
    dayof: 'Today is your Zakat date',
    receipt: 'Your Zakat payments are recorded',
};

const RATE_LIMIT = 5;
const RATE_WINDOW_MS = 60 * 60 * 1000;
const recentSends = new Map<string, number[]>();

/**
 * Per-user limit, kept in memory. On serverless hosting each instance keeps
 * its own count, so this is a brake on accidental loops, not a hard cap; the
 * real protection is that mail only ever goes to the signed-in user.
 */
function rateLimited(user: string): boolean {
    const now = Date.now();
    const sends = (recentSends.get(user) ?? []).filter((t) => now - t < RATE_WINDOW_MS);
    if (sends.length >= RATE_LIMIT) {
        recentSends.set(user, sends);
        return true;
    }
    sends.push(now);
    recentSends.set(user, sends);
    return false;
}

function escapeHtml(value: unknown): string {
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

function layout(heading: string, body: string, cta: { label: string; href: string }): string {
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
      You can turn reminders off in <a href="${APP_URL}/dashboard/settings" style="color:${LAGOON};">Settings</a>.
    </div>
  </div>
</body></html>`;
}

const para = (text: string) =>
    `<p style="margin:0 0 12px;font-size:16px;line-height:1.625;color:${STONE};">${text}</p>`;

function buildHtml(type: string, data: Record<string, unknown>): string {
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
            dashboard
        );
    }
    const days = type === '30day' ? 30 : 7;
    return layout(
        `Your Zakat date is in ${days} days.`,
        greeting +
            para(`Your Zakat date${date ? `, ${date},` : ''} is ${days} days away. Your numbers are ready to review.`) +
            para('Check that your balances are up to date, then see what is due.'),
        dashboard
    );
}

export async function POST(request: Request) {
    const session = await getServerSession(authOptions);
    const to = session?.user?.email;
    if (!session || !to) {
        return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    if (rateLimited(to.toLowerCase())) {
        return NextResponse.json({ error: 'Too many emails. Try again later.' }, { status: 429 });
    }

    if (!RESEND_API_KEY) {
        return NextResponse.json(
            { error: 'Resend API key not configured. Add RESEND_API_KEY to .env' },
            { status: 500 }
        );
    }

    try {
        const body = await request.json().catch(() => null);
        const type = body?.type;
        const data = body?.data && typeof body.data === 'object' ? body.data : {};

        if (typeof type !== 'string' || !Object.hasOwn(subjects, type)) {
            return NextResponse.json(
                { error: 'Missing or invalid field: type' },
                { status: 400 }
            );
        }

        const res = await fetch('https://api.resend.com/emails', {
            method: 'POST',
            headers: {
                Authorization: `Bearer ${RESEND_API_KEY}`,
                'Content-Type': 'application/json',
            },
            body: JSON.stringify({
                from: FROM_EMAIL,
                to: [to],
                subject: subjects[type],
                html: buildHtml(type, data),
            }),
        });

        if (!res.ok) {
            console.error('Resend error:', res.status, await res.text());
            return NextResponse.json({ error: 'Failed to send email' }, { status: 502 });
        }

        const result = await res.json();
        return NextResponse.json({ success: true, id: result.id });
    } catch (err: unknown) {
        console.error('Email route error:', err);
        return NextResponse.json({ error: 'Failed to send email' }, { status: 500 });
    }
}
