'use client';

import { useEffect, useState } from 'react';
import { BellRing } from 'lucide-react';
import Switch from '@/components/ui/switch';
import { useZakatStore } from '@/lib/store';
import { fetchReminderStatus, type ReminderStatus } from '@/lib/reminders/client';

/** The reminder-email switch in Settings. Only shown on the user's own sheet. */
export default function ReminderSetting() {
    const settings = useZakatStore((s) => s.settings);
    const person = useZakatStore((s) => s.person);
    const setSettings = useZakatStore((s) => s.setSettings);
    const saveCurrentSettings = useZakatStore((s) => s.saveCurrentSettings);
    const [server, setServer] = useState<{ status: ReminderStatus; nextDate?: string | null } | null>(null);
    const [saving, setSaving] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const own = !person || person.kind === 'me';

    useEffect(() => {
        if (own) void fetchReminderStatus().then(setServer);
    }, [own]);

    if (!own) return null;

    const unavailable = server?.status === 'unavailable';
    const on = !unavailable && settings.remindersOptIn === true && server?.status !== 'opted_out';
    const toggle = async (next: boolean) => {
        setSaving(true);
        setError(null);
        setSettings({ ...useZakatStore.getState().settings, remindersOptIn: next });
        try {
            await saveCurrentSettings({ confirmReminders: true });
        } catch {
            setError('Could not save. Please try again.');
        }
        setServer(await fetchReminderStatus());
        setSaving(false);
    };

    let note = 'We keep only your email address and your Zakat date for this, never your figures.';
    if (server?.status === 'unavailable') note = 'Reminder emails aren’t available yet.';
    else if (on && !settings.anniversaryHijri) note = 'Set your Zakat date above so we know when to email you.';
    else if (server?.status === 'on' && server.nextDate) {
        const d = new Date(`${server.nextDate}T00:00:00`).toLocaleDateString(undefined, { day: 'numeric', month: 'long', year: 'numeric' });
        note = `Your next Zakat date is ${d}. ${note}`;
    }

    return (
        <div className="mt-5 border-t border-border pt-5">
            <div className="flex items-center justify-between gap-4">
                <span className="flex gap-3">
                    <BellRing size={18} strokeWidth={1.75} className="mt-0.5 text-muted-foreground shrink-0" />
                    <span>
                        <span className="block text-sm font-semibold text-foreground">
                            Email me 30 days before, 7 days before and on my Zakat date
                        </span>
                        <span className="block text-xs text-muted-foreground mt-0.5">{note}</span>
                        {error && <span className="block text-xs text-destructive mt-1">{error}</span>}
                    </span>
                </span>
                <Switch
                    checked={on}
                    onChange={(v) => !saving && !unavailable && void toggle(v)}
                    disabled={unavailable}
                    label="Email me 30 days before, 7 days before and on my Zakat date"
                />
            </div>
        </div>
    );
}
