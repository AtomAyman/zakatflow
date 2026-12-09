import { createHash } from 'node:crypto';
import { createClient, type Client } from '@libsql/client';

/**
 * Fixed-window rate limits for API routes that write data or send email.
 *
 * Counts live in the environment's own Turso database, so every serverless
 * instance shares them and staging traffic never eats production's limits.
 * Without Turso (local development, tests) an in-memory counter is used.
 *
 * Keys are hashed before storage, so the table never holds an email address.
 * If the database can't be reached the request is allowed: a limiter outage
 * must not take the app down with it.
 */

export interface RateLimitRule {
    /** Short name for the route or action, e.g. "email-remind". */
    name: string;
    /** Requests allowed per window. */
    limit: number;
    /** Window length in seconds. */
    windowSeconds: number;
}

export interface RateLimitResult {
    ok: boolean;
    remaining: number;
    /** Seconds until the window resets. */
    retryAfter: number;
}

export interface RateLimitStore {
    /** Count one hit in this window and return the new total. */
    hit(key: string, windowStart: number): Promise<number>;
}

export const RATE_LIMITS = {
    /** On-demand reminder or receipt email to yourself. */
    emailSend: { name: 'email-send', limit: 5, windowSeconds: 60 * 60 },
    /** Reminder settings changes. */
    reminderSettings: { name: 'reminder-settings', limit: 30, windowSeconds: 60 * 60 },
} satisfies Record<string, RateLimitRule>;

const hashKey = (rule: RateLimitRule, subject: string) =>
    createHash('sha256').update(`${rule.name}:${subject.trim().toLowerCase()}`).digest('hex');

export async function checkRateLimit(
    rule: RateLimitRule,
    subject: string,
    store: RateLimitStore | null = getRateLimitStore(),
    now: number = Date.now()
): Promise<RateLimitResult> {
    const nowSec = Math.floor(now / 1000);
    const windowStart = nowSec - (nowSec % rule.windowSeconds);
    const retryAfter = windowStart + rule.windowSeconds - nowSec;
    const s = store ?? memoryRateLimitStore();
    let count: number;
    try {
        count = await s.hit(hashKey(rule, subject), windowStart);
    } catch (err) {
        console.error('Rate limit store error:', err instanceof Error ? err.message : err);
        return { ok: true, remaining: rule.limit, retryAfter };
    }
    return { ok: count <= rule.limit, remaining: Math.max(0, rule.limit - count), retryAfter };
}

/** Standard 429 answer with a Retry-After header. */
export function tooManyRequests(result: RateLimitResult, message = 'Too many requests. Try again later.'): Response {
    return Response.json(
        { error: message },
        { status: 429, headers: { 'Retry-After': String(result.retryAfter) } }
    );
}

const SCHEMA = `CREATE TABLE IF NOT EXISTS rate_limits (
    key TEXT PRIMARY KEY,
    window_start INTEGER NOT NULL,
    count INTEGER NOT NULL
)`;

export function tursoRateLimitStore(client: Client): RateLimitStore {
    let ready: Promise<unknown> | null = null;
    const init = () =>
        (ready ??= client.execute(SCHEMA).catch((e) => {
            ready = null;
            throw e;
        }));
    return {
        hit: async (key, windowStart) => {
            await init();
            // One atomic statement: a new window resets the count, the same window adds one.
            const rs = await client.execute({
                sql: `INSERT INTO rate_limits (key, window_start, count) VALUES (?, ?, 1)
                      ON CONFLICT(key) DO UPDATE SET
                        count = CASE WHEN rate_limits.window_start = excluded.window_start THEN rate_limits.count + 1 ELSE 1 END,
                        window_start = excluded.window_start
                      RETURNING count`,
                args: [key, windowStart],
            });
            return Number((rs.rows[0] as Record<string, unknown> | undefined)?.count ?? 1);
        },
    };
}

export function memoryRateLimitStore(): RateLimitStore {
    const counts = new Map<string, { windowStart: number; count: number }>();
    return {
        hit: async (key, windowStart) => {
            const cur = counts.get(key);
            const next = cur && cur.windowStart === windowStart ? { windowStart, count: cur.count + 1 } : { windowStart, count: 1 };
            counts.set(key, next);
            return next.count;
        },
    };
}

let cached: RateLimitStore | null = null;

export function getRateLimitStore(): RateLimitStore {
    if (cached) return cached;
    const url = process.env.TURSO_DATABASE_URL;
    cached = url
        ? tursoRateLimitStore(createClient({ url, authToken: process.env.TURSO_AUTH_TOKEN }))
        : memoryRateLimitStore();
    return cached;
}
