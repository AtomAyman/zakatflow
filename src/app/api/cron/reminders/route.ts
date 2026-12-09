import { NextResponse } from 'next/server';
import { getReminderStore } from '@/lib/reminders/store';
import { runReminders, describeZakatDate } from '@/lib/reminders/run';
import { unsubscribeUrl } from '@/lib/reminders/token';
import { appUrl, sendEmail } from '@/lib/reminders/email';

/**
 * GET /api/cron/reminders, run once a day by Vercel Cron (vercel.json).
 * Vercel sends "Authorization: Bearer $CRON_SECRET"; anything else is refused.
 */

export const dynamic = 'force-dynamic';
export const maxDuration = 60;

export async function GET(request: Request) {
    const secret = process.env.CRON_SECRET;
    if (!secret) return NextResponse.json({ error: 'CRON_SECRET is not set' }, { status: 500 });
    if (request.headers.get('authorization') !== `Bearer ${secret}`) {
        return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }
    const store = getReminderStore();
    if (!store) return NextResponse.json({ error: 'Reminder store is not configured' }, { status: 500 });

    const result = await runReminders(store, new Date(), async (to, kind, zakatDate, daysAway) => {
        await sendEmail(to, kind, {
            anniversaryDate: describeZakatDate(zakatDate),
            daysAway,
            unsubscribe: unsubscribeUrl(appUrl(), to),
        });
    });
    if (result.failed > 0) console.error('Reminder run had failures:', JSON.stringify(result));
    else console.log('Reminder run:', JSON.stringify(result));
    return NextResponse.json(result);
}
