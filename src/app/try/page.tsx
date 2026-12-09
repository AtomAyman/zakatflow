'use client';

import { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { signIn } from 'next-auth/react';
import { ArrowRight, Lock } from 'lucide-react';
import Logo from '@/components/Logo';
import Explain from '@/components/flow/Explain';
import ChoiceCard from '@/components/flow/ChoiceCard';
import { BRAND } from '@/lib/brand';
import { CURRENCIES, DEFAULT_PRICES, metalPricesKnown, type CalcBasis, type NisabStandard, type PriceData } from '@/lib/types';
import { EXPLAIN } from '@/lib/onboarding';
import { money } from '@/lib/format';
import { tryCalculate, type TryInput } from '@/lib/try-calculator';

const FIELDS: { key: keyof TryInput; label: string; hint: string }[] = [
    { key: 'cash', label: 'Cash and bank accounts', hint: 'Chequing, savings, cash at home, money in apps' },
    { key: 'goldSilver', label: 'Gold and silver', hint: 'What it would sell for today' },
    { key: 'shortTerm', label: 'Investments you plan to sell within the year', hint: 'Counted in full' },
    { key: 'longTerm', label: 'Investments you hold long term', hint: 'Shares, ETFs and funds you’re keeping' },
    { key: 'business', label: 'Goods you hold to sell', hint: 'Business stock, at resale value' },
    { key: 'owedToYou', label: 'Money owed to you', hint: 'Loans you expect to get back' },
    { key: 'debtsDue', label: 'Debts and bills due now', hint: 'Credit card balance, bills, money due this month' },
];

/** Public, no sign-in, nothing stored or sent: the figures stay in this page. */
export default function TryPage() {
    const [prices, setPrices] = useState<PriceData | null>(null);
    const [pricesFailed, setPricesFailed] = useState(false);
    const [currency, setCurrency] = useState('USD');
    const [nisabStandard, setNisab] = useState<NisabStandard>('Silver');
    const [calculationBasis, setBasis] = useState<CalcBasis>('Hijri');
    const [values, setValues] = useState<Record<string, string>>({});

    useEffect(() => {
        fetch('/api/prices')
            .then((r) => r.json())
            .then((j) => {
                const p = j?.data ? { ...DEFAULT_PRICES, ...j.data } : null;
                // No live gold or silver price: say so, never work out Nisab from a guess.
                if (metalPricesKnown(p)) setPrices(p);
                else setPricesFailed(true);
            })
            .catch(() => setPricesFailed(true));
    }, []);

    const missingRate = currency !== 'USD' && !(prices?.exchangeRates?.[currency] && prices.exchangeRates[currency] > 0);
    const num = (k: keyof TryInput) => Number(values[k as string] || 0);
    const result = useMemo(() => {
        if (!prices || missingRate) return null;
        return tryCalculate(
            {
                currency,
                nisabStandard,
                calculationBasis,
                cash: num('cash'),
                goldSilver: num('goldSilver'),
                shortTerm: num('shortTerm'),
                longTerm: num('longTerm'),
                business: num('business'),
                owedToYou: num('owedToYou'),
                debtsDue: num('debtsDue'),
            },
            prices
        );
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [prices, missingRate, currency, nisabStandard, calculationBasis, values]);

    const anyEntered = Object.values(values).some((v) => Number(v) > 0);

    return (
        <div className="min-h-screen bg-surface">
            <header className="flex items-center justify-between px-4 sm:px-8 py-4">
                <Link href="/" className="flex items-center gap-2">
                    <Logo size={28} />
                    <span className="font-semibold text-foreground">{BRAND.name}</span>
                </Link>
                <button
                    onClick={() => signIn('google', { callbackUrl: '/dashboard' })}
                    className="text-sm font-medium text-primary hover:underline underline-offset-4"
                >
                    Sign in
                </button>
            </header>

            <main className="px-4 sm:px-8 pb-40 lg:pb-12">
                <div className="mx-auto max-w-5xl grid gap-6 lg:grid-cols-[1fr_360px]">
                    <div className="space-y-6">
                        <div className="space-y-1.5">
                            <h1 className="font-display text-[2.25rem] sm:text-[2.75rem] leading-[1.05] text-foreground">Work out your Zakat</h1>
                            <p className="text-muted-foreground">A quick estimate. Nothing you type leaves this page.</p>
                        </div>

                        <div className="grid gap-4 sm:grid-cols-3">
                            <label className="block space-y-1.5">
                                <span className="text-sm font-medium text-foreground">Currency</span>
                                <select
                                    value={currency}
                                    onChange={(e) => setCurrency(e.target.value)}
                                    className="field w-full"
                                >
                                    {CURRENCIES.map((c) => (
                                        <option key={c}>{c}</option>
                                    ))}
                                </select>
                            </label>
                            <div className="space-y-1.5 sm:col-span-2">
                                <span className="text-sm font-medium text-foreground">Nisab</span>
                                <div role="radiogroup" className="grid grid-cols-2 gap-2">
                                    <ChoiceCard title="Silver" selected={nisabStandard === 'Silver'} onSelect={() => setNisab('Silver')} />
                                    <ChoiceCard title="Gold" selected={nisabStandard === 'Gold'} onSelect={() => setNisab('Gold')} />
                                </div>
                            </div>
                        </div>
                        <Explain label="What is Nisab?">{EXPLAIN.nisab}</Explain>

                        <div className="space-y-1.5">
                            <span className="text-sm font-medium text-foreground">Your Zakat year</span>
                            <div role="radiogroup" className="grid grid-cols-2 gap-2">
                                <ChoiceCard title="Hijri (2.5%)" selected={calculationBasis === 'Hijri'} onSelect={() => setBasis('Hijri')} />
                                <ChoiceCard
                                    title="Gregorian (2.577%)"
                                    selected={calculationBasis === 'Gregorian'}
                                    onSelect={() => setBasis('Gregorian')}
                                />
                            </div>
                        </div>

                        <div className="grid gap-3">
                            {FIELDS.map((f) => (
                                <label key={f.key} className="flex flex-col sm:flex-row sm:items-center gap-2 rounded-xl border border-border bg-card p-3">
                                    <span className="flex-1">
                                        <span className="block text-sm font-medium text-foreground">{f.label}</span>
                                        <span className="block text-xs text-muted-foreground">{f.hint}</span>
                                    </span>
                                    <input
                                        type="number"
                                        inputMode="decimal"
                                        min={0}
                                        placeholder="0"
                                        value={values[f.key] ?? ''}
                                        onChange={(e) => setValues((v) => ({ ...v, [f.key]: e.target.value }))}
                                        className="field sm:w-40 text-right tabular-nums"
                                    />
                                </label>
                            ))}
                        </div>
                    </div>

                    {/* Result: a sticky card on desktop, a bottom sheet on phones */}
                    <aside className="fixed inset-x-0 bottom-0 z-30 lg:static lg:z-auto">
                        <div className="lg:sticky lg:top-6 border-t lg:border border-border bg-card lg:rounded-xl p-4 sm:p-5 space-y-3 shadow-overlay lg:shadow-none">
                            {pricesFailed ? (
                                <p className="text-sm text-muted-foreground">
                                    Today’s gold and silver prices couldn’t be loaded, so Nisab can’t be worked out right now. Reload the
                                    page in a few minutes to try again.
                                </p>
                            ) : !prices ? (
                                <p className="text-sm text-muted-foreground">Loading today’s gold and silver prices…</p>
                            ) : missingRate ? (
                                <p className="text-sm text-foreground">
                                    We don’t have today’s rate for {currency}. Pick USD, or sign in to enter your own rate.
                                </p>
                            ) : result && anyEntered ? (
                                <>
                                    <p className="text-xs font-medium text-muted-foreground">Your Zakat</p>
                                    {result.aboveNisab ? (
                                        <p className="text-3xl font-bold tabular-nums text-foreground">
                                            {money(result.zakatExact, currency, { cents: true })}
                                            {result.longTermUpTo > 0 && (
                                                <span className="block text-sm font-medium text-muted-foreground">
                                                    plus up to {money(result.longTermUpTo, currency)} for long-term investments
                                                </span>
                                            )}
                                        </p>
                                    ) : result.mayBeAboveNisab ? (
                                        <p className="text-lg font-semibold text-foreground">
                                            Up to {money(result.longTermUpTo, currency)}, depending on your long-term investments
                                        </p>
                                    ) : (
                                        <p className="text-lg font-semibold text-foreground">No Zakat due. You’re below Nisab.</p>
                                    )}
                                    <p className="text-xs text-muted-foreground">
                                        Nisab today: {money(result.nisab, currency)} ({nisabStandard.toLowerCase()}).
                                    </p>
                                    {result.longTermUpTo > 0 && (
                                        <p className="text-xs text-muted-foreground">
                                            Long-term shares count only for the part of each company that is cash, money owed to it and stock
                                            for sale. Sign in and we’ll work that out from each company’s filings.
                                        </p>
                                    )}
                                </>
                            ) : (
                                <p className="text-sm text-muted-foreground">Enter what you own to see your Zakat.</p>
                            )}
                            <button
                                onClick={() => signIn('google', { callbackUrl: '/dashboard' })}
                                className="w-full inline-flex items-center justify-center gap-2 rounded-xl bg-primary px-4 py-3 text-sm font-semibold text-primary-foreground hover:bg-primary/90"
                            >
                                Save it and get the exact figure <ArrowRight size={16} />
                            </button>
                            <p className="flex gap-1.5 text-[11px] text-muted-foreground">
                                <Lock size={12} className="mt-0.5 shrink-0" /> Signing in saves your figures to a sheet in your own Google
                                Drive.
                            </p>
                        </div>
                    </aside>
                </div>
            </main>
        </div>
    );
}
