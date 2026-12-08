'use client';

import { useEffect, useRef, useState } from 'react';
import { useZakatStore } from '@/lib/store';
import { pickerConfigured, pickSharedSheet } from '@/lib/google-picker';
import { Check, ChevronDown, Eye, FolderOpen, UserPlus, Users } from 'lucide-react';

/** "Whose Zakat?": the user, people they manage, and sheets shared with them. */
export default function PersonSwitcher() {
    const { people, person, activeFileId, loadPeople, switchPerson, addPerson, openPickedSheet } = useZakatStore();
    const [open, setOpen] = useState(false);
    const [adding, setAdding] = useState(false);
    const [name, setName] = useState('');
    const [busy, setBusy] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const panel = useRef<HTMLDivElement>(null);

    useEffect(() => {
        loadPeople();
    }, [loadPeople]);

    useEffect(() => {
        if (!open) return;
        const close = (e: MouseEvent) => {
            if (panel.current && !panel.current.contains(e.target as Node)) setOpen(false);
        };
        document.addEventListener('mousedown', close);
        return () => document.removeEventListener('mousedown', close);
    }, [open]);

    const run = async (fn: () => Promise<void>) => {
        setBusy(true);
        setError(null);
        try {
            await fn();
            setOpen(false);
            setAdding(false);
            setName('');
        } catch (e) {
            setError(e instanceof Error ? e.message : 'Something went wrong.');
        } finally {
            setBusy(false);
        }
    };

    const openShared = () => run(async () => {
        const id = await pickSharedSheet();
        if (id) await openPickedSheet(id);
    });

    const label = activeFileId ? person?.name ?? 'Loading…' : 'My Zakat';

    return (
        <div className="relative px-4 pt-4" ref={panel}>
            <button
                type="button"
                onClick={() => setOpen(!open)}
                aria-expanded={open}
                className="w-full flex items-center justify-between gap-2 px-3 py-2.5 rounded-lg border border-border bg-secondary/40 hover:bg-secondary text-sm"
            >
                <span className="flex items-center gap-2 min-w-0">
                    <Users size={16} className="text-muted-foreground flex-shrink-0" />
                    <span className="truncate font-medium text-foreground">{label}</span>
                    {person?.canEdit === false && <Eye size={13} className="text-muted-foreground flex-shrink-0" aria-label="View only" />}
                </span>
                <ChevronDown size={16} className="text-muted-foreground" />
            </button>

            {open && (
                <div className="absolute left-4 right-4 mt-1 z-50 rounded-xl border border-border bg-card shadow-overlay p-1.5 text-sm">
                    <p className="px-2.5 pt-1.5 pb-1 text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">Whose Zakat?</p>
                    <PersonRow label="My Zakat" active={!activeFileId} disabled={busy} onClick={() => run(() => switchPerson(null))} />
                    {people.map((p) => (
                        <PersonRow
                            key={p.fileId}
                            label={p.name}
                            hint={p.kind === 'managed' ? 'Managed by you' : p.canEdit ? 'Shared with you' : 'Shared with you · view only'}
                            active={activeFileId === p.fileId}
                            disabled={busy}
                            onClick={() => run(() => switchPerson(p.fileId))}
                        />
                    ))}

                    <div className="border-t border-border my-1.5" />

                    {adding ? (
                        <form
                            className="p-1.5 space-y-2"
                            onSubmit={(e) => { e.preventDefault(); if (name.trim()) run(() => addPerson(name)); }}
                        >
                            <input
                                autoFocus value={name} onChange={(e) => setName(e.target.value)} maxLength={60}
                                placeholder="Their name, e.g. Mum"
                                className="w-full px-3 py-2 rounded-lg bg-background border border-input text-sm focus:outline-none focus:ring-2 focus:ring-primary/40"
                            />
                            <p className="text-[11px] text-muted-foreground">Creates a separate sheet for them in your Google Drive.</p>
                            <div className="flex gap-2">
                                <button type="submit" disabled={busy || !name.trim()} className="flex-1 py-1.5 rounded-lg bg-primary text-primary-foreground text-xs font-semibold disabled:opacity-50">Add</button>
                                <button type="button" onClick={() => setAdding(false)} className="px-3 py-1.5 rounded-lg border border-border text-xs">Cancel</button>
                            </div>
                        </form>
                    ) : (
                        <button type="button" onClick={() => setAdding(true)} disabled={busy}
                            className="w-full flex items-center gap-2 px-2.5 py-2 rounded-lg hover:bg-secondary text-left">
                            <UserPlus size={15} className="text-muted-foreground" /> Add someone you manage
                        </button>
                    )}

                    {pickerConfigured && (
                        <button type="button" onClick={openShared} disabled={busy}
                            className="w-full flex items-center gap-2 px-2.5 py-2 rounded-lg hover:bg-secondary text-left">
                            <FolderOpen size={15} className="text-muted-foreground" />
                            <span>
                                Open a sheet shared with me
                                <span className="block text-[11px] text-muted-foreground">They share their Zakatfolio sheet with your Google account first.</span>
                            </span>
                        </button>
                    )}

                    {error && <p role="alert" className="px-2.5 py-1.5 text-xs text-destructive">{error}</p>}
                </div>
            )}
        </div>
    );
}

function PersonRow({ label, hint, active, disabled, onClick }: {
    label: string; hint?: string; active: boolean; disabled: boolean; onClick: () => void;
}) {
    return (
        <button type="button" onClick={onClick} disabled={disabled}
            className={`w-full flex items-center justify-between gap-2 px-2.5 py-2 rounded-lg text-left ${active ? 'bg-primary/10 text-primary' : 'hover:bg-secondary'}`}>
            <span className="min-w-0">
                <span className="block truncate font-medium">{label}</span>
                {hint && <span className="block text-[11px] text-muted-foreground">{hint}</span>}
            </span>
            {active && <Check size={15} />}
        </button>
    );
}
