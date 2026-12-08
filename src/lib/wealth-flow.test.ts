import { describe, it, expect } from 'vitest';
import { calculateDashboard } from './zakat-engine';
import { wealthFlow } from './wealth-flow';
import type { Asset, PriceData, Settings } from './types';

const prices: PriceData = { goldPerGram: 100, silverPerGram: 1, exchangeRates: { USD: 1 }, lastUpdated: '' };
const settings: Settings = { madhab: 'Hanafi', nisabStandard: 'Silver', calculationBasis: 'Hijri', baseCurrency: 'USD', isUnderRetirementAge: true };

const a = (o: Partial<Asset>): Asset => ({
    id: Math.random().toString(36), zakatYear: '2026', type: 'Cash', name: 'x', currency: 'USD', grossValue: 0,
    zakatMethod: 'Market', valuationPercent: 100, isJewelry: false, isETF: false, deductibleTaxPenalty: 0, netZakatableValue: 0, ...o,
});

describe('wealthFlow', () => {
    it('groups assets into brand families and adds up to the dashboard', () => {
        const assets = [
            a({ type: 'Cash', grossValue: 10000 }),
            a({ type: 'Bank', grossValue: 5000 }),
            a({ type: 'Retirement', grossValue: 40000 }),
            a({ type: 'Crypto', grossValue: 2000 }),
        ];
        const dash = calculateDashboard(assets, [], settings, prices);
        const flow = wealthFlow(assets, settings, prices, dash);
        expect(flow.groups.map((g) => g.key)).toEqual(['cash', 'retirement', 'crypto']);
        const cash = flow.groups[0];
        expect(cash.gross).toBe(15000);
        expect(flow.totalGross).toBeCloseTo(dash.totalGrossAssets);
        expect(flow.totalZakatable).toBeCloseTo(dash.totalNetZakatableAssets);
        const zakat = flow.groups.reduce((t, g) => t + g.zakat, 0);
        expect(zakat).toBeCloseTo(dash.zakatDue);
        for (const g of flow.groups) expect(g.exempt + g.zakat + g.retained).toBeCloseTo(g.gross);
    });

    it('has no Zakat when below Nisab', () => {
        const assets = [a({ type: 'Cash', grossValue: 100 })];
        const dash = calculateDashboard(assets, [], settings, prices);
        const flow = wealthFlow(assets, settings, prices, dash);
        expect(flow.zakatDue).toBe(0);
        expect(flow.groups[0].retained).toBe(100);
    });
});
