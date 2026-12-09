import { describe, expect, it } from 'vitest';
import { hijriToGregorian } from '@/lib/hijri-calendar';
import { memoryStore } from './store';
import { describeZakatDate, runReminders } from './run';

const ZAKAT = hijriToGregorian({ year: 1448, month: 9, day: 1 });
const addDays = (d: Date, n: number) => new Date(d.getFullYear(), d.getMonth(), d.getDate() + n);

describe('runReminders', () => {
    it('sends each reminder once across the Zakat year', async () => {
        const store = memoryStore();
        await store.put({ email: 'a@example.com', anniversaryHijri: '9-1', updatedAt: '' });
        await store.put({ email: 'b@example.com', anniversaryHijri: '1-1', updatedAt: '' });
        const sent: string[] = [];
        const send = async (to: string, kind: string) => void sent.push(`${to}:${kind}`);
        for (let n = -40; n <= 2; n++) await runReminders(store, addDays(ZAKAT, n), send);
        expect(sent.filter((s) => s.startsWith('a@'))).toEqual(['a@example.com:30day', 'a@example.com:7day', 'a@example.com:dayof']);
    });

    it('retries a failed send on the next run', async () => {
        const store = memoryStore();
        await store.put({ email: 'a@example.com', anniversaryHijri: '9-1', updatedAt: '' });
        const day = addDays(ZAKAT, -30);
        const r1 = await runReminders(store, day, async () => { throw new Error('down'); });
        expect(r1).toMatchObject({ sent: 0, failed: 1 });
        const r2 = await runReminders(store, addDays(day, 1), async () => {});
        expect(r2).toMatchObject({ sent: 1, failed: 0 });
    });

    it('counts a send as sent even if recording it fails', async () => {
        const store = memoryStore();
        await store.put({ email: 'a@example.com', anniversaryHijri: '9-1', updatedAt: '' });
        const broken = { ...store, put: async () => { throw new Error('db down'); } };
        const days: number[] = [];
        const r = await runReminders(broken, addDays(ZAKAT, -12), async (_to, _kind, _date, d) => void days.push(d));
        expect(r).toMatchObject({ sent: 1, failed: 0 });
        expect(days).toEqual([12]);
    });

    it('describes the date in both calendars', () => {
        expect(describeZakatDate('2027-02-08')).toMatch(/2027 \(\d+ \w/);
    });
});
