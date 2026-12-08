'use client';

import { useState } from 'react';
import { AlertTriangle, CheckCircle2, ChevronDown, Info } from 'lucide-react';
import { money } from '@/lib/format';
import { cn } from '@/lib/utils';
import type { AssetLine, LiabilityLine, ZakatResult } from '@/lib/zakat-data/whole-wealth-types';
import type { Asset } from '@/lib/types';

const STATUS_LABEL: Record<string, { text: string; tone: string }> = {
    calculated: { text: 'Calculated', tone: 'text-success' },
    estimated: { text: 'Estimate', tone: 'text-warning' },
    your_figure: { text: 'Your figure', tone: 'text-muted-foreground' },
    not_zakatable: { text: 'Not Zakatable', tone: 'text-muted-foreground' },
    not_deducted: { text: 'Not deducted', tone: 'text-muted-foreground' },
    not_calculated: { text: 'Needs input', tone: 'text-warning' },
};

/**
 * The Review step when the backend's whole-wealth engine is available:
 * one total in the base currency, what still needs input, and the working
 * behind every line ("why this amount").
 */
export default function WholeWealthReview({
    result,
    assets,
    onSaveRate,
}: {
    result: ZakatResult;
    /** This year's assets, to know each item's currency when a rate is missing. */
    assets: Asset[];
    /** Save the user's own rate: base-currency value of one unit of `code`. */
    onSaveRate: (code: string, value: number) => void;
}) {
    const cur = result.baseCurrency;
    const o = result.outcome;
    const currencyOf = (id: string) => assets.find((a) => a.id === id)?.currency?.toUpperCase();
    const needsRate = new Set(
        result.assets
            .filter((l) => l.status === 'not_calculated' && /exchange rate|can't be converted/i.test(l.reason ?? ''))
            .map((l) => currencyOf(l.id))
            .filter((c): c is string => !!c && c !== cur)
    );

    const headline =
        o.status === 'due'
            ? `Zakat due: ${money(o.zakatDue ?? 0, cur)}`
            : o.status === 'below_nisab'
              ? 'Below Nisab: no Zakat due this year'
              : o.bounds.high === null
                ? `Not final yet: at least ${money(o.bounds.low, cur)}`
                : `Not final yet: between ${money(o.bounds.low, cur)} and ${money(o.bounds.high, cur)}`;

    return (
        <div className="space-y-4">
            <div
                className={cn(
                    'rounded-xl border p-4 space-y-1',
                    o.status === 'incomplete' ? 'border-warning/40 bg-warning/5' : 'border-primary/30 bg-primary/5'
                )}
            >
                <p className="flex items-center gap-2 text-lg font-bold text-foreground">
                    {o.status === 'incomplete' ? (
                        <AlertTriangle size={18} className="text-warning" />
                    ) : (
                        <CheckCircle2 size={18} className="text-success" />
                    )}
                    {headline}
                </p>
                {o.summary && <p className="text-sm text-muted-foreground">{o.summary}</p>}
                {o.includesEstimates && (
                    <p className="text-xs text-muted-foreground">Includes estimates you chose. They’re marked below.</p>
                )}
            </div>

            {result.needsInput.length > 0 && (
                <div className="space-y-2">
                    <p className="text-sm font-semibold text-foreground">Needs something from you</p>
                    <ul className="space-y-2">
                        {result.needsInput.map((n) => (
                            <li key={n.id} className="rounded-lg border border-border px-3 py-2 text-sm">
                                <span className="font-medium text-foreground">{n.name}</span>
                                <span className="block text-muted-foreground">{n.reason}</span>
                            </li>
                        ))}
                    </ul>
                    {[...needsRate].map((code) => (
                        <RateInput key={code} code={code} base={cur} onSave={(v) => onSaveRate(code, v)} />
                    ))}
                </div>
            )}

            <Lines title="What you own" lines={result.assets} currency={cur} />
            {result.liabilities.length > 0 && <Lines title="What you owe" lines={result.liabilities} currency={cur} />}

            <dl className="divide-y divide-border rounded-lg border border-border text-sm">
                <Row label="Zakatable wealth after debts" value={money(result.totals.net, cur)} strong />
                <Row
                    label={`Nisab (${result.nisab.standard.toLowerCase()}, ${result.nisab.grams} g)`}
                    value={result.nisab.threshold !== null ? money(result.nisab.threshold, cur) : 'No price yet'}
                />
                <Row label="Rate" value={`${(result.rate * 100).toFixed(result.rate === 0.025 ? 1 : 3)}%`} />
            </dl>

            <div className="space-y-1 text-xs text-muted-foreground">
                {result.nisab.priceSource && (
                    <p className="flex gap-1.5">
                        <Info size={12} className="mt-0.5 shrink-0" />
                        Metal price: {result.nisab.priceSource}
                        {result.nisab.priceDate ? `, ${result.nisab.priceDate}` : ''}.
                    </p>
                )}
                {result.ratesDate && (
                    <p className="flex gap-1.5">
                        <Info size={12} className="mt-0.5 shrink-0" />
                        Exchange rates for {result.ratesDate}, from official sources where there is one.
                    </p>
                )}
                {result.warnings.map((w) => (
                    <p key={w} className="flex gap-1.5 text-foreground">
                        <AlertTriangle size={12} className="mt-0.5 shrink-0 text-warning" />
                        {w}
                    </p>
                ))}
            </div>
        </div>
    );
}

function Row({ label, value, strong }: { label: string; value: string; strong?: boolean }) {
    return (
        <div className="flex justify-between gap-3 px-3 py-2.5">
            <dt className={strong ? 'font-semibold text-foreground' : 'text-muted-foreground'}>{label}</dt>
            <dd className={cn('tabular-nums text-foreground', strong && 'font-semibold')}>{value}</dd>
        </div>
    );
}

function Lines({ title, lines, currency }: { title: string; lines: (AssetLine | LiabilityLine)[]; currency: string }) {
    const [open, setOpen] = useState<string | null>(null);
    if (!lines.length) return null;
    return (
        <div className="space-y-1.5">
            <p className="text-sm font-semibold text-foreground">{title}</p>
            <ul className="divide-y divide-border rounded-lg border border-border">
                {lines.map((l) => {
                    const amount = 'zakatable' in l ? l.zakatable : l.deducted;
                    const label = STATUS_LABEL[l.status] ?? { text: l.status, tone: 'text-muted-foreground' };
                    const isOpen = open === l.id;
                    return (
                        <li key={l.id}>
                            <button
                                type="button"
                                onClick={() => setOpen(isOpen ? null : l.id)}
                                aria-expanded={isOpen}
                                className="w-full flex items-center gap-3 px-3 py-2.5 text-left text-sm hover:bg-secondary/40"
                            >
                                <span className="flex-1 min-w-0">
                                    <span className="block truncate text-foreground">{l.name}</span>
                                    <span className={cn('text-xs', label.tone)}>{label.text}</span>
                                </span>
                                <span className="tabular-nums text-foreground">{amount !== null ? money(amount, currency) : '—'}</span>
                                <ChevronDown size={15} className={cn('text-muted-foreground transition-transform', isOpen && 'rotate-180')} />
                            </button>
                            {isOpen && (
                                <div className="px-3 pb-3 space-y-1 text-xs text-muted-foreground">
                                    <p className="font-medium text-foreground">Why this amount</p>
                                    {l.steps.map((s, i) => (
                                        <p key={i}>{s}</p>
                                    ))}
                                    {l.reason && <p className="text-foreground">{l.reason}</p>}
                                </div>
                            )}
                        </li>
                    );
                })}
            </ul>
        </div>
    );
}

export function RateInput({ code, base, onSave }: { code: string; base: string; onSave: (v: number) => void }) {
    const [value, setValue] = useState('');
    const n = Number(value);
    const ok = value.trim() !== '' && Number.isFinite(n) && n > 0;
    return (
        <div className="flex flex-wrap items-center gap-2 rounded-lg border border-border bg-card px-3 py-2 text-sm">
            <label htmlFor={`rate-${code}`} className="text-foreground">
                1 {code} =
            </label>
            <input
                id={`rate-${code}`}
                type="number"
                inputMode="decimal"
                step="any"
                min={0}
                value={value}
                onChange={(e) => setValue(e.target.value)}
                className="w-28 px-2 py-1.5 rounded-md bg-background border border-border text-foreground outline-none focus:ring-2 focus:ring-ring/40"
            />
            <span className="text-foreground">{base}</span>
            <button
                type="button"
                disabled={!ok}
                onClick={() => onSave(n)}
                className="rounded-md bg-primary px-3 py-1.5 font-semibold text-primary-foreground hover:bg-primary/90 disabled:opacity-50"
            >
                Use this rate
            </button>
            <span className="basis-full text-xs text-muted-foreground">The rate you’d get, or got, when converting. Saved in Settings.</span>
        </div>
    );
}
