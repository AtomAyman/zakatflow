import { describe, expect, it } from 'vitest';
import { hijriToGregorian, gregorianToHijri } from '@/lib/hijri-calendar';
import { nextZakatDate, parseAnniversary, reminderDue } from './schedule';

const addDays = (d: Date, n: number) => new Date(d.getFullYear(), d.getMonth(), d.getDate() + n);

// 1 Ramadan 1448 as the app computes it.
const ZAKAT = hijriToGregorian({ year: 1448, month: 9, day: 1 });

describe('parseAnniversary', () => {
    it('reads M-D and rejects nonsense', () => {
        expect(parseAnniversary('9-1')).toEqual({ month: 9, day: 1 });
        expect(parseAnniversary('13-1')).toBeNull();
        expect(parseAnniversary('9-31')).toBeNull();
        expect(parseAnniversary(undefined)).toBeNull();
        expect(parseAnniversary('9/1')).toBeNull();
    });
});

describe('nextZakatDate', () => {
    it('counts today as the Zakat date', () => {
        expect(nextZakatDate('9-1', ZAKAT)?.days).toBe(0);
    });
    it('moves to next Hijri year the day after', () => {
        const next = nextZakatDate('9-1', addDays(ZAKAT, 1))!;
        expect(next.days).toBeGreaterThan(350);
        const h = gregorianToHijri(new Date(next.date + 'T00:00:00'));
        expect(h).toMatchObject({ year: 1449, month: 9 });
    });
});

describe('reminderDue', () => {
    it('sends 30 days, 7 days and on the day, and nothing between', () => {
        expect(reminderDue('9-1', addDays(ZAKAT, -31))).toBeNull();
        expect(reminderDue('9-1', addDays(ZAKAT, -30))?.kind).toBe('30day');
        expect(reminderDue('9-1', addDays(ZAKAT, -7))?.kind).toBe('7day');
        expect(reminderDue('9-1', ZAKAT)?.kind).toBe('dayof');
    });
    it('never sends the same reminder twice', () => {
        const due = reminderDue('9-1', addDays(ZAKAT, -30))!;
        const sent = { date: due.date, kinds: [due.kind] };
        expect(reminderDue('9-1', addDays(ZAKAT, -29), sent)).toBeNull();
        expect(reminderDue('9-1', addDays(ZAKAT, -7), sent)?.kind).toBe('7day');
    });
    it('catches up after a missed run, without sending an earlier stage late', () => {
        // Missed day -30 entirely; first run lands at -20: the 30-day one still goes.
        expect(reminderDue('9-1', addDays(ZAKAT, -20))?.kind).toBe('30day');
        // Missed the 7-day run and went straight to day -5 having sent the 30-day one.
        const date = reminderDue('9-1', addDays(ZAKAT, -5))!.date;
        expect(reminderDue('9-1', addDays(ZAKAT, -5), { date, kinds: ['30day'] })?.kind).toBe('7day');
        // Once the day-of has gone, an older 7-day is never sent.
        expect(reminderDue('9-1', ZAKAT, { date, kinds: ['dayof'] })).toBeNull();
    });
    it('treats last year’s log as a fresh year', () => {
        const next = reminderDue('9-1', addDays(ZAKAT, -30))!;
        expect(reminderDue('9-1', addDays(ZAKAT, -30), { date: '2020-01-01', kinds: ['30day', '7day', 'dayof'] })).toEqual(next);
    });
});
