'use client';

import Link from 'next/link';
import { ArrowUpRight } from 'lucide-react';
import { moduleSlotCards, type ModuleSlotId } from '@/lib/modules/registry';

/**
 * Where a companion app (Wasiyyah in V2) shows a card inside the Zakat app.
 * Renders nothing while every module is off, which is the V1 default.
 */
export default function ModuleSlot({ slot }: { slot: ModuleSlotId }) {
    const cards = moduleSlotCards(slot);
    if (!cards.length) return null;
    return (
        <div className="grid gap-3">
            {cards.map((c) => {
                const Icon = c.icon;
                return (
                    <div key={c.id} className="flex flex-col sm:flex-row sm:items-center gap-3 rounded-xl border border-border bg-card p-4">
                        <div className="flex size-10 shrink-0 items-center justify-center rounded-lg bg-highlight/15 text-highlight">
                            <Icon size={20} />
                        </div>
                        <div className="flex-1 min-w-0">
                            <p className="font-semibold text-foreground">{c.title}</p>
                            <p className="text-sm text-muted-foreground">{c.body}</p>
                        </div>
                        <Link
                            href={c.href}
                            {...(c.external ? { target: '_blank', rel: 'noopener noreferrer' } : {})}
                            className="inline-flex items-center justify-center gap-1 rounded-lg border border-border px-3 py-2 text-sm font-medium text-foreground hover:bg-secondary"
                        >
                            {c.cta}
                            {c.external && <ArrowUpRight size={14} />}
                        </Link>
                    </div>
                );
            })}
        </div>
    );
}
