import { describe, it, expect, afterEach } from 'vitest';
import { estimateRetirementNets, setPublishedTaxEstimator, type PortfolioEstimator } from './retirement-tax';
import { calculateDashboard } from './zakat-engine';
import type { Asset, PriceData, Settings } from './types';

const prices: PriceData = { goldPerGram: 100, silverPerGram: 1, exchangeRates: { USD: 1, CAD: 0.75 }, lastUpdated: '' };
const us: Settings = { madhab: 'Hanafi', nisabStandard: 'Gold', calculationBasis: 'Hijri', baseCurrency: 'USD', isUnderRetirementAge: true, country: 'US', stateProvince: 'TX', incomeLevel: 50_000 };
const k401 = (id: string, grossValue: number): Asset => ({
    id, zakatYear: '2026', type: 'Retirement', name: '401(k)', currency: 'USD', grossValue, zakatMethod: 'Market', valuationPercent: 100,
    retirementType: 'Voluntary', retirementAccountType: 'Taxable_401k', zakatableAssetPercent: 100, deductibleTaxPenalty: 0, netZakatableValue: 0,
});

afterEach(() => setPublishedTaxEstimator(null));

describe('retirement tax', () => {
    it('without the published tables: rough fallback, always marked approximate', () => {
        const nets = estimateRetirementNets([k401('a', 10_000)], us, prices.exchangeRates, (a) => a.grossValue);
        const n = nets.get('a')!;
        expect(n.approximate).toBe(true);
        expect(n.source).toMatch(/Rough estimate/);
        expect(n.netInBase).toBeLessThan(10_000);
    });

    it('with the published tables: stacks all accounts in one call and uses its result', () => {
        const calls: Parameters<PortfolioEstimator>[] = [];
        setPublishedTaxEstimator({
            estimate: (...args) => {
                calls.push(args);
                return args[0].map((acc) => ({
                    currency: 'USD', balance: acc.balance, net: acc.balance * 0.7, netFraction: 0.7, locked: false, approximate: false,
                    lines: [{ key: 'domestic_tax', label: 'Federal income tax', amount: acc.balance * 0.2 }, { key: 'penalty', label: '10% penalty', amount: acc.balance * 0.1 }],
                }));
            },
            tables: [{ id: 'US_FEDERAL', label: 'US federal income tax', taxYear: 2026, source: 'IRS Rev. Proc. 2025-32', estimate: false }],
        });
        const d = calculateDashboard([k401('a', 10_000), k401('b', 30_000)], [], us, prices);
        expect(calls).toHaveLength(1);
        expect(calls[0][0].map((a) => a.balance)).toEqual([10_000, 30_000]);
        expect(calls[0][1]).toMatchObject({ residence: { country: 'US', region: 'TX' }, usPerson: true, age: 40, annualIncome: 50_000 });
        expect(d.netZakatableWealth).toBeCloseTo(28_000);
        const n = estimateRetirementNets([k401('a', 10_000)], us, prices.exchangeRates, (a) => a.grossValue).get('a')!;
        expect(n).toMatchObject({ approximate: false, netInBase: 7_000 });
        expect(n.source).toContain('IRS Rev. Proc. 2025-32');
    });

    it('converts an RRSP into CAD for the estimator and its lines back to the base currency', () => {
        let seen = 0;
        setPublishedTaxEstimator({
            estimate: (accounts) => accounts.map((acc) => {
                seen = acc.balance;
                return { currency: 'CAD', balance: acc.balance, net: acc.balance * 0.6, netFraction: 0.6, locked: false, approximate: false, lines: [{ key: 'domestic_tax', label: 'Tax', amount: acc.balance * 0.4 }] };
            }),
            tables: [{ id: 'CA', label: 'Canada', taxYear: 2026, source: 'CRA', estimate: false }],
        });
        const rrsp = { ...k401('r', 7_500), retirementAccountType: 'Taxable_RRSP' as const };
        const n = estimateRetirementNets([rrsp], { ...us, country: 'CA', stateProvince: 'ON' }, prices.exchangeRates, () => 7_500).get('r')!;
        expect(seen).toBeCloseTo(10_000); // $7,500 USD = CA$10,000 at 0.75
        expect(n.netInBase).toBeCloseTo(4_500);
        expect(n.lines[0].amount).toBeCloseTo(3_000); // CA$4,000 back in USD
    });

    it('falls back when the country is unknown, and says how to fix it', () => {
        setPublishedTaxEstimator({ estimate: () => { throw new Error('should not be called'); }, tables: [] });
        const n = estimateRetirementNets([k401('a', 10_000)], { ...us, country: undefined, stateProvince: undefined }, prices.exchangeRates, () => 10_000).get('a')!;
        expect(n.approximate).toBe(true);
        expect(n.source).toMatch(/Settings/);
    });
});
