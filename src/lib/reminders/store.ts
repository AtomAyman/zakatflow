import { createHmac, randomUUID } from 'node:crypto';
import { createClient, type Client } from '@libsql/client';
import type { ReminderKind, SentLog } from './schedule';

/**
 * The only thing Zakatfolio keeps about a person outside their own Google
 * Sheet: enough to send the reminder emails they opted in to. Never any
 * figures.
 */
export interface ReminderRecord {
    /** Lower-cased Google account email. */
    email: string;
    /** Hijri Zakat date, "M-D". */
    anniversaryHijri: string;
    /** What has gone out for the current Zakat date. */
    sent?: SentLog | null;
    updatedAt: string;
}

/** Someone who turned reminders off from an email link. */
export interface OptOut {
    email: string;
    at: string;
}

export interface ReminderStore {
    get(email: string): Promise<ReminderRecord | null>;
    put(record: ReminderRecord): Promise<void>;
    remove(email: string): Promise<void>;
    all(): Promise<ReminderRecord[]>;
    getOptOut(email: string): Promise<OptOut | null>;
    setOptOut(email: string, at: string): Promise<void>;
    clearOptOut(email: string): Promise<void>;
}

/**
 * Turso (libSQL). The schema is deliberately small but shaped to grow into an
 * optional Zakatfolio account database later: a `users` row per person, and
 * features hang off it by user_id. Today a user row exists only while that
 * person has reminders on; turning them off deletes it.
 *
 * Opt-outs are kept as an HMAC of the email, not the email itself, so we can
 * honour "don't re-subscribe me" without holding the address.
 */
export const SCHEMA: string[] = [
    `CREATE TABLE IF NOT EXISTS users (
        id TEXT PRIMARY KEY,
        email TEXT NOT NULL UNIQUE,
        created_at TEXT NOT NULL,
        updated_at TEXT NOT NULL
    )`,
    `CREATE TABLE IF NOT EXISTS reminder_subscriptions (
        user_id TEXT PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
        anniversary_hijri TEXT NOT NULL,
        sent_for_date TEXT,
        sent_kinds TEXT NOT NULL DEFAULT '',
        updated_at TEXT NOT NULL
    )`,
    `CREATE TABLE IF NOT EXISTS reminder_opt_outs (
        email_hash TEXT PRIMARY KEY,
        opted_out_at TEXT NOT NULL
    )`,
];

type Row = Record<string, unknown>;

export function tursoStore(client: Client, hashKey: string): ReminderStore {
    let ready: Promise<unknown> | null = null;
    const init = () =>
        (ready ??= client.batch(['PRAGMA foreign_keys = ON', ...SCHEMA], 'write').catch((e) => {
            ready = null;
            throw e;
        }));
    const hash = (email: string) => createHmac('sha256', hashKey).update(`optout:${email}`).digest('hex');
    const toRecord = (r: Row): ReminderRecord => ({
        email: String(r.email),
        anniversaryHijri: String(r.anniversary_hijri),
        sent: r.sent_for_date
            ? {
                  date: String(r.sent_for_date),
                  kinds: String(r.sent_kinds ?? '').split(',').filter(Boolean) as ReminderKind[],
              }
            : null,
        updatedAt: String(r.updated_at),
    });
    const SELECT = `SELECT u.email, s.anniversary_hijri, s.sent_for_date, s.sent_kinds, s.updated_at
        FROM reminder_subscriptions s JOIN users u ON u.id = s.user_id`;

    return {
        get: async (email) => {
            await init();
            const rs = await client.execute({ sql: `${SELECT} WHERE u.email = ?`, args: [email] });
            return rs.rows[0] ? toRecord(rs.rows[0] as Row) : null;
        },
        put: async (r) => {
            await init();
            const now = r.updatedAt || new Date().toISOString();
            await client.batch(
                [
                    {
                        sql: `INSERT INTO users (id, email, created_at, updated_at) VALUES (?, ?, ?, ?)
                              ON CONFLICT(email) DO UPDATE SET updated_at = excluded.updated_at`,
                        args: [randomUUID(), r.email, now, now],
                    },
                    {
                        sql: `INSERT INTO reminder_subscriptions (user_id, anniversary_hijri, sent_for_date, sent_kinds, updated_at)
                              SELECT id, ?, ?, ?, ? FROM users WHERE email = ?
                              ON CONFLICT(user_id) DO UPDATE SET
                                anniversary_hijri = excluded.anniversary_hijri,
                                sent_for_date = excluded.sent_for_date,
                                sent_kinds = excluded.sent_kinds,
                                updated_at = excluded.updated_at`,
                        args: [r.anniversaryHijri, r.sent?.date ?? null, (r.sent?.kinds ?? []).join(','), now, r.email],
                    },
                ],
                'write'
            );
        },
        remove: async (email) => {
            await init();
            await client.batch(
                [
                    'PRAGMA foreign_keys = ON',
                    { sql: 'DELETE FROM reminder_subscriptions WHERE user_id IN (SELECT id FROM users WHERE email = ?)', args: [email] },
                    // While reminders are the only feature, the user row goes with them.
                    { sql: 'DELETE FROM users WHERE email = ?', args: [email] },
                ],
                'write'
            );
        },
        all: async () => {
            await init();
            const rs = await client.execute(SELECT);
            return rs.rows.map((r) => toRecord(r as Row));
        },
        getOptOut: async (email) => {
            await init();
            const rs = await client.execute({
                sql: 'SELECT opted_out_at FROM reminder_opt_outs WHERE email_hash = ?',
                args: [hash(email)],
            });
            return rs.rows[0] ? { email, at: String((rs.rows[0] as Row).opted_out_at) } : null;
        },
        setOptOut: async (email, at) => {
            await init();
            await client.execute({
                sql: `INSERT INTO reminder_opt_outs (email_hash, opted_out_at) VALUES (?, ?)
                      ON CONFLICT(email_hash) DO UPDATE SET opted_out_at = excluded.opted_out_at`,
                args: [hash(email), at],
            });
        },
        clearOptOut: async (email) => {
            await init();
            await client.execute({ sql: 'DELETE FROM reminder_opt_outs WHERE email_hash = ?', args: [hash(email)] });
        },
    };
}

/** In-memory store, for tests and local development without Turso. */
export function memoryStore(): ReminderStore {
    const records = new Map<string, ReminderRecord>();
    const optOuts = new Map<string, string>();
    return {
        get: async (e) => records.get(e) ?? null,
        put: async (r) => void records.set(r.email, structuredClone(r)),
        remove: async (e) => void records.delete(e),
        all: async () => [...records.values()].map((r) => structuredClone(r)),
        getOptOut: async (e) => (optOuts.has(e) ? { email: e, at: optOuts.get(e)! } : null),
        setOptOut: async (e, at) => void optOuts.set(e, at),
        clearOptOut: async (e) => void optOuts.delete(e),
    };
}

let devStore: ReminderStore | null = null;
let cached: ReminderStore | null = null;

/** The configured store, or null when reminders aren't set up on this deployment. */
export function getReminderStore(): ReminderStore | null {
    const url = process.env.TURSO_DATABASE_URL;
    if (url) {
        const secret = process.env.REMINDERS_SECRET || process.env.NEXTAUTH_SECRET;
        if (!secret) return null;
        return (cached ??= tursoStore(createClient({ url, authToken: process.env.TURSO_AUTH_TOKEN }), secret));
    }
    if (process.env.NODE_ENV !== 'production') return (devStore ??= memoryStore());
    return null;
}

/**
 * Whether reminders can actually go out here: a store, plus the Resend key and
 * the cron secret in production. Without them the app must not offer reminders.
 */
export function remindersAvailable(): boolean {
    if (!getReminderStore()) return false;
    if (process.env.NODE_ENV !== 'production') return true;
    return !!process.env.RESEND_API_KEY && !!process.env.CRON_SECRET;
}

export const normalizeEmail = (e: string) => e.trim().toLowerCase();
