/**
 * Sample figures for the public site's demos. Every number shown on the
 * landing page is worked out by the real engine (lib/zakat-engine) from these
 * inputs and fixed sample prices, so the demos behave exactly like the app.
 * No live price API is called from the marketing pages.
 */
import { calculateAssetNetValue, calculateDashboard } from '@/lib/zakat-engine';
import type { Asset, Liability, Madhab, PriceData, Settings } from '@/lib/types';

/** Fixed sample prices (USD). Nisab on gold works out at about $10,880. */
export const SAMPLE_PRICES: PriceData = {
    goldPerGram: 124.37,
    silverPerGram: 1.55,
    exchangeRates: { USD: 1 },
    lastUpdated: 'sample',
};

export const SAMPLE_YEAR = '2026';
export const SAMPLE_HIJRI_YEAR = 1448;

export const sampleSettings = (madhab: Madhab = 'Hanafi'): Settings => ({
    madhab,
    nisabStandard: 'Gold',
    calculationBasis: 'Hijri',
    baseCurrency: 'USD',
    isUnderRetirementAge: true,
    incomeLevel: 75000,
    // Retirement on its accessible cash value: after estimated tax and the
    // early-withdrawal penalty, so the difference shows as "Exempt".
    retirementBasis: 'Accessible',
});

const base = {
    zakatYear: SAMPLE_YEAR,
    currency: 'USD',
    zakatMethod: 'Market' as const,
    valuationPercent: 100,
    deductibleTaxPenalty: 0,
    netZakatableValue: 0,
};

export function asset(id: string, a: Partial<Asset> & Pick<Asset, 'type' | 'name' | 'grossValue'>): Asset {
    return { id, ...base, ...a } as Asset;
}

// ─── The five chart categories (brand §9) ─────────────────

export type Category = 'cash' | 'gold' | 'stocks' | 'retirement' | 'crypto';

export const CATEGORIES: { key: Category; label: string; color: string }[] = [
    { key: 'cash', label: 'Cash', color: 'var(--chart-1)' },
    { key: 'gold', label: 'Gold & silver', color: 'var(--chart-2)' },
    { key: 'stocks', label: 'Stocks & funds', color: 'var(--chart-3)' },
    { key: 'retirement', label: 'Retirement', color: 'var(--chart-4)' },
    { key: 'crypto', label: 'Crypto', color: 'var(--chart-5)' },
];

export function categoryOf(a: Asset): Category {
    switch (a.type) {
        case 'Gold':
        case 'Silver':
            return 'gold';
        case 'Stock':
            return 'stocks';
        case 'Retirement':
            return 'retirement';
        case 'Crypto':
            return 'crypto';
        default:
            return 'cash';
    }
}

/** The portfolio behind the hero card and the "Where your wealth goes" chart. */
export const PORTFOLIO: Asset[] = [
    asset('s-cash', { type: 'Bank', name: 'Savings and current accounts', grossValue: 40000 }),
    asset('s-gold', { type: 'Gold', name: 'Gold bars', grossValue: 50000 }),
    asset('s-stocks', { type: 'Stock', name: 'Brokerage account', grossValue: 200000, stockHoldingType: 'Short_Term' }),
    asset('s-ret', {
        type: 'Retirement',
        name: '401(k)',
        grossValue: 150000,
        retirementType: 'Voluntary',
        retirementAccountType: 'Taxable_401k',
    }),
    asset('s-crypto', { type: 'Crypto', name: 'Bitcoin', grossValue: 60000, cryptoIntent: 'Currency' }),
];

export interface CategoryRow {
    key: Category;
    label: string;
    color: string;
    value: number;
    exempt: number;
    zakatable: number;
    zakat: number;
    exemptReason?: string;
}

export interface Folio {
    rows: CategoryRow[];
    total: number;
    exempt: number;
    zakatable: number;
    zakat: number;
    nisab: number;
    rate: number;
    debts: number;
}

/** The chart's rows: each category's value, exempt part, zakatable part and Zakat. */
export function buildFolio(assets: Asset[] = PORTFOLIO, liabilities: Liability[] = [], madhab: Madhab = 'Hanafi'): Folio {
    const settings = sampleSettings(madhab);
    const summary = calculateDashboard(assets, liabilities, settings, SAMPLE_PRICES);
    const rows = new Map<Category, CategoryRow>();
    for (const c of CATEGORIES) rows.set(c.key, { ...c, value: 0, exempt: 0, zakatable: 0, zakat: 0 });
    for (const a of assets) {
        const v = calculateAssetNetValue(a, settings, SAMPLE_PRICES.exchangeRates, SAMPLE_PRICES);
        const r = rows.get(categoryOf(a))!;
        r.value += v.computedGrossInBase;
        r.exempt += v.deductible;
        r.zakatable += v.netZakatable;
        if (a.type === 'Retirement' && v.deductible > 0) r.exemptReason = 'Estimated tax and early-withdrawal penalty';
        if ((a.type === 'Gold' || a.type === 'Silver') && a.isJewelry && v.deductible > 0) r.exemptReason = 'Jewellery worn regularly';
    }
    const list = [...rows.values()].filter((r) => r.value > 0);
    for (const r of list) r.zakat = summary.isAboveNisab ? r.zakatable * summary.zakatRate : 0;
    return {
        rows: list,
        total: summary.totalGrossAssets,
        exempt: summary.totalDeductions,
        zakatable: summary.totalNetZakatableAssets,
        zakat: summary.zakatDue,
        nisab: summary.nisabThreshold,
        rate: summary.zakatRate,
        debts: summary.liabilityDeduction,
    };
}

// ─── Madhab demo ──────────────────────────────────────────

export const MADHAB_ASSETS: Asset[] = [
    asset('m-cash', { type: 'Bank', name: 'Savings', grossValue: 38000 }),
    asset('m-jewel', {
        type: 'Gold',
        name: 'Gold jewellery worn regularly (120 g, 21k)',
        grossValue: 0,
        weightGrams: 120,
        goldPurity: 21,
        isJewelry: true,
    }),
    asset('m-stocks', { type: 'Stock', name: 'Shares held to trade', grossValue: 22000, stockHoldingType: 'Short_Term' }),
];

export const MADHAB_LIABILITIES: Liability[] = [
    {
        id: 'm-mortgage',
        zakatYear: SAMPLE_YEAR,
        type: 'Mortgage',
        name: 'Home mortgage',
        currency: 'USD',
        totalAmount: 240000,
        monthlyPayment: 1500,
        isImmediate: false,
    },
    {
        id: 'm-card',
        zakatYear: SAMPLE_YEAR,
        type: 'Credit_Balance',
        name: 'Credit card due this month',
        currency: 'USD',
        totalAmount: 2400,
        monthlyPayment: 0,
        isImmediate: true,
    },
];

export const MADHABS: { key: Madhab; label: string; why: string }[] = [
    {
        key: 'Hanafi',
        label: 'Hanafi',
        why: 'Counts gold and silver you wear, and deducts a year of mortgage payments as well as bills due now.',
    },
    {
        key: 'Shafi',
        label: "Shafi'i",
        why: 'Exempts jewellery worn regularly, and deducts only debts that are due now.',
    },
    {
        key: 'Maliki',
        label: 'Maliki',
        why: 'Exempts jewellery worn regularly, and deducts only debts that are due now.',
    },
    {
        key: 'Hanbali',
        label: 'Hanbali',
        why: 'Exempts jewellery worn regularly, and deducts only debts that are due now.',
    },
];

export function madhabResult(madhab: Madhab) {
    const settings = sampleSettings(madhab);
    const summary = calculateDashboard(MADHAB_ASSETS, MADHAB_LIABILITIES, settings, SAMPLE_PRICES);
    const lines = MADHAB_ASSETS.map((a) => {
        const v = calculateAssetNetValue(a, settings, SAMPLE_PRICES.exchangeRates, SAMPLE_PRICES);
        return { id: a.id, name: a.name, value: v.computedGrossInBase, counted: v.netZakatable };
    });
    return { summary, lines };
}
