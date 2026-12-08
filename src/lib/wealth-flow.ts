// Data for the dashboard's "Where your wealth goes" card (docs/brand §9).
// Groups the year's assets into the brand's fixed families and splits each
// one into Exempt, Zakat and Retained, so Flow, Breakdown and Donut all show
// the same numbers.

import { calculateAssetNetValue, ownershipFraction } from './zakat-engine';
import type { Asset, AssetType, DashboardSummary, PriceData, Settings } from './types';

export type WealthGroupKey = 'cash' | 'metals' | 'stocks' | 'retirement' | 'crypto' | 'other';

export interface WealthGroup {
    key: WealthGroupKey;
    label: string;
    /** CSS colour (a brand chart token). */
    color: string;
    gross: number;
    /** Not zakatable: tax and penalty on retirement funds, exempt jewellery, … */
    exempt: number;
    zakatable: number;
    /** This group's part of the Zakat due (after debts and the Nisab test). */
    zakat: number;
    /** What stays with the user from the zakatable part. */
    retained: number;
    /** Why part of it is exempt, for the tooltip. */
    exemptReason?: string;
}

export interface WealthFlow {
    groups: WealthGroup[];
    totalGross: number;
    totalExempt: number;
    totalZakatable: number;
    zakatDue: number;
}

const GROUP_OF: Record<AssetType, WealthGroupKey> = {
    Cash: 'cash',
    Bank: 'cash',
    Gold: 'metals',
    Silver: 'metals',
    Stock: 'stocks',
    Retirement: 'retirement',
    Crypto: 'crypto',
    Merchandise: 'other',
    Debt_Receivable: 'other',
    Real_Estate: 'other',
};

export const WEALTH_GROUPS: Record<WealthGroupKey, { label: string; color: string; exemptReason?: string }> = {
    cash: { label: 'Cash & bank', color: 'var(--chart-1)' },
    metals: { label: 'Gold & silver', color: 'var(--chart-2)', exemptReason: 'Jewellery worn regularly (your madhab)' },
    stocks: { label: 'Stocks & funds', color: 'var(--chart-3)', exemptReason: 'Company assets that aren’t zakatable' },
    retirement: { label: 'Retirement', color: 'var(--chart-4)', exemptReason: 'Estimated tax and early-withdrawal penalty' },
    crypto: { label: 'Crypto', color: 'var(--chart-5)' },
    other: { label: 'Property & other', color: 'var(--seq-4)', exemptReason: 'Property not held for sale' },
};

const ORDER: WealthGroupKey[] = ['cash', 'metals', 'stocks', 'retirement', 'crypto', 'other'];

export function wealthFlow(
    assets: Asset[],
    settings: Settings,
    prices: PriceData,
    dashboard: Pick<DashboardSummary, 'zakatDue'>
): WealthFlow {
    const sums = new Map<WealthGroupKey, { gross: number; exempt: number; zakatable: number }>();
    for (const asset of assets) {
        const { deductible, netZakatable, computedGrossInBase } = calculateAssetNetValue(
            asset,
            settings,
            prices.exchangeRates,
            prices
        );
        const mine = ownershipFraction(asset);
        const key = GROUP_OF[asset.type] ?? 'other';
        const s = sums.get(key) ?? { gross: 0, exempt: 0, zakatable: 0 };
        s.gross += computedGrossInBase * mine;
        s.exempt += deductible * mine;
        s.zakatable += netZakatable * mine;
        sums.set(key, s);
    }

    const totalZakatable = [...sums.values()].reduce((t, s) => t + s.zakatable, 0);
    // Debts and the Nisab test apply to the whole; share the Zakat out in proportion.
    const zakatShare = totalZakatable > 0 ? dashboard.zakatDue / totalZakatable : 0;

    const groups: WealthGroup[] = ORDER.filter((k) => (sums.get(k)?.gross ?? 0) > 0).map((key) => {
        const s = sums.get(key)!;
        const zakat = s.zakatable * zakatShare;
        return {
            key,
            ...WEALTH_GROUPS[key],
            gross: s.gross,
            exempt: s.exempt,
            zakatable: s.zakatable,
            zakat,
            retained: Math.max(0, s.zakatable - zakat),
        };
    });

    return {
        groups,
        totalGross: groups.reduce((t, g) => t + g.gross, 0),
        totalExempt: groups.reduce((t, g) => t + g.exempt, 0),
        totalZakatable,
        zakatDue: dashboard.zakatDue,
    };
}
