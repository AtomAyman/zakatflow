import { gregorianToHijri, HIJRI_MONTHS } from '@/lib/hijri-calendar';
import { reminderDue, type ReminderKind } from './schedule';
import type { ReminderStore } from './store';

export type Sender = (to: string, kind: ReminderKind, zakatDate: string, daysAway: number) => Promise<void>;

export interface RunResult {
    checked: number;
    sent: number;
    failed: number;
}

/** "Thursday 18 February 2027 (1 Ramadan 1448)" */
export function describeZakatDate(ymd: string): string {
    const d = new Date(`${ymd}T00:00:00`);
    const g = d.toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });
    const h = gregorianToHijri(d);
    return `${g} (${h.day} ${HIJRI_MONTHS[h.month - 1]} ${h.year})`;
}

/**
 * One daily pass: send whatever reminder is due for each opted-in person and
 * record it, so a re-run on the same day sends nothing twice. One person's
 * failure doesn't stop the rest; they are retried on the next run.
 */
export async function runReminders(store: ReminderStore, today: Date, send: Sender): Promise<RunResult> {
    const records = await store.all();
    const result: RunResult = { checked: records.length, sent: 0, failed: 0 };
    for (const r of records) {
        const due = reminderDue(r.anniversaryHijri, today, r.sent);
        if (!due) continue;
        try {
            await send(r.email, due.kind, due.date, due.days);
        } catch (err) {
            console.error('Reminder send failed:', err instanceof Error ? err.message : err);
            result.failed++;
            continue;
        }
        result.sent++;
        try {
            const kinds = r.sent?.date === due.date ? r.sent.kinds : [];
            // Re-read so a change the person made during this run isn't overwritten.
            const latest = (await store.get(r.email)) ?? null;
            if (latest && latest.anniversaryHijri === r.anniversaryHijri) {
                await store.put({ ...latest, sent: { date: due.date, kinds: [...kinds, due.kind] } });
            }
        } catch (err) {
            // Sent but not recorded: log it so a repeat tomorrow can be explained.
            console.error('Reminder sent but not recorded:', err instanceof Error ? err.message : err);
        }
    }
    return result;
}
