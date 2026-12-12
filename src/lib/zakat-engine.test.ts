import { describe, it, expect } from 'vitest';
import {
    calculateAssetNetValue,
    calculateDashboard,
    calculateLiabilityDeduction,
    interestMissing,
    calculateNisab,
    getZakatRate,
    ownershipFraction,
    resolveRules,
} from './zakat-engine';
import { applyPreset, departsFromPreset, PRESET_LIST } from './presets';
import type { Asset, Liability, PriceData, Settings } from './types';

const prices: PriceData = {
    goldPerGram: 100,
    silverPerGram: 1,
    exchangeRates: { USD: 1, CAD: 0.75, GBP: 1.25 },
    lastUpdated: '',
};

const hanafi: Settings = {
    madhab: 'Hanafi',
    nisabStandard: 'Gold',
    calculationBasis: 'Hijri',
    baseCurrency: 'USD',
    isUnderRetirementAge: true,
};

const shafi: Settings = { ...hanafi, madhab: 'Shafi' };

let nextId = 0;
function asset(overrides: Partial<Asset>): Asset {
    return {
        id: `a${nextId++}`,
        zakatYear: '2026',
        type: 'Cash',
        name: 'test',
        currency: 'USD',
        grossValue: 0,
        zakatMethod: 'Market',
        valuationPercent: 100,
        deductibleTaxPenalty: 0,
        netZakatableValue: 0,
        ...overrides,
    };
}

function liability(overrides: Partial<Liability>): Liability {
    return {
        id: `l${nextId++}`,
        zakatYear: '2026',
        type: 'Other',
        name: 'test',
        currency: 'USD',
        totalAmount: 0,
        monthlyPayment: 0,
        ...overrides,
    };
}

const net = (a: Asset, s: Settings = hanafi) =>
    calculateAssetNetValue(a, s, prices.exchangeRates, prices).netZakatable;

describe('getZakatRate', () => {
    it('uses 2.5% for the lunar year and 2.577% for the solar year', () => {
        expect(getZakatRate('Hijri')).toBe(0.025);
        expect(getZakatRate('Gregorian')).toBe(0.02577);
    });
});

describe('calculateNisab', () => {
    it('uses 87.48g of gold', () => {
        expect(calculateNisab('Gold', prices, 'USD')).toBeCloseTo(8748);
    });

    it('uses 612.36g of silver', () => {
        expect(calculateNisab('Silver', prices, 'USD')).toBeCloseTo(612.36);
    });

    it('converts into the base currency', () => {
        // 8748 USD / 0.75 USD-per-CAD
        expect(calculateNisab('Gold', prices, 'CAD')).toBeCloseTo(11664);
    });
});

describe('calculateAssetNetValue', () => {
    it('counts cash in full and converts currency', () => {
        expect(net(asset({ grossValue: 1000 }))).toBe(1000);
        expect(net(asset({ grossValue: 1000, currency: 'GBP' }))).toBeCloseTo(1250);
    });

    it('values gold by weight and purity from the live price', () => {
        // 10g of 18K gold = 10 * 100 * 0.75
        expect(net(asset({ type: 'Gold', weightGrams: 10, goldPurity: 18 }))).toBeCloseTo(750);
    });

    it('uses the dollar value for gold ETFs instead of weight', () => {
        expect(net(asset({ type: 'Gold', isETF: true, grossValue: 500, weightGrams: 10 }))).toBe(500);
    });

    it('makes jewelry zakatable for Hanafi but exempt for other madhabs', () => {
        const ring = asset({ type: 'Gold', weightGrams: 10, goldPurity: 24, isJewelry: true });
        expect(net(ring, hanafi)).toBeCloseTo(1000);
        expect(net(ring, shafi)).toBe(0);
    });

    it('counts short-term stocks in full', () => {
        expect(net(asset({ type: 'Stock', stockHoldingType: 'Short_Term', grossValue: 1000 }))).toBe(1000);
    });

    it('applies the 30% proxy to long-term passive stocks', () => {
        expect(
            net(asset({ type: 'Stock', stockHoldingType: 'Long_Term', zakatMethod: 'Passive_Proxy', grossValue: 1000 }))
        ).toBeCloseTo(300);
    });

    it('uses a figure from filings when one was found', () => {
        expect(
            net(asset({ type: 'Stock', stockHoldingType: 'Long_Term', zakatMethod: 'Filings', zakatableAssetPercent: 22.5, grossValue: 1000 }))
        ).toBeCloseTo(225);
    });

    it('never applies a silent proxy to a holding whose figure is missing', () => {
        const pending = asset({ type: 'Stock', stockHoldingType: 'Long_Term', zakatMethod: 'Filings', grossValue: 1000, name: 'Apple', ticker: 'AAPL' });
        const r = calculateAssetNetValue(pending, hanafi, prices.exchangeRates, prices);
        expect(r.pending).toBe(true);
        expect(r.netZakatable).toBe(0);
        const d = calculateDashboard([pending, asset({ grossValue: 20000 })], [], hanafi, prices);
        expect(d.pendingHoldings).toEqual([{ id: pending.id, name: 'Apple', ticker: 'AAPL', value: 1000 }]);
        expect(d.totalGrossAssets).toBe(21000);
        expect(d.netZakatableWealth).toBe(20000);
    });

    it('counts commodity ETFs in full', () => {
        expect(
            net(asset({ type: 'Stock', stockHoldingType: 'Long_Term', zakatMethod: 'Commodity_ETF', grossValue: 1000 }))
        ).toBe(1000);
    });

    it('uses the manual percentage for long-term stocks', () => {
        expect(
            net(asset({ type: 'Stock', stockHoldingType: 'Long_Term', zakatMethod: 'Manual', zakatableAssetPercent: 25, grossValue: 1000 }))
        ).toBeCloseTo(250);
    });

    it('excludes platform tokens but counts currency crypto', () => {
        expect(net(asset({ type: 'Crypto', cryptoIntent: 'Platform_Token', grossValue: 1000 }))).toBe(0);
        expect(net(asset({ type: 'Crypto', cryptoIntent: 'Currency', grossValue: 1000 }))).toBe(1000);
    });

    it('counts only strong receivable debts', () => {
        expect(net(asset({ type: 'Debt_Receivable', debtStrength: 'Strong', grossValue: 1000 }))).toBe(1000);
        expect(net(asset({ type: 'Debt_Receivable', debtStrength: 'Weak', grossValue: 1000 }))).toBe(0);
    });

    it('excludes mandatory retirement plans', () => {
        expect(net(asset({ type: 'Retirement', retirementType: 'Mandatory', grossValue: 1000 }))).toBe(0);
    });

    it('applies the zakatable percentage to non-taxable retirement accounts', () => {
        expect(
            net(asset({
                type: 'Retirement',
                retirementType: 'Voluntary',
                retirementAccountType: 'NonTaxable_Roth',
                zakatableAssetPercent: 40,
                grossValue: 1000,
            }))
        ).toBeCloseTo(400);
    });

    it('deducts tax and the early-withdrawal penalty from taxable retirement accounts', () => {
        // income 75k → 22% federal; TX → 0% state; under retirement age → 10% penalty
        const settings: Settings = { ...hanafi, incomeLevel: 75000, stateProvince: 'TX' };
        const value = net(
            asset({
                type: 'Retirement',
                retirementType: 'Voluntary',
                retirementAccountType: 'Taxable_401k',
                zakatableAssetPercent: 100,
                grossValue: 1000,
            }),
            settings
        );
        expect(value).toBeCloseTo(680);
    });

    it('applies the valuation percent to merchandise', () => {
        expect(net(asset({ type: 'Merchandise', valuationPercent: 80, grossValue: 1000 }))).toBeCloseTo(800);
    });
});

describe('calculateLiabilityDeduction', () => {
    const debts = [
        liability({ totalAmount: 200000, monthlyPayment: 1000 }), // mortgage-style
        liability({ totalAmount: 500, isImmediate: true }),       // bill due now
    ];

    it('Hanafi deducts 12 months of long-term payments plus immediate debts', () => {
        expect(calculateLiabilityDeduction(debts, 'Hanafi', 'USD', prices.exchangeRates)).toBe(12500);
    });

    it('other madhabs deduct only immediate debts', () => {
        expect(calculateLiabilityDeduction(debts, 'Shafi', 'USD', prices.exchangeRates)).toBe(500);
    });

    it('the interest part of a monthly payment is not deducted', () => {
        const withInterest = [liability({ totalAmount: 200000, monthlyPayment: 1000, monthlyInterest: 400 })];
        expect(calculateLiabilityDeduction(withInterest, 'Hanafi', 'USD', prices.exchangeRates)).toBe(7200);
    });

    it('flags interest-bearing long-term debts with no interest entered', () => {
        expect(interestMissing(liability({ type: 'Mortgage', monthlyPayment: 1000 }))).toBe(true);
        expect(interestMissing(liability({ type: 'Mortgage', monthlyPayment: 1000, monthlyInterest: 0 }))).toBe(false);
        expect(interestMissing(liability({ type: 'Dowry', monthlyPayment: 1000 }))).toBe(false);
        expect(interestMissing(liability({ type: 'Credit_Balance', monthlyPayment: 100, isImmediate: true }))).toBe(false);
    });
});

describe('calculateDashboard', () => {
    it('never says Zakat is or is not due when metal prices are missing', () => {
        const noPrices = { ...prices, goldPerGram: 0, silverPerGram: 0 };
        const d = calculateDashboard([asset({ grossValue: 50000 })], [], hanafi, noPrices);
        expect(d.pricesMissing).toBe(true);
        expect(d.isAboveNisab).toBe(false);
        expect(d.zakatDue).toBe(0);
        expect(calculateDashboard([asset({ grossValue: 50000 })], [], hanafi, prices).pricesMissing).toBe(false);
    });

    it('charges 2.5% when above nisab', () => {
        const result = calculateDashboard(
            [asset({ grossValue: 20000 })],
            [liability({ totalAmount: 1000, isImmediate: true })],
            hanafi,
            prices
        );
        expect(result.netZakatableWealth).toBe(19000);
        expect(result.isAboveNisab).toBe(true);
        expect(result.zakatDue).toBeCloseTo(475);
    });

    it('charges nothing below nisab', () => {
        const result = calculateDashboard([asset({ grossValue: 5000 })], [], hanafi, prices);
        expect(result.isAboveNisab).toBe(false);
        expect(result.zakatDue).toBe(0);
    });

    it('deducts interest still to be given away: it is not the owner\'s wealth', () => {
        const result = calculateDashboard([asset({ grossValue: 20000 })], [], hanafi, prices, 1000);
        expect(result.interestToGiveAway).toBe(1000);
        expect(result.netZakatableWealth).toBe(19000);
        expect(result.zakatDue).toBeCloseTo(475);
    });

    it('interest still held can take wealth below nisab (gold nisab here: 87.48 g x 100 = 8,748)', () => {
        expect(calculateDashboard([asset({ grossValue: 9000 })], [], hanafi, prices).zakatDue).toBeCloseTo(225);
        const withInterest = calculateDashboard([asset({ grossValue: 9000 })], [], hanafi, prices, 600);
        expect(withInterest.netZakatableWealth).toBe(8400);
        expect(withInterest.isAboveNisab).toBe(false);
        expect(withInterest.zakatDue).toBe(0);
    });

    it('never lets debts push wealth below zero', () => {
        const result = calculateDashboard(
            [asset({ grossValue: 100 })],
            [liability({ totalAmount: 1000, isImmediate: true })],
            hanafi,
            prices
        );
        expect(result.netZakatableWealth).toBe(0);
    });
});

// Gold Nisab in these tests: 87.48 g × $100 = $8,748.
describe('joint ownership', () => {
    const dash = (assets: Asset[], liabilities: Liability[] = [], s: Settings = hanafi) =>
        calculateDashboard(assets, liabilities, s, prices);

    it('treats assets with no ownership set as fully yours', () => {
        const d = dash([asset({ grossValue: 20_000 })]);
        expect(d.netZakatableWealth).toBe(20_000);
        expect(d.onBehalf).toEqual([]);
    });

    it('counts 50% of a joint asset when no share is entered (the Guide)', () => {
        const d = dash([asset({ grossValue: 20_000, ownership: 'Joint' })]);
        expect(d.totalGrossAssets).toBe(10_000);
        expect(d.netZakatableWealth).toBe(10_000);
        expect(d.zakatDue).toBeCloseTo(250);
    });

    it('uses the share entered', () => {
        const d = dash([asset({ grossValue: 20_000, ownership: 'Joint', ownershipShare: 70 })]);
        expect(d.netZakatableWealth).toBe(14_000);
    });

    it('checks Nisab against your share only', () => {
        // $15,000 in full is above Nisab; your $7,500 half is not.
        const d = dash([asset({ grossValue: 15_000, ownership: 'Joint' })]);
        expect(d.isAboveNisab).toBe(false);
        expect(d.zakatDue).toBe(0);
    });

    it('applies the share after the per-asset rules (e.g. 30% stock proxy)', () => {
        const d = dash([asset({
            type: 'Stock', grossValue: 100_000, stockHoldingType: 'Long_Term',
            zakatMethod: 'Passive_Proxy', ownership: 'Joint', ownershipShare: 50,
        })]);
        expect(d.netZakatableWealth).toBe(15_000);
    });

    it('clamps shares outside 0-100 and falls back to 50 for bad values', () => {
        expect(ownershipFraction({ ownership: 'Joint', ownershipShare: 150 })).toBe(1);
        expect(ownershipFraction({ ownership: 'Joint', ownershipShare: -10 })).toBe(0);
        expect(ownershipFraction({ ownership: 'Joint', ownershipShare: NaN })).toBe(0.5);
        expect(ownershipFraction({ ownership: 'Sole', ownershipShare: 30 })).toBe(1);
    });

    it("adds the co-owner's Zakat as its own line, never toward your Nisab", () => {
        const d = dash([asset({
            grossValue: 15_000, ownership: 'Joint', coOwnerName: 'Sara',
            payForCoOwner: true, coOwnerZakatStatus: 'Due',
        })]);
        expect(d.netZakatableWealth).toBe(7_500);
        expect(d.zakatDue).toBe(0); // your half is below Nisab
        expect(d.onBehalf).toEqual([
            { coOwnerName: 'Sara', status: 'Due', zakatableValue: 7_500, amount: 187.5 },
        ]);
        expect(d.onBehalfZakatDue).toBeCloseTo(187.5);
        expect(d.onBehalfOptional).toBe(0);
    });

    it("shows the co-owner's part as optional when their Zakat isn't confirmed", () => {
        const d = dash([asset({
            grossValue: 20_000, ownership: 'Joint', coOwnerName: 'Sara', payForCoOwner: true,
        })]);
        expect(d.onBehalf[0].status).toBe('Unsure');
        expect(d.onBehalfZakatDue).toBe(0);
        expect(d.onBehalfOptional).toBeCloseTo(250);
    });

    it('groups several joint assets with the same co-owner', () => {
        const d = dash([
            asset({ grossValue: 10_000, ownership: 'Joint', coOwnerName: 'Sara', payForCoOwner: true, coOwnerZakatStatus: 'Due' }),
            asset({ grossValue: 30_000, ownership: 'Joint', ownershipShare: 75, coOwnerName: 'sara ', payForCoOwner: true, coOwnerZakatStatus: 'Due' }),
        ]);
        expect(d.onBehalf).toHaveLength(1);
        expect(d.onBehalf[0].zakatableValue).toBe(5_000 + 7_500);
    });

    it('adds no line for a co-owner share that is not Zakatable', () => {
        const d = dash([asset({
            type: 'Crypto', cryptoIntent: 'Platform_Token', grossValue: 10_000,
            ownership: 'Joint', payForCoOwner: true, coOwnerZakatStatus: 'Due',
        })]);
        expect(d.onBehalf).toEqual([]);
    });

    it('deducts only your share of a joint debt', () => {
        const mortgage = liability({ monthlyPayment: 2_000, totalAmount: 300_000, ownership: 'Joint' });
        expect(calculateLiabilityDeduction([mortgage], 'Hanafi', 'USD', prices.exchangeRates)).toBe(12_000);
        const card = liability({ totalAmount: 4_000, isImmediate: true, ownership: 'Joint', ownershipShare: 25 });
        expect(calculateLiabilityDeduction([card], 'Shafi', 'USD', prices.exchangeRates)).toBe(1_000);
        const d = dash([asset({ grossValue: 50_000 })], [mortgage]);
        expect(d.totalLiabilities).toBe(150_000);
        expect(d.netZakatableWealth).toBe(38_000);
    });
});

describe('real estate', () => {
    it('is Zakatable at full value only when held to sell', () => {
        expect(net(asset({ type: 'Real_Estate', grossValue: 400_000, isForSale: true }))).toBe(400_000);
    });

    it('is not Zakatable when kept (home or rental), but still counts as an asset you own', () => {
        const home = asset({ type: 'Real_Estate', grossValue: 600_000 });
        expect(net(home)).toBe(0);
        const d = calculateDashboard([home], [], hanafi, prices);
        expect(d.totalGrossAssets).toBe(600_000);
        expect(d.netZakatableWealth).toBe(0);
    });

    it('applies your share to a joint property held for sale', () => {
        const d = calculateDashboard(
            [asset({ type: 'Real_Estate', grossValue: 300_000, isForSale: true, ownership: 'Joint' })],
            [], hanafi, prices,
        );
        expect(d.netZakatableWealth).toBe(150_000);
        expect(d.assetBreakdown).toEqual([{ type: 'Real_Estate', value: 150_000, color: 'var(--seq-6)' }]);
    });
});

describe('calculation rules', () => {
    const ira = (o: Partial<Asset> = {}) => asset({
        type: 'Retirement', retirementType: 'Voluntary', retirementAccountType: 'NonTaxable_Roth',
        grossValue: 100_000, zakatableAssetPercent: 40, ...o,
    });

    it('follows the madhab when rules are unset', () => {
        expect(resolveRules(hanafi)).toEqual({ retirementApproach: 'Yearly', retirementBasis: 'Holdings', jewelryRule: 'Zakatable', debtRule: 'Twelve_Months' });
        expect(resolveRules(shafi)).toMatchObject({ jewelryRule: 'Exempt', debtRule: 'Due_Now' });
    });

    it('lets jewelry and debts be set apart from the madhab', () => {
        const ring = asset({ type: 'Gold', grossValue: 5_000, isJewelry: true, isETF: true });
        expect(net(ring, { ...hanafi, jewelryRule: 'Exempt' })).toBe(0);
        expect(net(ring, { ...shafi, jewelryRule: 'Zakatable' })).toBe(5_000);
        const mortgage = liability({ monthlyPayment: 1_000, totalAmount: 200_000 });
        const d = calculateDashboard([asset({ grossValue: 50_000 })], [mortgage], { ...hanafi, debtRule: 'Due_Now' }, prices);
        expect(d.liabilityDeduction).toBe(0);
    });

    it('retirement basis: holdings (the Guide) vs accessible cash value (AMJA)', () => {
        expect(net(ira())).toBe(40_000);
        expect(net(ira(), { ...hanafi, retirementBasis: 'Accessible' })).toBe(100_000);
    });

    it('approach C: nothing due under penalty-free age, due after', () => {
        const c: Settings = { ...hanafi, retirementApproach: 'Penalty_Free' };
        expect(net(ira(), c)).toBe(0);
        expect(net(ira(), { ...c, isUnderRetirementAge: false })).toBe(40_000);
    });

    it('approach B: worked out and shown, but not added to Zakat due', () => {
        const d = calculateDashboard([ira(), asset({ grossValue: 20_000 })], [], { ...hanafi, retirementApproach: 'Deferred' }, prices);
        expect(d.netZakatableWealth).toBe(20_000);
        expect(d.zakatDue).toBeCloseTo(500);
        expect(d.deferredZakat).toBeCloseTo(1_000);
    });

    it('employer pensions stay exempt under every approach', () => {
        const pension = ira({ retirementType: 'Mandatory' });
        for (const retirementApproach of ['Yearly', 'Deferred', 'Penalty_Free'] as const) {
            expect(net(pension, { ...hanafi, retirementApproach, retirementBasis: 'Accessible' })).toBe(0);
        }
    });
});

describe('presets', () => {
    it('set only their sourced rules and keep everything else', () => {
        const s = applyPreset({ ...shafi, nisabStandard: 'Silver' }, 'AMJA');
        expect(s).toMatchObject({ preset: 'AMJA', retirementApproach: 'Yearly', retirementBasis: 'Accessible', madhab: 'Shafi', nisabStandard: 'Silver' });
        expect(applyPreset(hanafi, 'Joe_Bradford').retirementApproach).toBe('Penalty_Free');
    });

    it('notice when the user changes a setting the preset sets', () => {
        const s = applyPreset(hanafi, 'Joe_Bradford');
        expect(departsFromPreset(s, 'retirementApproach')).toBe(false);
        expect(departsFromPreset({ ...s, retirementApproach: 'Yearly' }, 'retirementApproach')).toBe(true);
        expect(departsFromPreset({ ...s, jewelryRule: 'Exempt' }, 'jewelryRule')).toBe(false);
    });

    it('every rule has a source, and no setting is both set and left to confirm', () => {
        for (const p of PRESET_LIST) {
            for (const r of p.rules) {
                expect(r.source.label.length).toBeGreaterThan(0);
                expect(p.toConfirm).not.toContain(r.setting);
            }
        }
    });
});
