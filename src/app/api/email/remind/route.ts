import { NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import { isEmailType, sendEmail } from '@/lib/reminders/email';
import { RATE_LIMITS, checkRateLimit, tooManyRequests } from '@/lib/infra/rate-limit';

/**
 * POST /api/email/remind
 * Sends one reminder or receipt email to the signed-in user, on demand.
 * Scheduled reminders go out from /api/cron/reminders.
 *
 * Requires a signed-in session. The email is always sent to the signed-in
 * user's own address — callers cannot choose the recipient. At most
 * RATE_LIMITS.emailSend emails per user per hour, counted across instances.
 *
 * Body: {
 *   type: '30day' | '7day' | 'dayof' | 'receipt'
 *   data: { name?: string; anniversaryDate?: string }
 * }
 *
 * Emails never contain financial figures (brand guide §8): they say what is
 * coming up and link to the app, where the numbers are.
 */

export async function POST(request: Request) {
    const session = await getServerSession(authOptions);
    const to = session?.user?.email;
    if (!session || !to) {
        return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const limit = await checkRateLimit(RATE_LIMITS.emailSend, to);
    if (!limit.ok) return tooManyRequests(limit, 'Too many emails. Try again later.');

    if (!process.env.RESEND_API_KEY) {
        return NextResponse.json(
            { error: 'Resend API key not configured. Add RESEND_API_KEY to .env' },
            { status: 500 }
        );
    }

    try {
        const body = await request.json().catch(() => null);
        const type = body?.type;
        const data = body?.data && typeof body.data === 'object' ? body.data : {};

        if (!isEmailType(type)) {
            return NextResponse.json({ error: 'Missing or invalid field: type' }, { status: 400 });
        }

        const id = await sendEmail(to, type, {
            name: typeof data.name === 'string' ? data.name : undefined,
            anniversaryDate: typeof data.anniversaryDate === 'string' ? data.anniversaryDate : undefined,
        });
        return NextResponse.json({ success: true, id });
    } catch (err: unknown) {
        console.error('Email route error:', err);
        return NextResponse.json({ error: 'Failed to send email' }, { status: 500 });
    }
}
