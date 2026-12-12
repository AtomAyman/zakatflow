import type { Settings } from '@/lib/types';

export type ReminderStatus = 'on' | 'off' | 'opted_out' | 'needs_date' | 'unavailable';

/**
 * Tell the server the user's reminder choice and Zakat date. `confirmed` is
 * set only when the user flips the switch themselves, which is what lets them
 * back in after turning reminders off from an email link.
 * Returns null if the request failed; reminders are never worth blocking a save.
 */
export async function syncReminders(settings: Settings, confirmed = false): Promise<ReminderStatus | null> {
    try {
        const res = await fetch('/api/reminders', {
            method: 'PUT',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                optIn: settings.remindersOptIn === true,
                anniversaryHijri: settings.anniversaryHijri,
                confirmed,
            }),
        });
        const body = (await res.json().catch(() => null)) as { status?: ReminderStatus } | null;
        return body?.status ?? null;
    } catch {
        return null;
    }
}

export async function fetchReminderStatus(): Promise<{ status: ReminderStatus; nextDate?: string | null } | null> {
    try {
        const res = await fetch('/api/reminders', { cache: 'no-store' });
        if (!res.ok) return null;
        return (await res.json()) as { status: ReminderStatus; nextDate?: string | null };
    } catch {
        return null;
    }
}
