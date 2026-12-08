'use client';

import Link from 'next/link';
import { ArrowRight, Check } from 'lucide-react';
import { useZakatStore } from '@/lib/store';
import { ZAKAT_STEPS, zakatYearStatus } from '@/lib/zakat-year';
import { useWholeWealth } from '@/lib/zakat-data/use-whole-wealth';
import { cn } from '@/lib/utils';

/** Overview card: where this year's Zakat stands and the one next thing to do. */
export default function ZakatYearCard() {
    const { selectedYear, dashboard, donations, history, assets, liabilities } = useZakatStore();
    const ww = useWholeWealth(selectedYear);
    const engine = ww.state === 'ready' && ww.data?.ok ? ww.data.result : null;
    const status = zakatYearStatus({
        year: selectedYear,
        assets: assets.filter((a) => a.zakatYear === selectedYear),
        liabilities: liabilities.filter((l) => l.zakatYear === selectedYear),
        donations,
        history,
        dashboard,
        engine,
    });
    const done = ZAKAT_STEPS.filter((s) => status.steps[s.id] === 'done').length;
    const next = ZAKAT_STEPS.find((s) => s.id === status.current)!;

    return (
        <div className="rounded-2xl border border-border bg-card p-4 sm:p-6 space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center gap-3">
                <div className="flex-1 min-w-0">
                    <p className="text-label uppercase font-semibold text-muted-foreground">Your {selectedYear} steps</p>
                    <p className="mt-1 text-sm text-foreground">
                        {status.finalized && status.left <= 0.005
                            ? 'Paid in full and finalized. May Allah accept it.'
                            : status.finalizeBlockers.length > 0 && status.steps.own === 'done'
                              ? status.finalizeBlockers[0]
                              : `${done} of ${ZAKAT_STEPS.length} done. Next: ${next.title.toLowerCase()}.`}
                    </p>
                </div>
                <Link
                    href="/dashboard/zakat"
                    className="inline-flex h-10 items-center justify-center gap-1.5 rounded-[10px] bg-primary px-4 text-sm font-semibold text-primary-foreground hover:bg-primary-hover transition-colors"
                >
                    {status.finalized ? 'Open' : `Continue: ${next.title}`} <ArrowRight size={16} strokeWidth={2} />
                </Link>
            </div>
            <ol className="flex items-center gap-1.5" aria-label={`${done} of ${ZAKAT_STEPS.length} steps done`}>
                {ZAKAT_STEPS.map((s) => (
                    <li key={s.id} className="flex-1">
                        <div
                            className={cn(
                                'h-1.5 rounded-full',
                                status.steps[s.id] === 'done'
                                    ? 'bg-primary'
                                    : status.steps[s.id] === 'blocked'
                                      ? 'bg-warning'
                                      : status.steps[s.id] === 'in_progress'
                                        ? 'bg-primary/40'
                                        : 'bg-muted'
                            )}
                        />
                        <span className="mt-1.5 hidden sm:flex items-center gap-1 text-[11px] text-muted-foreground">
                            {status.steps[s.id] === 'done' && <Check size={11} />}
                            {s.title}
                        </span>
                    </li>
                ))}
            </ol>
        </div>
    );
}
