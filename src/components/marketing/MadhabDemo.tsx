'use client';

import { useMemo, useState } from 'react';
import { Check, Minus } from 'lucide-react';
import type { Madhab } from '@/lib/types';
import { MADHABS, MADHAB_LIABILITIES, madhabResult } from './sample-data';
import { SampleTag, Segmented, usd } from './ui';
import { cn } from '@/lib/utils';

/** Pick a madhab and watch the same sample portfolio's Zakat change. */
export function MadhabDemo() {
    const [madhab, setMadhab] = useState<Madhab>('Hanafi');
    const all = useMemo(() => Object.fromEntries(MADHABS.map((m) => [m.key, madhabResult(m.key)])), []);
    const { summary, lines } = all[madhab];
    const meta = MADHABS.find((m) => m.key === madhab)!;
    const mortgage = MADHAB_LIABILITIES.find((l) => l.id === 'm-mortgage')!;
    const card = MADHAB_LIABILITIES.find((l) => l.id === 'm-card')!;
    const hanafi = madhab === 'Hanafi';

    return (
        <div className="rounded-2xl border border-border bg-card p-4 sm:p-6">
            <div className="flex flex-wrap items-center justify-between gap-3">
                <Segmented
                    label="Madhab"
                    value={madhab}
                    onChange={setMadhab}
                    options={MADHABS.map((m) => ({ value: m.key, label: m.label }))}
                    className="max-w-full overflow-x-auto"
                />
                <SampleTag />
            </div>

            <p className="mt-4 min-h-[3rem] rounded-xl bg-primary-soft px-4 py-3 text-[14.5px] text-foreground" aria-live="polite">
                <span className="font-semibold">{meta.label}:</span> {meta.why}
            </p>

            <div className="mt-5 grid gap-6 md:grid-cols-[1.35fr_1fr]">
                <div>
                    <p className="text-label font-semibold uppercase text-muted-foreground">What you own</p>
                    <ul className="mt-2 divide-y divide-border">
                        {lines.map((l) => {
                            const counted = l.counted > 0;
                            return (
                                <li key={l.id} className="flex items-start justify-between gap-3 py-3">
                                    <div className="min-w-0">
                                        <p className="text-sm font-medium text-foreground">{l.name}</p>
                                        <p className={cn('mt-0.5 inline-flex items-center gap-1 text-[12.5px]', counted ? 'text-primary' : 'text-muted-foreground')}>
                                            {counted ? <Check className="size-3.5" strokeWidth={2} aria-hidden /> : <Minus className="size-3.5" strokeWidth={2} aria-hidden />}
                                            {counted ? 'Counted' : 'Exempt for this madhab'}
                                        </p>
                                    </div>
                                    <p className={cn('shrink-0 text-sm tabular', counted ? 'text-foreground' : 'text-muted-foreground line-through decoration-1')}>
                                        {usd(l.value)}
                                    </p>
                                </li>
                            );
                        })}
                    </ul>
                    <p className="mt-4 text-label font-semibold uppercase text-muted-foreground">What you owe</p>
                    <ul className="mt-2 divide-y divide-border">
                        <li className="flex items-start justify-between gap-3 py-3">
                            <div>
                                <p className="text-sm font-medium text-foreground">
                                    {mortgage.name} · {usd(mortgage.monthlyPayment)}/month
                                </p>
                                <p className="mt-0.5 text-[12.5px] text-muted-foreground">
                                    {hanafi ? 'A year of payments is deducted' : 'Not due now, so not deducted'}
                                </p>
                            </div>
                            <p className="shrink-0 text-sm tabular text-foreground">{hanafi ? `−${usd(mortgage.monthlyPayment * 12)}` : usd(0)}</p>
                        </li>
                        <li className="flex items-start justify-between gap-3 py-3">
                            <div>
                                <p className="text-sm font-medium text-foreground">{card.name}</p>
                                <p className="mt-0.5 text-[12.5px] text-muted-foreground">Due now, so deducted in every madhab</p>
                            </div>
                            <p className="shrink-0 text-sm tabular text-foreground">−{usd(card.totalAmount)}</p>
                        </li>
                    </ul>
                </div>

                <div className="flex flex-col justify-between rounded-xl border border-border p-5">
                    <div>
                        <p className="text-sm text-muted-foreground">Zakat due · {meta.label}</p>
                        <p className="mt-1 font-display text-figure tabular text-foreground">{usd(summary.zakatDue, true)}</p>
                        <dl className="mt-4 grid gap-1.5 text-[13px]">
                            <div className="flex justify-between gap-3">
                                <dt className="text-muted-foreground">Counted wealth</dt>
                                <dd className="font-semibold tabular text-foreground">{usd(summary.totalNetZakatableAssets)}</dd>
                            </div>
                            <div className="flex justify-between gap-3">
                                <dt className="text-muted-foreground">Debts deducted</dt>
                                <dd className="font-semibold tabular text-foreground">−{usd(summary.liabilityDeduction)}</dd>
                            </div>
                            <div className="flex justify-between gap-3">
                                <dt className="text-muted-foreground">Nisab (gold)</dt>
                                <dd className="font-semibold tabular text-foreground">{usd(summary.nisabThreshold)}</dd>
                            </div>
                        </dl>
                    </div>
                    <ul className="mt-5 grid grid-cols-2 gap-2" aria-label="Zakat due in each madhab">
                        {MADHABS.map((m) => (
                            <li
                                key={m.key}
                                className={cn(
                                    'rounded-lg border px-2.5 py-2 text-[12.5px]',
                                    m.key === madhab ? 'border-primary bg-primary-soft' : 'border-border'
                                )}
                            >
                                <span className="block text-muted-foreground">{m.label}</span>
                                <span className="font-semibold tabular text-foreground">{usd(all[m.key].summary.zakatDue, true)}</span>
                            </li>
                        ))}
                    </ul>
                </div>
            </div>
            <p className="mt-5 text-[12.5px] leading-relaxed text-muted-foreground">
                In this example the Shafi&rsquo;i, Maliki and Hanbali figures match; the schools also differ on details not shown here. Every rule
                can be changed on its own in Settings, if you follow a particular scholar.
            </p>
        </div>
    );
}
