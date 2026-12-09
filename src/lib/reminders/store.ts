import type { SentLog } from './schedule';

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

const REMINDERS = 'zf:reminders';
const OPT_OUTS = 'zf:reminder-optouts';

/**
 * Upstash Redis over its REST API (no client library needed). Vercel's
 * Upstash integration sets KV_REST_API_URL / KV_REST_API_TOKEN; Upstash's own
 * names are accepted too.
 */
export function upstashConfig(env: NodeJS.ProcessEnv = process.env): { url: string; token: string } | null {
    const url = env.KV_REST_API_URL || env.UPSTASH_REDIS_REST_URL;
    const token = env.KV_REST_API_TOKEN || env.UPSTASH_REDIS_REST_TOKEN;
    return url && token ? { url: url.replace(/\/$/, ''), token } : null;
}

export function upstashStore(cfg: { url: string; token: string }, fetchImpl: typeof fetch = fetch): ReminderStore {
    const cmd = async (...args: string[]): Promise<unknown> => {
        const res = await fetchImpl(cfg.url, {
            method: 'POST',
            headers: { Authorization: `Bearer ${cfg.token}`, 'Content-Type': 'application/json' },
            body: JSON.stringify(args),
            cache: 'no-store',
        });
        const body = (await res.json().catch(() => null)) as { result?: unknown; error?: string } | null;
        if (!res.ok || !body || body.error) throw new Error(`Reminder store error: ${body?.error ?? res.status}`);
        return body.result;
    };
    const parse = <T,>(v: unknown): T | null => {
        if (typeof v !== 'string') return null;
        try {
            return JSON.parse(v) as T;
        } catch {
            return null;
        }
    };
    return {
        get: async (email) => parse<ReminderRecord>(await cmd('HGET', REMINDERS, email)),
        put: async (r) => void (await cmd('HSET', REMINDERS, r.email, JSON.stringify(r))),
        remove: async (email) => void (await cmd('HDEL', REMINDERS, email)),
        all: async () => {
            const out: ReminderRecord[] = [];
            let cursor = '0';
            do {
                const [next, flat] = (await cmd('HSCAN', REMINDERS, cursor, 'COUNT', '500')) as [string, string[]];
                for (let i = 1; i < flat.length; i += 2) {
                    const r = parse<ReminderRecord>(flat[i]);
                    if (r) out.push(r);
                }
                cursor = next;
            } while (cursor !== '0');
            return out;
        },
        getOptOut: async (email) => {
            const at = await cmd('HGET', OPT_OUTS, email);
            return typeof at === 'string' ? { email, at } : null;
        },
        setOptOut: async (email, at) => void (await cmd('HSET', OPT_OUTS, email, at)),
        clearOptOut: async (email) => void (await cmd('HDEL', OPT_OUTS, email)),
    };
}

/** In-memory store, for tests and local development without Upstash. */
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

/** The configured store, or null when reminders aren't set up on this deployment. */
export function getReminderStore(): ReminderStore | null {
    const cfg = upstashConfig();
    if (cfg) return upstashStore(cfg);
    if (process.env.NODE_ENV !== 'production') return (devStore ??= memoryStore());
    return null;
}

export const normalizeEmail = (e: string) => e.trim().toLowerCase();
