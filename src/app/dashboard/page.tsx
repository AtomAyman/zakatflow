'use client';

import { useMemo } from 'react';
import Link from 'next/link';
import { History, Plus } from 'lucide-react';
import { useZakatStore } from '@/lib/store';
import ZakatPaymentCard from '@/components/donations/ZakatPaymentCard';
import ZakatYearCard from '@/components/flow/ZakatYearCard';
import ModuleSlot from '@/components/flow/ModuleSlot';
import YearSelector from '@/components/YearSelector';
import WealthChart from '@/components/dashboard/WealthChart';
import HawlRing from '@/components/dashboard/HawlRing';
import NisabDropCard from '@/components/dashboard/NisabDropCard';
import FolioFacts from '@/components/dashboard/FolioFacts';
import { wealthFlow } from '@/lib/wealth-flow';
import { gregorianToHijri } from '@/lib/hijri-calendar';

const MADHAB_LABEL: Record<string, string> = { Hanafi: 'Hanafi', Shafi: "Shafi'i", Maliki: 'Maliki', Hanbali: 'Hanbali' };

export default function DashboardPage() {
    const { dashboard, settings, prices, history, loadStatus, selectedYear, getAssetsForYear } = useZakatStore();
    const isLoading = loadStatus !== 'ready';
    const yearAssets = getAssetsForYear(selectedYear);
    const flow = useMemo(() => wealthFlow(yearAssets, settings, prices, dashboard), [yearAssets, settings, prices, dashboard]);
    const hijriYear = useMemo(() => gregorianToHijri(new Date()).year, []);
    const lastYear = useMemo(
        () => history.filter((h) => h.year < selectedYear).sort((a, b) => b.year.localeCompare(a.year))[0],
        [history, selectedYear]
    );

    const formatCurrency = (n: number) =>
        new Intl.NumberFormat('en-US', {
            style: 'currency',
            currency: settings.baseCurrency || 'USD',
            maximumFractionDigits: 0,
        }).format(n);

    if (isLoading) return <OverviewSkeleton />;

    return (
        <div className="mx-auto max-w-[1080px] space-y-6 sm:space-y-8 pb-10">
            {/* Header: this year's folio */}
            <header className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
                <div>
                    <p className="text-label uppercase font-semibold text-brass-ink">This year&rsquo;s folio</p>
                    <h1 className="mt-1 font-display text-[2.5rem] sm:text-h1 leading-none text-foreground">
                        {selectedYear} <span className="text-muted-foreground">· {hijriYear} AH</span>
                    </h1>
                    <p className="mt-2 text-sm text-muted-foreground">
                        {settings.preset ? 'Following your chosen scholars' : `${MADHAB_LABEL[settings.madhab] ?? settings.madhab} madhab`} ·{' '}
                        {settings.nisabStandard} nisab · {settings.calculationBasis === 'Gregorian' ? 'Solar year, 2.577%' : 'Hijri year, 2.5%'}
                    </p>
                </div>
                <div className="flex items-center gap-2">
                    <YearSelector showCopyPrompt={false} />
                    <Link
                        href="/dashboard/assets"
                        className="inline-flex h-10 items-center justify-center gap-2 rounded-[10px] bg-primary px-4 text-sm font-semibold text-primary-foreground hover:bg-primary-hover transition-colors duration-[var(--duration-fast)]"
                    >
                        <Plus size={16} strokeWidth={2} />
                        Add asset
                    </Link>
                </div>
            </header>

            {/* Top row: Zakat due · Zakat date · nisab, debts, last year */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {dashboard.zakatDue > 0 ? (
                    <ZakatPaymentCard linkToLedger />
                ) : (
                    <div className="rounded-2xl border border-border bg-card p-4 sm:p-6">
                        <p className="text-label uppercase font-semibold text-muted-foreground">Zakat due</p>
                        <p className="mt-2 font-display text-[2.5rem] leading-none text-foreground tabular-nums">
                            {dashboard.pricesMissing && yearAssets.length > 0 ? '—' : formatCurrency(0)}
                        </p>
                        <p className="mt-3 text-sm text-muted-foreground">
                            {dashboard.pricesMissing && yearAssets.length > 0
                                ? 'Today’s gold and silver prices couldn’t be loaded, so we can’t tell yet whether you’re above Nisab. Reload in a few minutes.'
                                : yearAssets.length === 0
                                ? 'Add what you own and we’ll work out what’s due.'
                                : `Your zakatable wealth (${formatCurrency(dashboard.netZakatableWealth)}) is below nisab, so no Zakat is due this year.`}
                        </p>
                    </div>
                )}
                <HawlRing anniversaryHijri={settings.anniversaryHijri} />
                <div className="md:col-span-2 lg:col-span-1">
                    <FolioFacts dashboard={dashboard} settings={settings} prices={prices} lastYear={lastYear} format={formatCurrency} />
                </div>
            </div>

            {(dashboard.pendingHoldings?.length ?? 0) > 0 && (
                <p className="rounded-[10px] border border-warning/40 bg-brass-soft px-4 py-3 text-sm text-foreground">
                    <strong className="font-semibold">At least this much.</strong> {dashboard.pendingHoldings.length} holding
                    {dashboard.pendingHoldings.length === 1 ? ' needs' : 's need'} a figure before the total is final.{' '}
                    <Link href="/dashboard/zakat" className="font-semibold text-primary hover:text-primary-hover">Review</Link>
                </p>
            )}

            {/* Report a drop below the Nisab during the Zakat year (moves or pauses the Zakat date) */}
            <NisabDropCard />

            {/* Where this year's Zakat stands, and the next step */}
            <ZakatYearCard />

            {/* Where your wealth goes */}
            <WealthChart flow={flow} format={formatCurrency} />

            {/* Companion apps (Wasiyyah in V2); empty while every module is off */}
            <ModuleSlot slot="overview" />

            <div className="grid grid-cols-1 lg:grid-cols-[1.4fr_1fr] gap-4 items-start">
                    {/* Calculation summary */}
                    <section className="rounded-2xl border border-border bg-card text-card-foreground p-4 sm:p-6" aria-labelledby="working-title">
                        <h2 id="working-title" className="font-display text-h3 sm:text-[1.625rem] text-foreground">The working</h2>
                        <p className="mt-1 mb-5 text-sm text-muted-foreground">How we got from what you own to what you owe.</p>
                        <div className="space-y-4 text-sm tabular">
                            <div className="flex justify-between items-center pb-2 border-b border-border/50">
                                <span className="text-muted-foreground">Total assets</span>
                                <span className="font-semibold text-foreground">{formatCurrency(dashboard.totalGrossAssets)}</span>
                            </div>
                            <div className="flex justify-between items-center pb-2 border-b border-border/50">
                                <span className="text-muted-foreground">Exempt</span>
                                <span className="font-semibold text-muted-foreground">−{formatCurrency(dashboard.totalDeductions)}</span>
                            </div>
                            <div className="flex justify-between items-center pb-2 border-b border-border/50">
                                <span className="text-muted-foreground">Zakatable assets</span>
                                <span className="font-semibold text-foreground">{formatCurrency(dashboard.totalNetZakatableAssets)}</span>
                            </div>
                            <div className="flex justify-between items-center pb-2 border-b border-border/50">
                                <span className="text-muted-foreground">Debts deducted</span>
                                <span className="font-semibold text-muted-foreground">−{formatCurrency(dashboard.liabilityDeduction)}</span>
                            </div>
                            {dashboard.interestToGiveAway > 0 && (
                                <div className="flex justify-between items-center pb-2 border-b border-border/50">
                                    <span className="text-muted-foreground">Interest to give away (not your wealth)</span>
                                    <span className="font-semibold text-muted-foreground">−{formatCurrency(dashboard.interestToGiveAway)}</span>
                                </div>
                            )}
                            <div className="flex justify-between items-center pt-2">
                                <span className="font-medium text-foreground">Zakatable wealth</span>
                                <span className="font-bold text-foreground text-base">{formatCurrency(dashboard.netZakatableWealth)}</span>
                            </div>
                            <div className="flex justify-between items-center pb-4 border-b border-border/50">
                                <span className="font-medium text-muted-foreground">× Zakat rate</span>
                                <span className="font-bold text-primary">{(dashboard.zakatRate * 100).toFixed(3)}%</span>
                            </div>
                            <div className="flex justify-between items-center pt-2">
                                <span className="font-bold text-foreground text-base tracking-tight">
                                    {dashboard.onBehalf.length > 0 ? 'Your Zakat' : 'Zakat due'}
                                </span>
                                <span className="font-display text-[2rem] leading-none text-primary tabular-nums">{formatCurrency(dashboard.zakatDue)}</span>
                            </div>

                            {/* Retirement approach B: noted now, paid on access */}
                            {dashboard.deferredZakat > 0 && (
                                <div className="flex justify-between items-start gap-3 pt-2">
                                    <span className="text-muted-foreground">
                                        Retirement Zakat, noted
                                        <span className="block text-[11px]">Not included above: paid when you take the money out</span>
                                    </span>
                                    <span className="font-semibold text-muted-foreground">({formatCurrency(dashboard.deferredZakat)})</span>
                                </div>
                            )}

                            {/* Joint accounts: Zakat paid for co-owners, never part of your Nisab */}
                            {dashboard.onBehalf.length > 0 && (
                                <div className="pt-3 mt-1 border-t border-border/50 space-y-2">
                                    <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">Paid for co-owners</p>
                                    {dashboard.onBehalf.map((l) => (
                                        <div key={`${l.coOwnerName}|${l.status}`} className="flex justify-between items-start gap-3">
                                            <span className="text-muted-foreground">
                                                {l.coOwnerName}
                                                <span className="block text-[11px]">
                                                    {l.status === 'Due'
                                                        ? `Zakat on their share (${formatCurrency(l.zakatableValue)})`
                                                        : `Optional: their Zakat isn't confirmed as due`}
                                                </span>
                                            </span>
                                            <span className={`font-semibold ${l.status === 'Due' ? 'text-foreground' : 'text-muted-foreground'}`}>
                                                {l.status === 'Due' ? '' : '('}{formatCurrency(l.amount)}{l.status === 'Due' ? '' : ')'}
                                            </span>
                                        </div>
                                    ))}
                                    <div className="flex justify-between items-center pt-2 border-t border-border/50">
                                        <span className="font-bold text-foreground">Total to pay</span>
                                        <span className="font-display text-[1.75rem] leading-none text-primary tabular-nums">{formatCurrency(dashboard.zakatDue + dashboard.onBehalfZakatDue)}</span>
                                    </div>
                                    {dashboard.onBehalfOptional > 0 && (
                                        <p className="text-[11px] text-muted-foreground">
                                            Amounts in brackets aren&rsquo;t included. Zakat is only due on a co-owner&rsquo;s share if their own wealth reaches Nisab; mark them &ldquo;Yes&rdquo; on the asset once confirmed.
                                        </p>
                                    )}
                                </div>
                            )}
                        </div>
                    </section>
                <div className="rounded-2xl border border-border bg-card p-4 sm:p-6 space-y-3">
                    <p className="text-label uppercase font-semibold text-muted-foreground">Earlier years</p>
                    <p className="text-sm text-muted-foreground">
                        Every year&rsquo;s folio is kept in your sheet, so you can compare and copy last year&rsquo;s numbers forward.
                    </p>
                    <Link
                        href="/dashboard/history"
                        className="inline-flex h-10 items-center gap-2 rounded-[10px] border border-input bg-card px-4 text-sm font-semibold text-foreground hover:bg-accent transition-colors duration-[var(--duration-fast)]"
                    >
                        <History size={16} strokeWidth={1.75} />
                        Open past folios
                    </Link>
                </div>
            </div>
        </div>
    );
}

function OverviewSkeleton() {
    return (
        <div className="mx-auto max-w-[1080px] space-y-6" aria-busy="true" aria-label="Loading your folio">
            <div className="space-y-2">
                <div className="skeleton h-3 w-32" />
                <div className="skeleton h-10 w-64" />
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {[0, 1, 2].map((i) => (
                    <div key={i} className="rounded-2xl border border-border bg-card p-6 space-y-3">
                        <div className="skeleton h-3 w-24" />
                        <div className="skeleton h-10 w-40" />
                        <div className="skeleton h-2 w-full" />
                    </div>
                ))}
            </div>
            <div className="rounded-2xl border border-border bg-card p-6">
                <div className="skeleton h-64 w-full" />
            </div>
        </div>
    );
}
