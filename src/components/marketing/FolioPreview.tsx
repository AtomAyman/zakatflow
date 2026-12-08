'use client';

import { useMemo, useRef, useState, type KeyboardEvent } from 'react';
import { CheckCircle2, HandCoins, RotateCcw } from 'lucide-react';
import { getNextHijriAnniversary } from '@/lib/hijri-calendar';
import { buildFolio, SAMPLE_HIJRI_YEAR } from './sample-data';
import { SampleTag, btn, usd, pct, useMounted } from './ui';
import { cn } from '@/lib/utils';

type Tab = 'overview' | 'payments' | 'years';
const TABS: { id: Tab; label: string }[] = [
    { id: 'overview', label: 'Overview' },
    { id: 'payments', label: 'Payments' },
    { id: 'years', label: 'Past years' },
];

const QUEUE = [
    { to: 'Neighbourhood food bank', amount: 2500, date: '14 Oct' },
    { to: 'A family in need, via the masjid', amount: 2020, date: '2 Nov' },
    { to: 'Student hardship fund', amount: 1800, date: '20 Nov' },
    { to: 'Refugee housing appeal', amount: 2200, date: '6 Dec' },
    { to: 'Orphan sponsorship', amount: 1500, date: '18 Dec' },
    { to: 'Local zakat committee', amount: 1280, date: '28 Dec' },
];

const PAST = [
    { year: 1447, due: 10480 },
    { year: 1446, due: 9960 },
    { year: 1445, due: 8710 },
];

/** The hero's "This year's folio" card: sample figures, fully clickable. */
export function FolioPreview() {
    const folio = useMemo(() => buildFolio(), []);
    const [tab, setTab] = useState<Tab>('overview');
    const [count, setCount] = useState(2);
    const payments = QUEUE.slice(0, count);
    const paid = Math.min(folio.zakat, payments.reduce((s, p) => s + p.amount, 0));
    const remaining = Math.max(0, folio.zakat - paid);
    const done = remaining <= 0.005;
    const share = paid / folio.zakat;

    const mounted = useMounted();
    const hawl = useMemo(() => {
        if (!mounted) return null;
        const n = getNextHijriAnniversary(9, 1);
        return {
            days: n.daysRemaining,
            year: n.hijriDate.year,
            greg: n.gregorianDate.toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' }),
        };
    }, [mounted]);

    const tabRefs = useRef<(HTMLButtonElement | null)[]>([]);
    const onTabKey = (e: KeyboardEvent, i: number) => {
        const d = e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? -1 : 0;
        if (!d) return;
        e.preventDefault();
        const n = (i + d + TABS.length) % TABS.length;
        setTab(TABS[n].id);
        tabRefs.current[n]?.focus();
    };

    return (
        <div className="relative rounded-2xl border border-border bg-card shadow-[0_1px_0_rgb(16_41_43/0.03),0_24px_48px_-24px_rgb(16_41_43/0.18)]">
            <div className="flex items-start justify-between gap-3 px-5 pt-5 sm:px-6 sm:pt-6">
                <div>
                    <p className="text-label font-semibold uppercase text-muted-foreground">
                        Hijri year {SAMPLE_HIJRI_YEAR} · Hanafi
                    </p>
                    <h3 className="mt-1 font-display text-[1.75rem] leading-tight text-foreground">This year&rsquo;s folio</h3>
                </div>
                <SampleTag className="mt-0.5 shrink-0" />
            </div>

            <div role="tablist" aria-label="Folio views" className="mt-4 flex gap-1 border-b border-border px-4 sm:px-5">
                {TABS.map((t, i) => (
                    <button
                        key={t.id}
                        ref={(el) => {
                            tabRefs.current[i] = el;
                        }}
                        role="tab"
                        id={`folio-tab-${t.id}`}
                        aria-selected={tab === t.id}
                        aria-controls={`folio-panel-${t.id}`}
                        tabIndex={tab === t.id ? 0 : -1}
                        onClick={() => setTab(t.id)}
                        onKeyDown={(e) => onTabKey(e, i)}
                        className={cn(
                            '-mb-px border-b-2 px-2 pb-2.5 pt-1 text-sm font-medium transition-colors duration-200 focus-visible:outline-2 focus-visible:outline-ring rounded-t-sm',
                            tab === t.id ? 'border-primary text-foreground' : 'border-transparent text-muted-foreground hover:text-foreground'
                        )}
                    >
                        {t.label}
                    </button>
                ))}
            </div>

            <div
                role="tabpanel"
                id={`folio-panel-${tab}`}
                aria-labelledby={`folio-tab-${tab}`}
                className="px-5 pb-5 pt-5 sm:px-6 sm:pb-6 min-h-[372px]"
            >
                {tab === 'overview' && (
                    <div className="mk-fade grid gap-4">
                        <div className="rounded-xl border border-border p-4">
                            <div className="flex items-center justify-between gap-2">
                                <p className="text-sm text-muted-foreground">Zakat due</p>
                                {done ? (
                                    <span className="inline-flex items-center gap-1 rounded-full border border-success px-2 py-0.5 text-xs font-semibold text-success">
                                        <CheckCircle2 className="size-3.5" strokeWidth={1.75} aria-hidden /> Paid
                                    </span>
                                ) : (
                                    <span className="rounded-full bg-brass-soft px-2 py-0.5 text-xs font-semibold text-brass-ink">
                                        {pct(share, 0)} paid
                                    </span>
                                )}
                            </div>
                            <p className="mt-1 font-display text-figure tabular text-foreground">{usd(folio.zakat, true)}</p>
                            <div
                                className="mt-3 h-2 overflow-hidden rounded-full bg-muted"
                                role="meter"
                                aria-label="Zakat paid so far"
                                aria-valuemin={0}
                                aria-valuemax={Math.round(folio.zakat)}
                                aria-valuenow={Math.round(paid)}
                                aria-valuetext={`${usd(paid, true)} of ${usd(folio.zakat, true)} paid`}
                            >
                                <div className="h-full rounded-full bg-primary transition-[width] duration-200 ease-soft" style={{ width: `${share * 100}%` }} />
                            </div>
                            <div className="mt-2 flex justify-between text-[13px] tabular">
                                <span className="text-muted-foreground">
                                    Paid <span className="font-semibold text-foreground">{usd(paid, true)}</span>
                                </span>
                                <span className="text-muted-foreground">
                                    Remaining <span className="font-semibold text-foreground">{usd(remaining, true)}</span>
                                </span>
                            </div>
                            <div className="mt-4 flex flex-wrap items-center gap-2">
                                {done ? (
                                    <button type="button" className={btn.smallSecondary} onClick={() => setCount(2)}>
                                        <RotateCcw className="size-3.5" strokeWidth={1.75} aria-hidden /> Start over
                                    </button>
                                ) : (
                                    <button type="button" className={btn.smallPrimary} onClick={() => setCount((c) => Math.min(QUEUE.length, c + 1))}>
                                        <HandCoins className="size-3.5" strokeWidth={1.75} aria-hidden /> Mark a payment
                                    </button>
                                )}
                                <span className="text-[12.5px] text-muted-foreground" aria-live="polite">
                                    {done ? 'All paid for this year.' : `Next: ${usd(QUEUE[Math.min(count, QUEUE.length - 1)].amount)} to ${QUEUE[Math.min(count, QUEUE.length - 1)].to.toLowerCase()}`}
                                </span>
                            </div>
                        </div>

                        <div className="grid gap-4 sm:grid-cols-2">
                            <div className="flex items-center gap-3 rounded-xl border border-border p-4">
                                <HawlRing days={hawl?.days ?? null} />
                                <div className="min-w-0">
                                    <p className="text-[13px] text-muted-foreground">Your Zakat date</p>
                                    <p className="font-semibold text-foreground">1 Ramadan {hawl?.year ?? SAMPLE_HIJRI_YEAR}</p>
                                    <p className="text-[12.5px] text-muted-foreground">
                                        {hawl ? `≈ ${hawl.greg} · in ${hawl.days} days` : ' '}
                                    </p>
                                </div>
                            </div>
                            <dl className="grid gap-1.5 rounded-xl border border-border p-4 text-[13px]">
                                <Row k="Zakatable wealth" v={usd(folio.zakatable)} />
                                <Row k="Nisab today (gold)" v={usd(folio.nisab)} />
                                <Row k="Debts deducted" v={usd(folio.debts)} />
                            </dl>
                        </div>
                    </div>
                )}

                {tab === 'payments' && (
                    <div className="mk-fade">
                        <ul className="divide-y divide-border rounded-xl border border-border">
                            {payments.map((p, i) => (
                                <li key={i} className={cn('flex items-center justify-between gap-3 px-4 py-3', i === count - 1 && count > 2 && 'mk-row-in')}>
                                    <div className="min-w-0">
                                        <p className="truncate text-sm font-medium text-foreground">{p.to}</p>
                                        <p className="text-[12.5px] text-muted-foreground">{p.date} · Zakat</p>
                                    </div>
                                    <p className="shrink-0 text-sm font-semibold tabular text-foreground">{usd(p.amount, true)}</p>
                                </li>
                            ))}
                        </ul>
                        <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
                            <p className="text-sm text-muted-foreground tabular">
                                {usd(paid, true)} paid · <span className="text-foreground font-semibold">{usd(remaining, true)}</span> to go
                            </p>
                            {!done ? (
                                <button type="button" className={btn.smallPrimary} onClick={() => setCount((c) => Math.min(QUEUE.length, c + 1))}>
                                    <HandCoins className="size-3.5" strokeWidth={1.75} aria-hidden /> Mark a payment
                                </button>
                            ) : (
                                <button type="button" className={btn.smallSecondary} onClick={() => setCount(2)}>
                                    <RotateCcw className="size-3.5" strokeWidth={1.75} aria-hidden /> Start over
                                </button>
                            )}
                        </div>
                        <p className="mt-3 text-[12.5px] text-muted-foreground">Each payment is a row in the Donations tab of your sheet.</p>
                    </div>
                )}

                {tab === 'years' && (
                    <div className="mk-fade">
                        <ul className="grid gap-3">
                            {[{ year: SAMPLE_HIJRI_YEAR, due: folio.zakat, current: true }, ...PAST].map((y) => (
                                <li key={y.year} className="grid grid-cols-[64px_1fr_auto] items-center gap-3">
                                    <span className="text-sm font-semibold text-foreground tabular">{y.year}</span>
                                    <span className="h-2 overflow-hidden rounded-full bg-muted">
                                        <span
                                            className={cn('block h-full rounded-full', 'current' in y ? 'bg-primary' : 'bg-seq-3')}
                                            style={{ width: `${(y.due / folio.zakat) * 100}%` }}
                                        />
                                    </span>
                                    <span className="text-sm tabular text-foreground">
                                        {usd(y.due)}
                                        <span className="ml-2 text-[12.5px] text-muted-foreground">{'current' in y ? 'this year' : 'paid'}</span>
                                    </span>
                                </li>
                            ))}
                        </ul>
                        <p className="mt-5 rounded-xl bg-primary-soft px-4 py-3 text-[13px] text-foreground">
                            Last year&rsquo;s folio, ready to update. Each finished year is saved to the History tab of your sheet.
                        </p>
                    </div>
                )}
            </div>
        </div>
    );
}

function Row({ k, v }: { k: string; v: string }) {
    return (
        <div className="flex justify-between gap-3">
            <dt className="text-muted-foreground">{k}</dt>
            <dd className="font-semibold tabular text-foreground">{v}</dd>
        </div>
    );
}

/** The Hawl date ring: how much of the lunar year has passed. */
export function HawlRing({ days, size = 56 }: { days: number | null; size?: number }) {
    const r = size / 2 - 4;
    const c = 2 * Math.PI * r;
    const done = days === null ? 0 : Math.max(0, Math.min(1, 1 - days / 354));
    return (
        <div className="relative shrink-0" style={{ width: size, height: size }}>
            <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} aria-hidden>
                <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke="var(--muted)" strokeWidth={4} />
                {days !== null && (
                    <circle
                        cx={size / 2}
                        cy={size / 2}
                        r={r}
                        fill="none"
                        stroke="var(--primary)"
                        strokeWidth={4}
                        strokeLinecap="round"
                        strokeDasharray={`${c * done} ${c}`}
                        transform={`rotate(-90 ${size / 2} ${size / 2})`}
                        className="mk-sweep"
                        style={{ ['--mk-len' as string]: c * done }}
                    />
                )}
            </svg>
            <span className="absolute inset-0 flex flex-col items-center justify-center leading-none">
                <span className="text-[15px] font-semibold tabular text-foreground">{days ?? '–'}</span>
                <span className="text-[10px] text-muted-foreground">days</span>
            </span>
        </div>
    );
}
