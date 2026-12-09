'use client';

import { useEffect, useMemo, useState, useSyncExternalStore } from 'react';
import Link from 'next/link';
import { ArrowRight, CheckCircle2, AlertTriangle, Lock, Plus } from 'lucide-react';
import { useZakatStore } from '@/lib/store';
import YearSelector from '@/components/YearSelector';
import Stepper from '@/components/flow/Stepper';
import HoldingLookup from '@/components/flow/HoldingLookup';
import ModuleSlot from '@/components/flow/ModuleSlot';
import Explain from '@/components/flow/Explain';
import ZakatPaymentCard from '@/components/donations/ZakatPaymentCard';
import WholeWealthReview, { RateInput } from '@/components/flow/WholeWealthReview';
import { useWholeWealth } from '@/lib/zakat-data/use-whole-wealth';
import { parseFxRates, serializeFxRates } from '@/lib/zakat-data/adapter';
import type { ZakatResult } from '@/lib/zakat-data/whole-wealth-types';
import { ZAKAT_STEPS, buildHistoryEntry, zakatYearStatus, type ZakatStepId } from '@/lib/zakat-year';
import { parseOwned, suggestedAssetTypes } from '@/lib/onboarding';
import { ASSET_TYPE_LABELS, lookupDate, money } from '@/lib/format';
import type { Asset, AssetType } from '@/lib/types';

// Small per-year confirmations kept in this browser only (no figures).
// Read through useSyncExternalStore so the server render and the browser agree.
const flagListeners = new Set<() => void>();
const memoryFlags = new Map<string, boolean>();

function readFlag(storageKey: string): boolean {
    try {
        return localStorage.getItem(storageKey) === '1';
    } catch {
        // Storage may be blocked; the flag then lasts for this visit only.
        return memoryFlags.get(storageKey) ?? false;
    }
}

function subscribeFlags(cb: () => void) {
    flagListeners.add(cb);
    window.addEventListener('storage', cb);
    return () => {
        flagListeners.delete(cb);
        window.removeEventListener('storage', cb);
    };
}

function useYearFlag(key: string, year: string): [boolean, (v: boolean) => void] {
    const storageKey = `zf:${key}:${year}`;
    const value = useSyncExternalStore(
        subscribeFlags,
        () => readFlag(storageKey),
        () => false
    );
    const update = (v: boolean) => {
        memoryFlags.set(storageKey, v);
        try {
            if (v) localStorage.setItem(storageKey, '1');
            else localStorage.removeItem(storageKey);
        } catch {
            // Kept in memoryFlags instead.
        }
        flagListeners.forEach((l) => l());
    };
    return [value, update];
}

function today() {
    return new Date().toISOString().slice(0, 10);
}

export default function ZakatYearPage() {
    const {
        selectedYear,
        settings,
        dashboard,
        donations,
        history,
        getAssetsForYear,
        getLiabilitiesForYear,
        updateAsset,
        saveHistoryEntry,
        setSettings,
        saveCurrentSettings,
    } = useZakatStore();
    const assets = getAssetsForYear(selectedYear);
    const liabilities = getLiabilitiesForYear(selectedYear);
    const currency = settings.baseCurrency || 'USD';

    const [noDebts, setNoDebts] = useYearFlag('no-debts', selectedYear);
    const [reviewed, setReviewed] = useYearFlag('reviewed', selectedYear);

    // The backend's engine (multi-currency, ranges) when it's published; otherwise the app's own figures.
    const ww = useWholeWealth(selectedYear);
    const engine: ZakatResult | null = ww.state === 'ready' && ww.data?.ok ? ww.data.result : null;
    const saveRate = (code: string, value: number) => {
        const rates = { ...parseFxRates(settings.fxRates), [code]: value };
        setSettings({ ...settings, fxRates: serializeFxRates(rates) });
        void saveCurrentSettings();
    };

    const status = zakatYearStatus({
        year: selectedYear,
        assets,
        liabilities,
        donations,
        history,
        dashboard,
        noDebtsConfirmed: noDebts,
        reviewed,
        engine,
    });

    const [active, setActive] = useState<ZakatStepId>(status.current);
    // Open the right step when the year changes.
    useEffect(() => {
        setActive(status.current);
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [selectedYear]);

    const pending = dashboard.pendingHoldings ?? [];
    const go = (id: ZakatStepId) => {
        setActive(id);
        if (typeof window !== 'undefined') window.scrollTo({ top: 0, behavior: 'smooth' });
    };
    const nextOf = (id: ZakatStepId): ZakatStepId | null => {
        const i = ZAKAT_STEPS.findIndex((s) => s.id === id);
        return ZAKAT_STEPS[i + 1]?.id ?? null;
    };

    return (
        <div className="mx-auto max-w-3xl space-y-6">
            <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-3">
                <div>
                    <h1 className="font-display text-[2.25rem] sm:text-[2.75rem] leading-[1.05] text-foreground">This Year’s Zakat</h1>
                    <p className="text-sm text-muted-foreground">Five steps. Go in order, or jump to any step.</p>
                </div>
                <YearSelector />
            </div>

            <SummaryBar
                due={status.due}
                paid={status.paid}
                left={status.left}
                currency={currency}
                atLeast={!status.finalized && (engine ? engine.outcome.status === 'incomplete' : pending.length > 0)}
            />

            <div className="rounded-xl border border-border bg-card p-2">
                <Stepper
                    items={ZAKAT_STEPS.map((s) => ({ ...s, state: status.steps[s.id] }))}
                    active={active}
                    onSelect={(id) => go(id as ZakatStepId)}
                />
            </div>

            <section className="rounded-xl border border-border bg-card p-4 sm:p-6 space-y-5">
                {active === 'own' && (
                    <OwnStep
                        assets={assets}
                        currency={currency}
                        suggested={suggestedAssetTypes(parseOwned(settings.ownedCategories))}
                    />
                )}
                {active === 'owe' && (
                    <OweStep
                        total={dashboard.totalLiabilities}
                        count={liabilities.length}
                        deduction={dashboard.liabilityDeduction}
                        currency={currency}
                        noDebts={noDebts}
                        setNoDebts={setNoDebts}
                        madhab={settings.madhab}
                    />
                )}
                {active === 'review' && (
                    <ReviewStep
                        currency={currency}
                        year={selectedYear}
                        assets={assets}
                        updateAsset={updateAsset}
                        reviewed={reviewed}
                        setReviewed={setReviewed}
                        finalized={status.finalized}
                        engine={engine}
                        engineState={ww.state}
                        onSaveRate={saveRate}
                    />
                )}
                {active === 'pay' && (
                    <div className="space-y-4">
                        <StepHead title="Pay" sub="Record each payment as you make it. Split one payment across several causes if you like." />
                        {!status.finalized && status.steps.review !== 'done' && (
                            <p className="text-sm text-muted-foreground">
                                You can pay now, but check the Review step first so the amount is right.
                            </p>
                        )}
                        <ZakatPaymentCard linkToLedger />
                    </div>
                )}
                {active === 'finalize' && (
                    <FinalizeStep
                        year={selectedYear}
                        finalized={status.finalized}
                        blockers={status.finalizeBlockers}
                        left={status.left}
                        currency={currency}
                        onFinalize={() => saveHistoryEntry(buildHistoryEntry(selectedYear, dashboard, donations, today(), engine))}
                        onFix={() => go(assets.length ? 'review' : 'own')}
                    />
                )}

                {nextOf(active) && (
                    <div className="pt-2 border-t border-border flex justify-end">
                        <button
                            onClick={() => go(nextOf(active)!)}
                            className="inline-flex items-center gap-1.5 rounded-lg px-3 py-2 text-sm font-medium text-primary hover:bg-primary/10"
                        >
                            Next: {ZAKAT_STEPS.find((s) => s.id === nextOf(active))?.title}
                            <ArrowRight size={15} />
                        </button>
                    </div>
                )}
            </section>
        </div>
    );
}

// ─── Pieces ───────────────────────────────────────────────

function StepHead({ title, sub }: { title: string; sub?: string }) {
    return (
        <div className="space-y-1">
            <h2 className="text-lg font-semibold text-foreground">{title}</h2>
            {sub && <p className="text-sm text-muted-foreground">{sub}</p>}
        </div>
    );
}

function SummaryBar({ due, paid, left, currency, atLeast }: { due: number; paid: number; left: number; currency: string; atLeast: boolean }) {
    return (
        <div className="grid grid-cols-3 gap-2 sm:gap-3">
            {[
                { label: atLeast ? 'Due (at least)' : 'Zakat due', value: due, tone: 'text-foreground' },
                { label: 'Paid', value: paid, tone: 'text-success' },
                { label: 'Left to pay', value: left, tone: left > 0.005 ? 'text-primary' : 'text-muted-foreground' },
            ].map((c) => (
                <div key={c.label} className="rounded-xl border border-border bg-card px-3 py-3 sm:px-4">
                    <p className="text-[11px] sm:text-xs font-medium text-muted-foreground">{c.label}</p>
                    <p className={`mt-1 text-base sm:text-xl font-bold tabular-nums ${c.tone}`}>{money(c.value, currency)}</p>
                </div>
            ))}
        </div>
    );
}

function OwnStep({ assets, currency, suggested }: { assets: Asset[]; currency: string; suggested: AssetType[] }) {
    const dashboard = useZakatStore((s) => s.dashboard);
    const byType = new Map<AssetType, number>();
    for (const b of dashboard.assetBreakdown) byType.set(b.type, (byType.get(b.type) ?? 0) + b.value);
    const have = new Set(assets.map((a) => a.type));
    const missing = [...new Set(suggested)].filter((t) => !have.has(t));

    return (
        <div className="space-y-4">
            <StepHead
                title="What I own"
                sub="Add each account or holding at its value on your Zakat date. Anything you can’t value yet, add with your best figure and update later."
            />
            {assets.length === 0 ? (
                <p className="text-sm text-muted-foreground">Nothing added for this year yet.</p>
            ) : (
                <ul className="divide-y divide-border rounded-lg border border-border">
                    {[...byType.entries()].map(([type, value]) => (
                        <li key={type} className="flex items-center justify-between px-3 py-2.5 text-sm">
                            <span className="text-foreground">{ASSET_TYPE_LABELS[type] ?? type}</span>
                            <span className="tabular-nums text-muted-foreground">{money(value, currency)}</span>
                        </li>
                    ))}
                </ul>
            )}
            {missing.length > 0 && (
                <p className="text-sm text-muted-foreground">
                    You said you have: {missing.map((t) => ASSET_TYPE_LABELS[t]).join(', ')}. Don’t forget to add them.
                </p>
            )}
            <div className="flex flex-wrap gap-2">
                <Link
                    href="/dashboard/assets"
                    className="inline-flex items-center gap-1.5 rounded-lg bg-primary px-4 py-2.5 text-sm font-semibold text-primary-foreground hover:bg-primary/90"
                >
                    <Plus size={16} /> {assets.length ? 'Add or edit' : 'Add what I own'}
                </Link>
                <Link
                    href="/dashboard/import"
                    className="inline-flex items-center gap-1.5 rounded-lg border border-border px-4 py-2.5 text-sm font-medium text-foreground hover:bg-secondary"
                >
                    Import from a statement
                </Link>
            </div>
            <p className="flex gap-2 text-xs text-muted-foreground">
                <Lock size={13} className="mt-0.5 shrink-0" /> Statements are read on your device. Nothing is uploaded.
            </p>
        </div>
    );
}

function OweStep({
    total,
    count,
    deduction,
    currency,
    noDebts,
    setNoDebts,
    madhab,
}: {
    total: number;
    count: number;
    deduction: number;
    currency: string;
    noDebts: boolean;
    setNoDebts: (v: boolean) => void;
    madhab: string;
}) {
    return (
        <div className="space-y-4">
            <StepHead title="What I owe" sub="Debts and bills you have to pay can lower your Zakat." />
            <Explain label="Which debts count?">
                {madhab === 'Hanafi'
                    ? 'In the Hanafi school, debts due within the coming year are deducted, such as bills, credit cards and the next 12 months of a loan or mortgage.'
                    : 'Schools differ. Many deduct only debts that are due now. Your madhab setting decides how much is deducted.'}
            </Explain>
            {count > 0 ? (
                <div className="rounded-lg border border-border px-3 py-3 text-sm space-y-1">
                    <div className="flex justify-between">
                        <span className="text-foreground">{count === 1 ? '1 debt' : `${count} debts`}</span>
                        <span className="tabular-nums text-muted-foreground">{money(total, currency)}</span>
                    </div>
                    <div className="flex justify-between">
                        <span className="text-foreground">Deducted from your Zakat wealth</span>
                        <span className="tabular-nums font-medium text-foreground">{money(deduction, currency)}</span>
                    </div>
                </div>
            ) : noDebts ? (
                <p className="flex items-center gap-2 text-sm text-foreground">
                    <CheckCircle2 size={16} className="text-success" /> You said you have no debts to deduct this year.
                </p>
            ) : null}
            <div className="flex flex-wrap gap-2">
                <Link
                    href="/dashboard/liabilities"
                    className="inline-flex items-center gap-1.5 rounded-lg bg-primary px-4 py-2.5 text-sm font-semibold text-primary-foreground hover:bg-primary/90"
                >
                    <Plus size={16} /> {count ? 'Add or edit debts' : 'Add a debt'}
                </Link>
                {count === 0 && (
                    <button
                        onClick={() => setNoDebts(!noDebts)}
                        className="rounded-lg border border-border px-4 py-2.5 text-sm font-medium text-foreground hover:bg-secondary"
                    >
                        {noDebts ? 'Undo' : 'I have no debts to deduct'}
                    </button>
                )}
            </div>
        </div>
    );
}

function ReviewStep({
    currency,
    year,
    assets,
    updateAsset,
    reviewed,
    setReviewed,
    finalized,
    engine,
    engineState,
    onSaveRate,
}: {
    currency: string;
    year: string;
    assets: Asset[];
    updateAsset: (a: Asset) => void;
    reviewed: boolean;
    setReviewed: (v: boolean) => void;
    finalized: boolean;
    engine: ZakatResult | null;
    engineState: 'loading' | 'ready' | 'unsupported' | 'error';
    onSaveRate: (code: string, value: number) => void;
}) {
    const d = useZakatStore((s) => s.dashboard);
    // Holdings that need a Zakatable figure: the engine's list when it runs, the app's otherwise.
    const pending = engine
        ? engine.assets
              .filter((l) => l.kind === 'Stock' && l.status === 'not_calculated' && !/exchange rate|converted/i.test(l.reason ?? ''))
              .map((l) => {
                  const a = assets.find((x) => x.id === l.id);
                  return { id: l.id, name: l.name, ticker: a?.ticker, value: l.value ?? 0 };
              })
        : (d.pendingHoldings ?? []);
    // Without the backend engine: currencies with no rate count as 0 until the user adds one.
    const missingRates = engine ? [] : (d.missingRates ?? []);
    const baseMissing = missingRates.includes(currency.toUpperCase());
    const pricesMissing = !!d.pricesMissing;
    const blocked =
        pricesMissing || (engine ? engine.outcome.status === 'incomplete' : pending.length > 0 || missingRates.length > 0);
    const estimated = useMemo(
        () => assets.filter((a) => a.type === 'Stock' && a.stockHoldingType === 'Long_Term' && a.zakatMethod === 'Passive_Proxy'),
        [assets]
    );
    const asOf = lookupDate(year);
    const apply = (id: string) => (patch: Partial<Asset>) => {
        const a = assets.find((x) => x.id === id);
        if (a) updateAsset({ ...a, ...patch });
    };

    const rows: { label: string; value: number; strong?: boolean; minus?: boolean }[] = [
        { label: 'Everything you own', value: d.totalGrossAssets },
        { label: 'Not Zakatable (e.g. the part of shares that isn’t, tax on retirement)', value: d.totalDeductions, minus: true },
        { label: 'Debts deducted', value: d.liabilityDeduction, minus: true },
        { label: 'Zakatable wealth', value: d.netZakatableWealth, strong: true },
        ...(pricesMissing
            ? []
            : [{ label: `Nisab (${d.isAboveNisab ? 'you’re above it' : 'you’re below it'})`, value: d.nisabThreshold }]),
    ];

    return (
        <div className="space-y-5">
            <StepHead title="Review" sub="Check the figures before you pay." />

            {pricesMissing && (
                <div className="rounded-xl border border-warning/40 bg-warning/5 p-4">
                    <p className="flex items-start gap-2 text-sm font-medium text-foreground">
                        <AlertTriangle size={16} className="text-warning mt-0.5 shrink-0" />
                        Today’s gold and silver prices couldn’t be loaded, so Nisab and your Zakat can’t be worked out yet. We
                        don’t use an old price instead. Reload the page in a few minutes to try again.
                    </p>
                </div>
            )}

            {pending.length > 0 && (
                <div className="space-y-3 rounded-xl border border-warning/40 bg-warning/5 p-4">
                    <p className="flex items-start gap-2 text-sm font-medium text-foreground">
                        <AlertTriangle size={16} className="text-warning mt-0.5 shrink-0" />
                        {pending.length === 1
                            ? '1 investment needs a Zakatable figure. It counts as zero until you add one, so your Zakat is a minimum for now.'
                            : `${pending.length} investments need a Zakatable figure. They count as zero until you add one, so your Zakat is a minimum for now.`}
                    </p>
                    <Explain label="Why do shares need this?">
                        For shares you hold long term, Zakat is due on the part of the company that is cash, money owed to it and
                        stock for sale. We read that from the company’s own balance sheet, so the figure is exact rather than a rule of thumb.
                    </Explain>
                    {pending.map((p) => (
                        <div key={p.id} className="space-y-2 rounded-lg border border-border bg-card p-3">
                            <div className="flex justify-between gap-2 text-sm">
                                <span className="font-medium text-foreground truncate">
                                    {p.name}
                                    {p.ticker && <span className="text-muted-foreground"> · {p.ticker}</span>}
                                </span>
                                <span className="tabular-nums text-muted-foreground">{money(p.value, currency)}</span>
                            </div>
                            <HoldingLookup compact ticker={p.ticker} asOf={asOf} onApply={apply(p.id)} />
                        </div>
                    ))}
                </div>
            )}

            {missingRates.length > 0 && (
                <div className="space-y-3 rounded-xl border border-warning/40 bg-warning/5 p-4">
                    <p className="flex items-start gap-2 text-sm font-medium text-foreground">
                        <AlertTriangle size={16} className="text-warning mt-0.5 shrink-0" />
                        {baseMissing
                            ? `We don’t have an exchange rate for ${currency.toUpperCase()} yet, so totals in it can’t be worked out. Pick another currency in Settings for now.`
                            : `We don’t have an exchange rate for ${missingRates.join(', ')}. Those amounts count as zero until you add one.`}
                    </p>
                    {!baseMissing &&
                        missingRates.map((code) => (
                            <RateInput key={code} code={code} base={currency.toUpperCase()} onSave={(v) => onSaveRate(code, v)} />
                        ))}
                </div>
            )}

            {pricesMissing ? null : engine ? (
                <WholeWealthReview result={engine} assets={assets} onSaveRate={onSaveRate} />
            ) : (
            <dl className="divide-y divide-border rounded-lg border border-border text-sm">
                {rows.map((r) => (
                    <div key={r.label} className="flex justify-between gap-3 px-3 py-2.5">
                        <dt className={r.strong ? 'font-semibold text-foreground' : 'text-muted-foreground'}>{r.label}</dt>
                        <dd className={`tabular-nums ${r.strong ? 'font-semibold text-foreground' : 'text-foreground'}`}>
                            {r.minus && r.value ? '− ' : ''}
                            {money(r.value, currency)}
                        </dd>
                    </div>
                ))}
                <div className="flex justify-between gap-3 px-3 py-3 bg-primary/5">
                    <dt className="font-semibold text-foreground">
                        Zakat at {(d.zakatRate * 100).toFixed(d.zakatRate === 0.025 ? 1 : 3)}%
                    </dt>
                    <dd className="tabular-nums text-lg font-bold text-primary">{money(d.zakatDue, currency)}</dd>
                </div>
            </dl>
            )}
            {!engine && engineState === 'loading' && (
                <p className="text-xs text-muted-foreground">Checking the figures with the latest exchange rates…</p>
            )}

            {d.onBehalf.length > 0 && (
                <div className="rounded-lg border border-border text-sm">
                    <p className="px-3 pt-2.5 text-sm font-semibold text-foreground">Paid for co-owners</p>
                    {d.onBehalf.map((l) => (
                        <div key={`${l.coOwnerName}|${l.status}`} className="flex justify-between gap-3 px-3 py-2">
                            <span className="text-muted-foreground">
                                {l.coOwnerName}
                                <span className="block text-[11px]">
                                    {l.status === 'Due' ? 'Zakat on their share of joint accounts' : 'Optional: their Zakat isn’t confirmed as due'}
                                </span>
                            </span>
                            <span className={`tabular-nums ${l.status === 'Due' ? 'text-foreground font-medium' : 'text-muted-foreground'}`}>
                                {l.status === 'Due' ? '' : '('}{money(l.amount, currency)}{l.status === 'Due' ? '' : ')'}
                            </span>
                        </div>
                    ))}
                    {d.onBehalfZakatDue > 0 && (
                        <p className="px-3 pb-2.5 text-[11px] text-muted-foreground">Included in what you pay this year; never counted toward your own Nisab.</p>
                    )}
                </div>
            )}

            {d.deferredZakat > 0 && (
                <p className="text-sm text-muted-foreground">
                    Retirement Zakat noted this year: {money(d.deferredZakat, currency)}. Under your setting it’s paid when you take the
                    money out, so it isn’t included above.
                </p>
            )}

            {d.interestToGiveAway > 0 && (
                <p className="text-sm text-muted-foreground">
                    Separately, give away {money(d.interestToGiveAway, currency)} of interest you earned. It isn’t Zakat and isn’t
                    included above.
                </p>
            )}

            {estimated.length > 0 && pending.length === 0 && (
                <p className="text-sm text-muted-foreground">
                    {estimated.length === 1 ? '1 holding uses' : `${estimated.length} holdings use`} the 30% estimate. Open{' '}
                    <Link href="/dashboard/assets" className="text-primary hover:underline underline-offset-4">
                        What I own
                    </Link>{' '}
                    to look them up for an exact figure.
                </p>
            )}

            {!finalized && (
                <button
                    onClick={() => setReviewed(!reviewed)}
                    disabled={blocked}
                    className="inline-flex items-center gap-1.5 rounded-lg bg-primary px-4 py-2.5 text-sm font-semibold text-primary-foreground hover:bg-primary/90 disabled:opacity-50"
                >
                    <CheckCircle2 size={16} /> {reviewed ? 'Reviewed (undo)' : 'These figures look right'}
                </button>
            )}
        </div>
    );
}

function FinalizeStep({
    year,
    finalized,
    blockers,
    left,
    currency,
    onFinalize,
    onFix,
}: {
    year: string;
    finalized: boolean;
    blockers: string[];
    left: number;
    currency: string;
    onFinalize: () => void;
    onFix: () => void;
}) {
    const [confirming, setConfirming] = useState(false);

    if (finalized) {
        return (
            <div className="space-y-4">
                <StepHead title={`${year} is finalized`} sub="Its figures are saved in History and won’t change if prices move." />
                {left > 0.005 && (
                    <p className="text-sm text-foreground">
                        {money(left, currency)} is still to pay. Record payments in the Pay step.
                    </p>
                )}
                <Link href="/dashboard/history" className="inline-flex text-sm font-medium text-primary hover:underline underline-offset-4">
                    See it in History
                </Link>
                <ModuleSlot slot="finalize" />
            </div>
        );
    }

    return (
        <div className="space-y-4">
            <StepHead
                title="Finalize"
                sub={`Save ${year}’s figures to History. Do this on your Zakat date, once the review looks right. You can keep recording payments afterwards.`}
            />
            {blockers.length > 0 ? (
                <div className="space-y-2">
                    {blockers.map((b) => (
                        <p key={b} className="flex items-start gap-2 text-sm text-foreground">
                            <AlertTriangle size={16} className="text-warning mt-0.5 shrink-0" /> {b}
                        </p>
                    ))}
                    <button onClick={onFix} className="text-sm font-medium text-primary hover:underline underline-offset-4">
                        Fix this
                    </button>
                </div>
            ) : confirming ? (
                <div className="flex flex-wrap items-center gap-2">
                    <span className="text-sm text-foreground">Save {year} to History now?</span>
                    <button
                        onClick={() => {
                            onFinalize();
                            setConfirming(false);
                        }}
                        className="rounded-lg bg-primary px-4 py-2 text-sm font-semibold text-primary-foreground hover:bg-primary/90"
                    >
                        Yes, finalize
                    </button>
                    <button onClick={() => setConfirming(false)} className="rounded-lg px-3 py-2 text-sm text-muted-foreground hover:bg-secondary">
                        Cancel
                    </button>
                </div>
            ) : (
                <button
                    onClick={() => setConfirming(true)}
                    className="rounded-lg bg-primary px-4 py-2.5 text-sm font-semibold text-primary-foreground hover:bg-primary/90"
                >
                    Finalize {year}
                </button>
            )}
        </div>
    );
}
