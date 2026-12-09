'use client';

import { CheckCircle2, CircleSlash } from 'lucide-react';
import { metalPricesKnown, type DashboardSummary, type HistoryEntry, type PriceData, type Settings } from '@/lib/types';

/** Nisab, debts deducted and last year: the third card of the top row. */
export default function FolioFacts({
    dashboard,
    settings,
    prices,
    lastYear,
    format,
}: {
    dashboard: DashboardSummary;
    settings: Settings;
    prices: PriceData;
    lastYear?: HistoryEntry;
    format: (n: number) => string;
}) {
    const rows: { label: string; value: string; note?: React.ReactNode }[] = [
        {
            label: 'Nisab',
            value: dashboard.pricesMissing ? '—' : format(dashboard.nisabThreshold),
            note: dashboard.pricesMissing ? 'Waiting for today’s gold and silver prices' : (
                <span className={dashboard.isAboveNisab ? 'inline-flex items-center gap-1 text-success' : 'inline-flex items-center gap-1 text-muted-foreground'}>
                    {dashboard.isAboveNisab ? <CheckCircle2 size={12} strokeWidth={2} /> : <CircleSlash size={12} strokeWidth={2} />}
                    {dashboard.isAboveNisab ? 'Above nisab' : 'Below nisab'} · {settings.nisabStandard === 'Gold' ? '87.48 g gold' : '612.36 g silver'}
                </span>
            ),
        },
        {
            label: 'Debts deducted',
            value: dashboard.liabilityDeduction > 0 ? `−${format(dashboard.liabilityDeduction)}` : format(0),
            note: dashboard.totalLiabilities > dashboard.liabilityDeduction ? `of ${format(dashboard.totalLiabilities)} owed` : undefined,
        },
        {
            label: 'Last year',
            value: lastYear ? format(lastYear.zakatPaid) : '—',
            note: lastYear ? `Zakat for ${lastYear.year}` : 'No earlier folio yet',
        },
    ];
    return (
        <div className="rounded-2xl border border-border bg-card p-4 sm:p-6">
            <dl className="divide-y divide-border">
                {rows.map((r) => (
                    <div key={r.label} className="flex items-start justify-between gap-3 py-3 first:pt-0 last:pb-0">
                        <div>
                            <dt className="text-label uppercase font-semibold text-muted-foreground">{r.label}</dt>
                            {r.note && <dd className="mt-1 text-xs text-muted-foreground">{r.note}</dd>}
                        </div>
                        <dd className="text-base font-semibold text-foreground tabular-nums">{r.value}</dd>
                    </div>
                ))}
            </dl>
            {metalPricesKnown(prices) ? (
                <p className="mt-4 text-[11px] text-muted-foreground tabular-nums">
                    Gold US${prices.goldPerGram.toFixed(2)}/g · Silver US${prices.silverPerGram.toFixed(2)}/g
                    {prices.lastUpdated && (
                        <>
                            {' '}· market price at{' '}
                            {new Date(prices.lastUpdated).toLocaleString([], {
                                day: 'numeric',
                                month: 'short',
                                hour: '2-digit',
                                minute: '2-digit',
                            })}
                        </>
                    )}
                </p>
            ) : (
                <p className="mt-4 text-[11px] text-warning">
                    Today’s gold and silver prices couldn’t be loaded, so Nisab isn’t shown. Reload in a few minutes.
                </p>
            )}
        </div>
    );
}
