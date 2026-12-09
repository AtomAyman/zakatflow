import { describe, expect, it } from 'vitest';
import { createClient } from '@libsql/client';
import { tursoStore } from './store';

const fresh = () => {
    const client = createClient({ url: ':memory:' });
    return { client, store: tursoStore(client, 'test-secret') };
};

describe('tursoStore', () => {
    it('saves, updates and lists subscriptions', async () => {
        const { store } = fresh();
        await store.put({ email: 'a@example.com', anniversaryHijri: '9-1', updatedAt: '2026-01-01T00:00:00Z' });
        await store.put({ email: 'b@example.com', anniversaryHijri: '1-10', updatedAt: '2026-01-01T00:00:00Z' });
        await store.put({
            email: 'a@example.com',
            anniversaryHijri: '9-1',
            sent: { date: '2027-02-08', kinds: ['30day', '7day'] },
            updatedAt: '2026-01-02T00:00:00Z',
        });
        expect(await store.get('a@example.com')).toEqual({
            email: 'a@example.com',
            anniversaryHijri: '9-1',
            sent: { date: '2027-02-08', kinds: ['30day', '7day'] },
            updatedAt: '2026-01-02T00:00:00Z',
        });
        expect((await store.all()).map((r) => r.email).sort()).toEqual(['a@example.com', 'b@example.com']);
    });

    it('turning off deletes the email entirely', async () => {
        const { client, store } = fresh();
        await store.put({ email: 'a@example.com', anniversaryHijri: '9-1', updatedAt: 'x' });
        await store.remove('a@example.com');
        expect(await store.get('a@example.com')).toBeNull();
        const rows = await client.execute('SELECT COUNT(*) AS n FROM users');
        expect(Number(rows.rows[0].n)).toBe(0);
    });

    it('keeps opt-outs without storing the address', async () => {
        const { client, store } = fresh();
        await store.setOptOut('a@example.com', '2026-12-09T00:00:00Z');
        expect(await store.getOptOut('a@example.com')).toEqual({ email: 'a@example.com', at: '2026-12-09T00:00:00Z' });
        expect(await store.getOptOut('b@example.com')).toBeNull();
        const dump = JSON.stringify((await client.execute('SELECT * FROM reminder_opt_outs')).rows);
        expect(dump).not.toContain('example.com');
        await store.clearOptOut('a@example.com');
        expect(await store.getOptOut('a@example.com')).toBeNull();
    });
});
