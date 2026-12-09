/**
 * "This Year's Zakat": the five steps and where each one stands, worked out
 * from the user's data. Pure logic, used by the flow page and the overview.
 *
 *   1. What I own   2. What I owe   3. Review   4. Pay   5. Finalize
 */

import type { Asset, DashboardSummary, DonationEntry, HistoryEntry, Liability } from './types';
import { zakatPaidForYear } from './donations';
import type { ZakatResult } from './zakat-data/whole-wealth-types';

export type ZakatStepId = 'own' | 'owe' | 'review' | 'pay' | 'finalize';
export type StepState = 'todo' | 'in_progress' | 'done' | 'blocked';

export const ZAKAT_STEPS: { id: ZakatStepId; title: string; short: string }[] = [
    { id: 'own', title: 'What I own', short: 'Own' },
    { id: 'owe', title: 'What I owe', short: 'Owe' },
    { id: 'review', title: 'Review', short: 'Review' },
    { id: 'pay', title: 'Pay', short: 'Pay' },
    { id: 'finalize', title: 'Finalize', short: 'Finalize' },
];

export interface ZakatYearInput {
    year: string;
    assets: Asset[];          // this year's
    liabilities: Liability[]; // this year's
    donations: DonationEntry[]; // all
    history: HistoryEntry[];
    dashboard: DashboardSummary;
    /** The user confirmed they have no debts to deduct this year. */
    noDebtsConfirmed?: boolean;
    /** The user looked over the review step. */
    reviewed?: boolean;
    /**
     * The backend's whole-wealth result, when the published engine has it.
     * It then decides the amount due and what still needs input.
     */
    engine?: ZakatResult | null;
}

export interface ZakatYearStatus {
    steps: Record<ZakatStepId, StepState>;
    /** The step to open by default. */
    current: ZakatStepId;
    due: number;
    paid: number;
    left: number;
    finalized: boolean;
    /** Reasons Finalize can't be pressed yet. */
    finalizeBlockers: string[];
}

const CENT = 0.005;

export function zakatYearStatus(i: ZakatYearInput): ZakatYearStatus {
    const record = i.history.find((h) => h.year === i.year);
    const finalized = !!record;
    // A finalized year keeps the figure decided at the time.
    const e = i.engine ?? null;
    // What the user pays: their own Zakat plus any co-owner's Zakat they confirmed
    // they pay on a joint account (never part of their own Nisab).
    const coOwners = i.dashboard.onBehalfZakatDue ?? 0;
    const due = record ? record.zakatPaid : (e ? (e.outcome.zakatDue ?? e.outcome.bounds.low) : i.dashboard.zakatDue) + coOwners;
    const paid = zakatPaidForYear(i.donations, i.year);
    const left = Math.max(0, due - paid);
    // Items the user still has to supply something for (a figure, a rate, a price).
    const pending = e ? e.needsInput.length : (i.dashboard.pendingHoldings?.length ?? 0);
    const ratesMissing = !e && (i.dashboard.missingRates?.length ?? 0) > 0;
    // No live gold/silver price: Nisab and Zakat can't be worked out, whatever was reviewed before.
    const pricesMissing = !finalized && !!i.dashboard.pricesMissing;

    const own: StepState = i.assets.length > 0 ? 'done' : 'todo';
    const owe: StepState = i.liabilities.length > 0 || i.noDebtsConfirmed ? 'done' : own === 'done' ? 'in_progress' : 'todo';
    const review: StepState =
        own !== 'done' ? 'todo' : pending > 0 || ratesMissing || pricesMissing ? 'blocked' : i.reviewed ? 'done' : 'in_progress';
    const pay: StepState =
        review !== 'done' && !finalized
            ? 'todo'
            : due <= CENT
              ? 'done'
              : left <= CENT
                ? 'done'
                : paid > 0
                  ? 'in_progress'
                  : 'todo';

    const finalizeBlockers: string[] = [];
    if (own !== 'done') finalizeBlockers.push('Add what you own first.');
    if (pricesMissing) {
        finalizeBlockers.push('Today’s gold and silver prices haven’t loaded, so Nisab can’t be worked out yet. Try again in a few minutes.');
    } else if (pending > 0) {
        finalizeBlockers.push(
            e
                ? pending === 1
                    ? '1 item still needs something from you before the total is final.'
                    : `${pending} items still need something from you before the total is final.`
                : pending === 1
                  ? '1 investment still needs a Zakatable figure.'
                  : `${pending} investments still need a Zakatable figure.`
        );
    } else if (!e && (i.dashboard.missingRates?.length ?? 0) > 0) {
        finalizeBlockers.push(`Add an exchange rate for ${i.dashboard.missingRates!.join(', ')} first.`);
    } else if (e && e.outcome.status === 'incomplete') {
        finalizeBlockers.push('The total isn’t final yet. Check the Review step.');
    }

    const finalizeState: StepState = finalized ? 'done' : finalizeBlockers.length ? 'todo' : 'in_progress';
    const steps: Record<ZakatStepId, StepState> = { own, owe, review, pay, finalize: finalizeState };

    const current: ZakatStepId = finalized
        ? 'finalize'
        : (ZAKAT_STEPS.find((s) => steps[s.id] !== 'done')?.id ?? 'finalize');

    return { steps, current, due, paid, left, finalized, finalizeBlockers };
}

/** The record saved to History when a year is finalized. */
export function buildHistoryEntry(
    year: string,
    dashboard: DashboardSummary,
    donations: DonationEntry[],
    today: string,
    engine?: ZakatResult | null
): HistoryEntry {
    const yearDonations = donations.filter((d) => d.zakatYear === year && d.category === 'Zakat');
    // A final whole-wealth result wins; an incomplete one is never saved (Finalize is blocked).
    const e = engine && engine.outcome.zakatDue !== null ? engine : null;
    const round = (n: number) => Math.round(n * 100) / 100;
    return {
        year,
        dateFinalized: today,
        totalAssets: e ? round(e.totals.value) : dashboard.totalGrossAssets,
        totalLiabilities: e
            ? round(e.liabilities.reduce((sum, l) => sum + (l.owed ?? 0), 0))
            : dashboard.totalLiabilities,
        netZakatable: e ? round(e.totals.net) : dashboard.netZakatableWealth,
        nisabThresholdUsed: e ? round(e.nisab.threshold ?? 0) : dashboard.nisabThreshold,
        // Same meaning as the History page's finalize: the Zakat owed for the year
        // (the Summary tab reads it as "Zakat due"). Payments stay in Donations.
        zakatPaid: round((e ? (e.outcome.zakatDue as number) : dashboard.zakatDue) + (dashboard.onBehalfZakatDue ?? 0)),
        recipientsList: JSON.stringify(yearDonations),
        donations: yearDonations,
    };
}
