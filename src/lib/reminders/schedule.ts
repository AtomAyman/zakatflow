import { gregorianToHijri, hijriToGregorian, daysBetween } from '@/lib/hijri-calendar';

/** The three reminder emails, in the order they go out. */
export type ReminderKind = '30day' | '7day' | 'dayof';

/** Parse the app's "M-D" Hijri anniversary ("9-1" = 1 Ramadan). */
export function parseAnniversary(value: unknown): { month: number; day: number } | null {
    if (typeof value !== 'string') return null;
    const m = /^(\d{1,2})-(\d{1,2})$/.exec(value.trim());
    if (!m) return null;
    const month = Number(m[1]);
    const day = Number(m[2]);
    if (month < 1 || month > 12 || day < 1 || day > 30) return null;
    return { month, day };
}

const ymd = (d: Date) =>
    `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;

/**
 * The next Zakat date on or after `today` (today counts), as a Gregorian
 * YYYY-MM-DD, with the number of days to go.
 */
export function nextZakatDate(anniversaryHijri: string, today: Date): { date: string; days: number } | null {
    const a = parseAnniversary(anniversaryHijri);
    if (!a) return null;
    const start = new Date(today.getFullYear(), today.getMonth(), today.getDate());
    const hYear = gregorianToHijri(start).year;
    for (const year of [hYear - 1, hYear, hYear + 1]) {
        const g = hijriToGregorian({ year, month: a.month, day: a.day });
        const days = daysBetween(start, g);
        if (days >= 0) return { date: ymd(g), days };
    }
    return null;
}

/** What has already gone out for one Zakat date. */
export interface SentLog {
    /** The Zakat date (YYYY-MM-DD) these sends were for. */
    date: string;
    kinds: ReminderKind[];
}

/**
 * Which reminder, if any, is due today. If a daily run was missed, the
 * reminder for the current window still goes out late, but never twice, and
 * an earlier reminder is skipped once a later one is due.
 */
export function reminderDue(
    anniversaryHijri: string,
    today: Date,
    sent?: SentLog | null
): { kind: ReminderKind; date: string; days: number } | null {
    const next = nextZakatDate(anniversaryHijri, today);
    if (!next) return null;
    const already = sent && sent.date === next.date ? sent.kinds : [];
    let kind: ReminderKind | null = null;
    if (next.days === 0) kind = 'dayof';
    else if (next.days <= 7) kind = '7day';
    else if (next.days <= 30) kind = '30day';
    if (!kind) return null;
    const order: ReminderKind[] = ['30day', '7day', 'dayof'];
    // Nothing at or after this stage has gone out yet.
    if (already.some((k) => order.indexOf(k) >= order.indexOf(kind!))) return null;
    return { kind, date: next.date, days: next.days };
}
