import { getReminderStore, normalizeEmail } from '@/lib/reminders/store';
import { verifyUnsubscribeToken } from '@/lib/reminders/token';
import { appUrl, escapeHtml } from '@/lib/reminders/email';

/**
 * GET  /api/reminders/unsubscribe?e=&t=  → a page with a "Turn off" button
 * POST /api/reminders/unsubscribe?e=&t=  → turns reminders off
 *
 * GET never changes anything, because mail scanners open links. POST is also
 * what mail apps send for one-click unsubscribe (RFC 8058).
 */

export const dynamic = 'force-dynamic';

function page(title: string, text: string, form?: string): Response {
    const html = `<!doctype html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>${title} · Zakatfolio</title></head>
<body style="margin:0;background:#F4F7F7;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,sans-serif;color:#10292B;">
<main style="max-width:480px;margin:64px auto;background:#fff;padding:32px;border-radius:16px;border:1px solid #D5E1E1;">
<h1 style="font-family:Georgia,serif;font-weight:400;font-size:28px;margin:0 0 12px;">${title}</h1>
<p style="color:#4A6466;line-height:1.6;margin:0 0 20px;">${text}</p>
${form ?? ''}
<p style="margin:24px 0 0;font-size:14px;"><a href="${appUrl()}/dashboard/settings" style="color:#0E6A66;">Open Zakatfolio settings</a></p>
</main></body></html>`;
    return new Response(html, { headers: { 'Content-Type': 'text/html; charset=utf-8' } });
}

function params(request: Request): { email: string; token: string } | null {
    const url = new URL(request.url);
    const e = url.searchParams.get('e');
    const t = url.searchParams.get('t');
    if (!e || !t) return null;
    const email = normalizeEmail(e);
    try {
        return verifyUnsubscribeToken(email, t) ? { email, token: t } : null;
    } catch {
        return null;
    }
}

const BAD = () => page('This link has expired', 'You can turn reminders off in Settings instead.');

export async function GET(request: Request) {
    const p = params(request);
    if (!p) return BAD();
    const action = `?${new URLSearchParams({ e: p.email, t: p.token })}`;
    return page(
        'Turn off Zakat date reminders?',
        `We'll stop emailing <strong>${escapeHtml(p.email)}</strong> before your Zakat date.`,
        `<form method="post" action="${escapeHtml(action)}"><button type="submit" style="background:#0E6A66;color:#fff;border:0;border-radius:10px;padding:11px 20px;font-size:15px;font-weight:600;cursor:pointer;">Turn off reminders</button></form>`
    );
}

export async function POST(request: Request) {
    const p = params(request);
    if (!p) return BAD();
    const store = getReminderStore();
    const failed = () => {
        const res = page('Something went wrong', 'We couldn’t turn reminders off just now. Please try again in a few minutes, or turn them off in Settings.');
        return new Response(res.body, { status: 503, headers: res.headers });
    };
    if (!store) return failed();
    try {
        await store.remove(p.email);
        await store.setOptOut(p.email, new Date().toISOString());
    } catch (err) {
        console.error('Unsubscribe failed:', err instanceof Error ? err.message : err);
        return failed();
    }
    return page('Reminders are off', 'You won’t get any more Zakat date emails. You can turn them back on in Settings at any time.');
}
