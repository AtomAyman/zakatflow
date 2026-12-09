import { describe, it, expect } from 'vitest';
import { buildHistoryEntry, zakatYearStatus, type ZakatYearInput } from './zakat-year';
import type { Asset, DashboardSummary, DonationEntry } from './types';
import type { ZakatResult } from './zakat-data/whole-wealth-types';

const dash = (over: Partial<DashboardSummary> = {}): DashboardSummary => ({
    totalGrossAssets: 20000,
    totalDeductions: 0,
    totalNetZakatableAssets: 20000,
    totalLiabilities: 1000,
    liabilityDeduction: 1000,
    interestToGiveAway: 0,
    netZakatableWealth: 19000,
    nisabThreshold: 8000,
    isAboveNisab: true,
    zakatRate: 0.025,
    zakatDue: 475,
    deferredZakat: 0,
    onBehalf: [],
    onBehalfZakatDue: 0,
    onBehalfOptional: 0,
    assetBreakdown: [],
    pendingHoldings: [],
    ...over,
});

const cash = { id: 'a1', zakatYear: '2026', type: 'Cash', name: 'Cash', currency: 'USD', grossValue: 20000, zakatMethod: 'Market', valuationPercent: 100, deductibleTaxPenalty: 0, netZakatableValue: 0 } as Asset;
const pay = (amount: number, category: DonationEntry['category'] = 'Zakat'): DonationEntry => ({ id: String(amount), zakatYear: '2026', date: '2026-04-01', amount, recipient: 'Masjid', notes: '', category });

const input = (over: Partial<ZakatYearInput> = {}): ZakatYearInput => ({
    year: '2026', assets: [cash], liabilities: [], donations: [], history: [], dashboard: dash(), ...over,
});

describe("this year's Zakat", () => {
    it('starts at "What I own" for an empty year', () => {
        const s = zakatYearStatus(input({ assets: [], dashboard: dash({ zakatDue: 0 }) }));
        expect(s.current).toBe('own');
        expect(s.finalizeBlockers).toContain('Add what you own first.');
    });

    it('moves to "What I owe" until debts are added or confirmed as none', () => {
        expect(zakatYearStatus(input()).current).toBe('owe');
        expect(zakatYearStatus(input({ noDebtsConfirmed: true })).current).toBe('review');
    });

    it('blocks review and finalize while a holding has no figure', () => {
        const s = zakatYearStatus(
            input({ noDebtsConfirmed: true, reviewed: true, dashboard: dash({ pendingHoldings: [{ id: 'x', name: 'Apple', value: 1000 }] }) })
        );
        expect(s.steps.review).toBe('blocked');
        expect(s.current).toBe('review');
        expect(s.finalizeBlockers).toContain('1 investment still needs a Zakatable figure.');
    });

    it('blocks review and finalize while a currency has no exchange rate', () => {
        const s = zakatYearStatus(input({ noDebtsConfirmed: true, reviewed: true, dashboard: dash({ missingRates: ['PKR'] }) }));
        expect(s.steps.review).toBe('blocked');
        expect(s.finalizeBlockers).toEqual(['Add an exchange rate for PKR first.']);
    });

    it('blocks review, pay and finalize while metal prices are missing, even if reviewed before', () => {
        const s = zakatYearStatus(input({ noDebtsConfirmed: true, reviewed: true, dashboard: dash({ zakatDue: 0, pricesMissing: true }) }));
        expect(s.steps.review).toBe('blocked');
        expect(s.steps.pay).toBe('todo');
        expect(s.steps.finalize).toBe('todo');
        expect(s.finalizeBlockers[0]).toMatch(/gold and silver prices/);
    });

    it('tracks what is paid and left, counting only Zakat payments', () => {
        const s = zakatYearStatus(input({ noDebtsConfirmed: true, reviewed: true, donations: [pay(200), pay(50, 'Sadaqah')] }));
        expect(s.paid).toBe(200);
        expect(s.left).toBe(275);
        expect(s.steps.pay).toBe('in_progress');
        expect(s.current).toBe('pay');
    });

    it('lets a fully paid year be finalized, and opens Finalize once it is', () => {
        const paid = zakatYearStatus(input({ noDebtsConfirmed: true, reviewed: true, donations: [pay(475)] }));
        expect(paid.steps.pay).toBe('done');
        expect(paid.current).toBe('finalize');
        expect(paid.finalizeBlockers).toEqual([]);
        const done = zakatYearStatus(input({ history: [buildHistoryEntry('2026', dash(), [pay(475)], '2026-04-02')] }));
        expect(done.finalized).toBe(true);
        expect(done.current).toBe('finalize');
    });

    it('treats a year below Nisab as nothing to pay', () => {
        const s = zakatYearStatus(input({ noDebtsConfirmed: true, reviewed: true, dashboard: dash({ zakatDue: 0, isAboveNisab: false }) }));
        expect(s.steps.pay).toBe('done');
    });

    it('records the year the same way the History page does', () => {
        const h = buildHistoryEntry('2026', dash(), [pay(475), pay(10, 'Sadaqah')], '2026-04-02');
        expect(h).toMatchObject({ year: '2026', totalAssets: 20000, totalLiabilities: 1000, netZakatable: 19000, nisabThresholdUsed: 8000, zakatPaid: 475 });
        expect(h.donations).toHaveLength(1);
    });
});

describe("this year's Zakat with the backend's whole-wealth result", () => {
    const result = (over: Partial<ZakatResult['outcome']> = {}, needsInput: ZakatResult['needsInput'] = []): ZakatResult =>
        ({
            asOf: '2026-12-01',
            baseCurrency: 'CAD',
            calendar: 'Hijri',
            rate: 0.025,
            nisab: { standard: 'Silver', grams: 612.36, pricePerGram: 1.4, threshold: 857.3, priceSource: 'market', priceDate: '2026-11-30' },
            assets: [],
            liabilities: [{ id: 'l', name: 'Card', status: 'calculated', owed: 900, deducted: 900, bounds: { low: 900, high: 900 }, steps: [] }],
            totals: { value: 30000, zakatable: 28000, deducted: 900, net: 27100, netBounds: { low: 27100, high: 27100 } },
            outcome: { status: 'due', zakatDue: 677.5, bounds: { low: 677.5, high: 677.5 }, includesEstimates: false, summary: '', ...over },
            needsInput,
            warnings: [],
            ratesDate: '2026-11-30',
        }) as ZakatResult;

    it('takes the amount due from the engine', () => {
        expect(zakatYearStatus(input({ engine: result() })).due).toBe(677.5);
    });

    it('shows the lower bound and blocks finalize while the total is incomplete', () => {
        const s = zakatYearStatus(
            input({
                noDebtsConfirmed: true,
                reviewed: true,
                engine: result({ status: 'incomplete', zakatDue: null, bounds: { low: 500, high: null } }, [
                    { id: 'p', name: 'PKR savings', reason: 'No exchange rate for PKR.' },
                ]),
            })
        );
        expect(s.due).toBe(500);
        expect(s.steps.review).toBe('blocked');
        expect(s.finalizeBlockers[0]).toContain('1 item still needs something from you');
    });

    it('saves the engine’s figures to History when final', () => {
        const h = buildHistoryEntry('2026', dash(), [], '2026-12-01', result());
        expect(h).toMatchObject({ totalAssets: 30000, totalLiabilities: 900, netZakatable: 27100, nisabThresholdUsed: 857.3, zakatPaid: 677.5 });
    });
});

describe('co-owner Zakat on joint accounts', () => {
    it('adds confirmed co-owner Zakat to what is due and to the finalized record', () => {
        const d = dash({ onBehalfZakatDue: 125, onBehalfOptional: 40 });
        const s = zakatYearStatus(input({ dashboard: d }));
        expect(s.due).toBe(475 + 125);
        expect(buildHistoryEntry('2026', d, [], '2026-12-08').zakatPaid).toBe(600);
    });
});
