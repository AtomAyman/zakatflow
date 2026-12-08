'use client';

import { useMemo, useState } from 'react';
import Link from 'next/link';
import { CalendarClock, CheckCircle2, HandCoins } from 'lucide-react';
import { useZakatStore } from '@/lib/store';
import { planProgress, zakatPaidForYear, FREQUENCY_LABELS } from '@/lib/donations';
import PaymentForm from './PaymentForm';
import PlanForm from './PlanForm';

/**
 * After Zakat is calculated: how much is due, paid and left for the selected
 * year, and "pay once or set up a plan?" when something is still owed.
 */
export default function ZakatPaymentCard({ linkToLedger = false }: { linkToLedger?: boolean }) {
    const { dashboard, history, donations, donationPlans, selectedYear, settings } = useZakatStore();
    const [modal, setModal] = useState<'pay' | 'plan' | null>(null);

    const finalized = history.find((h) => h.year === selectedYear);
    const due = finalized ? finalized.zakatPaid : dashboard.zakatDue;
    const paid = useMemo(() => zakatPaidForYear(donations, selectedYear), [donations, selectedYear]);
    const remaining = Math.max(0, Math.round((due - paid) * 100) / 100);
    const today = new Date().toISOString().slice(0, 10);
    const plan = donationPlans.find((p) => p.zakatYear === selectedYear && p.category === 'Zakat' && p.status === 'active');
    const progress = plan ? planProgress(plan, donations, today) : undefined;

    const fmt = (n: number) =>
        new Intl.NumberFormat('en-US', { style: 'currency', currency: settings.baseCurrency || 'USD' }).format(n);

    if (!(due > 0)) return null;

    return (
        <div className="rounded-2xl border border-border bg-card text-card-foreground p-4 sm:p-6 space-y-4">
            <div className="flex items-start justify-between gap-4">
                <div>
                    <p className="text-label uppercase font-semibold text-muted-foreground">Zakat due · {selectedYear}</p>
                    <p className="font-display text-[2.5rem] leading-none text-foreground tabular-nums mt-2">{fmt(due)}</p>
                </div>
                <div className="text-right text-sm">
                    <p className="text-success font-semibold tabular-nums">Paid {fmt(paid)}</p>
                    <p className="text-muted-foreground tabular-nums">Left {fmt(remaining)}</p>
                </div>
            </div>
            <div className="h-2 rounded-full bg-secondary overflow-hidden">
                <div className="h-full bg-success rounded-full" style={{ width: `${Math.min(100, (paid / due) * 100)}%` }} />
            </div>

            {remaining <= 0 ? (
                <p className="flex items-center gap-2 text-sm text-success">
                    <CheckCircle2 size={16} /> Your Zakat for {selectedYear} is fully paid. May Allah accept it.
                </p>
            ) : plan && progress ? (
                <div className="flex flex-wrap items-center justify-between gap-3 text-sm">
                    <p className="flex items-center gap-2 text-muted-foreground">
                        <CalendarClock size={16} />
                        {FREQUENCY_LABELS[plan.frequency]} plan
                        {progress.next && (
                            <>
                                {' '}· next {fmt(progress.next.amount)} on{' '}
                                {new Date(`${progress.next.date}T00:00:00Z`).toLocaleDateString('en-US', { month: 'short', day: 'numeric', timeZone: 'UTC' })}
                            </>
                        )}
                        {progress.overdue > 0 && <span className="text-warning"> · {progress.overdue} overdue</span>}
                    </p>
                    {linkToLedger ? (
                        <Link href="/dashboard/donations" className="font-semibold text-primary hover:text-primary-hover">
                            Open donation ledger →
                        </Link>
                    ) : null}
                </div>
            ) : (
                <div className="space-y-3">
                    <p className="text-sm text-muted-foreground">How would you like to pay?</p>
                    <div className="flex flex-wrap gap-2">
                        <button
                            onClick={() => setModal('pay')}
                            className="flex-1 whitespace-nowrap flex h-10 items-center justify-center gap-2 px-4 rounded-[10px] text-sm font-semibold bg-primary text-primary-foreground hover:bg-primary-hover transition-colors"
                        >
                            <HandCoins size={16} strokeWidth={1.75} /> Mark as paid
                        </button>
                        <button
                            onClick={() => setModal('plan')}
                            className="flex-1 whitespace-nowrap flex h-10 items-center justify-center gap-2 px-4 rounded-[10px] text-sm font-semibold bg-card border border-input text-foreground hover:bg-accent transition-colors"
                        >
                            <CalendarClock size={16} strokeWidth={1.75} /> Pay in instalments
                        </button>
                    </div>
                </div>
            )}

            {modal === 'pay' && (
                <PaymentForm
                    defaults={{ category: 'Zakat', amount: remaining, title: `Pay Zakat for ${selectedYear}` }}
                    onClose={() => setModal(null)}
                />
            )}
            {modal === 'plan' && <PlanForm defaultTotal={remaining} defaultCategory="Zakat" onClose={() => setModal(null)} />}
        </div>
    );
}
