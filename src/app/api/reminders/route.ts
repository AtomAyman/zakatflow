import { NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import { getReminderStore, normalizeEmail } from '@/lib/reminders/store';
import { nextZakatDate, parseAnniversary } from '@/lib/reminders/schedule';
import { RATE_LIMITS, checkRateLimit, tooManyRequests } from '@/lib/infra/rate-limit';

/**
 * GET /api/reminders  → this user's reminder status
 * PUT /api/reminders  { optIn: boolean, anniversaryHijri?: "M-D", confirmed?: boolean }
 *
 * Keeps only the signed-in user's email and Hijri Zakat date, so the daily
 * job can email them 30 days before, 7 days before and on the day. If they
 * turned reminders off from an email link, an ordinary settings save doesn't
 * turn them back on; only a deliberate switch in the app does (confirmed).
 */

export const dynamic = 'force-dynamic';

async function signedInEmail(): Promise<string | null> {
    const session = await getServerSession(authOptions);
    const e = session?.user?.email;
    return e ? normalizeEmail(e) : null;
}

export async function GET() {
    const email = await signedInEmail();
    if (!email) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    const store = getReminderStore();
    if (!store) return NextResponse.json({ status: 'unavailable' });
    const [record, optOut] = await Promise.all([store.get(email), store.getOptOut(email)]);
    if (record) {
        const next = nextZakatDate(record.anniversaryHijri, new Date());
        return NextResponse.json({ status: 'on', anniversaryHijri: record.anniversaryHijri, nextDate: next?.date ?? null });
    }
    return NextResponse.json({ status: optOut ? 'opted_out' : 'off' });
}

export async function PUT(request: Request) {
    const email = await signedInEmail();
    if (!email) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    const limit = await checkRateLimit(RATE_LIMITS.reminderSettings, email);
    if (!limit.ok) return tooManyRequests(limit);
    const store = getReminderStore();
    if (!store) return NextResponse.json({ status: 'unavailable' }, { status: 503 });

    const body = (await request.json().catch(() => null)) as
        | { optIn?: unknown; anniversaryHijri?: unknown; confirmed?: unknown }
        | null;
    if (!body || typeof body.optIn !== 'boolean') {
        return NextResponse.json({ error: 'Missing or invalid field: optIn' }, { status: 400 });
    }

    try {
        if (!body.optIn) {
            await store.remove(email);
            if (body.confirmed === true) await store.clearOptOut(email);
            return NextResponse.json({ status: 'off' });
        }

        const anniv = parseAnniversary(body.anniversaryHijri);
        if (!anniv) {
            await store.remove(email);
            return NextResponse.json({ status: 'needs_date' });
        }
        const anniversaryHijri = `${anniv.month}-${anniv.day}`;

        if (body.confirmed === true) await store.clearOptOut(email);
        else if (await store.getOptOut(email)) return NextResponse.json({ status: 'opted_out' });

        const existing = await store.get(email);
        await store.put({
            email,
            anniversaryHijri,
            // Keep the send log while the date is unchanged, so nothing is re-sent.
            sent: existing?.anniversaryHijri === anniversaryHijri ? existing.sent : null,
            updatedAt: new Date().toISOString(),
        });
        const next = nextZakatDate(anniversaryHijri, new Date());
        return NextResponse.json({ status: 'on', anniversaryHijri, nextDate: next?.date ?? null });
    } catch (err) {
        console.error('Reminder settings error:', err instanceof Error ? err.message : err);
        return NextResponse.json({ error: 'Could not save reminder settings' }, { status: 502 });
    }
}
