'use client';

import Link from 'next/link';
import { ArrowRight, Check } from 'lucide-react';
import { useZakatStore } from '@/lib/store';
import { ZAKAT_STEPS, zakatYearStatus } from '@/lib/zakat-year';
import { useWholeWealth } from '@/lib/zakat-data/use-whole-wealth';
import { money } from '@/lib/format';
import { cn } from '@/lib/utils';

/** Overview card: where this year's Zakat stands and the one next thing to do. */
export default function ZakatYearCard() {
    const { selectedYear, settings, dashboard, donations, history, assets, liabilities } = useZakatStore();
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
    const currency = settings.baseCurrency || 'USD';
    const done = ZAKAT_STEPS.filter((s) => status.steps[s.id] === 'done').length;
    const next = ZAKAT_STEPS.find((s) => s.id === status.current)!;
    const notFinal = !status.finalized && status.finalizeBlockers.length > 0 && status.steps.own === 'done';

    return (
        <div className="rounded-xl border border-border bg-card p-4 sm:p-5 space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center gap-3">
                <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium text-muted-foreground">{selectedYear} Zakat</p>
                    <p className="text-2xl font-bold tabular-nums text-foreground">
                        {status.finalized && status.left <= 0.005
                            ? 'Paid in full'
                            : `${notFinal ? 'At least ' : ''}${money(status.left, currency)} left to pay`}
                    </p>
                    {status.finalizeBlockers.length > 0 && status.steps.own === 'done' && (
                        <p className="text-sm text-warning">{status.finalizeBlockers[0]}</p>
                    )}
                </div>
                <Link
                    href="/dashboard/zakat"
                    className="inline-flex items-center justify-center gap-1.5 rounded-lg bg-primary px-4 py-2.5 text-sm font-semibold text-primary-foreground hover:bg-primary/90"
                >
                    {status.finalized ? 'Open' : `Next: ${next.title}`} <ArrowRight size={16} />
                </Link>
            </div>
            <ol className="flex items-center gap-1.5" aria-label={`${done} of ${ZAKAT_STEPS.length} steps done`}>
                {ZAKAT_STEPS.map((s) => (
                    <li key={s.id} className="flex-1">
                        <div
                            className={cn(
                                'h-1.5 rounded-full',
                                status.steps[s.id] === 'done'
                                    ? 'bg-success'
                                    : status.steps[s.id] === 'blocked'
                                      ? 'bg-warning'
                                      : status.steps[s.id] === 'in_progress'
                                        ? 'bg-primary/50'
                                        : 'bg-secondary'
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
