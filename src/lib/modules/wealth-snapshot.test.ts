import { describe, it, expect } from 'vitest';
import { buildWealthSnapshot, WEALTH_SNAPSHOT_VERSION } from './wealth-snapshot';
import type { Asset, Liability, PriceData, Settings } from '../types';

const prices: PriceData = { goldPerGram: 100, silverPerGram: 1, exchangeRates: { USD: 1 }, lastUpdated: '' };
const settings: Settings = {
    madhab: 'Hanafi', nisabStandard: 'Gold', calculationBasis: 'Hijri', baseCurrency: 'USD', isUnderRetirementAge: true,
};
const asset = (o: Partial<Asset>): Asset => ({
    id: 'a', zakatYear: '2026', type: 'Bank', name: 'Joint checking', currency: 'USD', grossValue: 0,
    zakatMethod: 'Market', valuationPercent: 100, deductibleTaxPenalty: 0, netZakatableValue: 0, ...o,
});
const liability = (o: Partial<Liability>): Liability => ({
    id: 'l', zakatYear: '2026', type: 'Mortgage', name: 'Home', currency: 'USD', totalAmount: 0, monthlyPayment: 0, ...o,
});

describe('buildWealthSnapshot v2', () => {
    it('reports your share of joint assets and debts, with the full figure alongside', () => {
        const snap = buildWealthSnapshot({
            assets: [
                asset({ id: 'joint', grossValue: 40_000, ownership: 'Joint', ownershipShare: 25, coOwnerName: 'Sara' }),
                asset({ id: 'mine', grossValue: 10_000 }),
            ],
            liabilities: [liability({ totalAmount: 200_000, ownership: 'Joint' })],
            settings, prices, years: ['2026'],
        });
        expect(snap.version).toBe(WEALTH_SNAPSHOT_VERSION);
        expect(snap.version).toBe(2);
        expect(snap.assets[0]).toMatchObject({ valueInBase: 10_000, fullValueInBase: 40_000, ownershipShare: 0.25, coOwnerName: 'Sara' });
        expect(snap.assets[1]).toMatchObject({ valueInBase: 10_000, fullValueInBase: 10_000, ownershipShare: 1 });
        expect(snap.assets[1].coOwnerName).toBeUndefined();
        expect(snap.liabilities[0]).toMatchObject({ amountInBase: 100_000, fullAmountInBase: 200_000, ownershipShare: 0.5 });
        expect(snap.totals).toEqual({ assets: 20_000, liabilities: 100_000 });
    });
});
