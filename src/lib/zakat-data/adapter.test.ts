import { describe, it, expect } from 'vitest';
import { parseFxRates, serializeFxRates, toZakatAsset, toZakatInput, toZakatLiability } from './adapter';
import { DEFAULT_SETTINGS, type Asset, type Liability, type Settings } from '../types';

const settings: Settings = { ...DEFAULT_SETTINGS, baseCurrency: 'CAD', madhab: 'Hanafi', nisabStandard: 'Silver', calculationBasis: 'Hijri' };

const asset = (over: Partial<Asset>): Asset => ({
    id: 'a1',
    zakatYear: '2026',
    type: 'Cash',
    name: 'Wallet',
    currency: 'CAD',
    grossValue: 1000,
    zakatMethod: 'Market',
    valuationPercent: 100,
    deductibleTaxPenalty: 0,
    netZakatableValue: 0,
    ...over,
});

describe('exchange rates the user typed', () => {
    it('parses and drops bad entries', () => {
        expect(parseFxRates('pkr=0.0049; EGP = 0.028, XX=1, USD=-2, EUR=abc')).toEqual({ PKR: 0.0049, EGP: 0.028 });
        expect(parseFxRates(undefined)).toEqual({});
    });
    it('round-trips', () => {
        expect(parseFxRates(serializeFxRates({ PKR: 0.0049, EGP: 0.028 }))).toEqual({ PKR: 0.0049, EGP: 0.028 });
    });
});

describe('assets', () => {
    it('keeps cash in its own currency for the engine to convert', () => {
        expect(toZakatAsset(asset({ currency: 'usd', grossValue: 3000 }), settings, {})).toEqual({
            id: 'a1',
            name: 'Wallet',
            kind: 'Cash',
            value: { amount: 3000, currency: 'USD' },
        });
    });

    it('sends gold by weight with its karat', () => {
        const a = toZakatAsset(asset({ type: 'Gold', weightGrams: 58.3, goldPurity: 22, isJewelry: true }), settings, {});
        expect(a).toMatchObject({ kind: 'Gold', jewelry: true, weight: { amount: 58.3, unit: 'grams', karat: 22 } });
        expect(a.value).toBeUndefined();
    });

    it('sends a verified filings figure as calculated', () => {
        const a = toZakatAsset(
            asset({ type: 'Stock', stockHoldingType: 'Long_Term', zakatMethod: 'Filings', zakatableAssetPercent: 22.5, filingPeriodEnd: '2026-09-27' }),
            settings,
            {}
        );
        expect(a.share).toEqual({ percent: 22.5, basis: 'Calculated', verified: true, source: 'Balance sheet, 2026-09-27' });
    });

    it('sends no share for a holding without a figure, so the engine says it is not calculated', () => {
        const pending = toZakatAsset(asset({ type: 'Stock', stockHoldingType: 'Long_Term', zakatMethod: 'Filings' }), settings, {});
        expect(pending.share).toBeUndefined();
        // The old engine's silent 40% default for Manual without a figure doesn't carry over.
        const manual = toZakatAsset(asset({ type: 'Stock', stockHoldingType: 'Long_Term', zakatMethod: 'Manual' }), settings, {});
        expect(manual.share).toBeUndefined();
    });

    it('labels the 30% estimate as an estimate', () => {
        const a = toZakatAsset(asset({ type: 'Stock', stockHoldingType: 'Long_Term', zakatMethod: 'Passive_Proxy' }), settings, {});
        expect(a.share).toMatchObject({ percent: 30, basis: 'Estimated' });
    });

    it('counts trading stock in full', () => {
        expect(toZakatAsset(asset({ type: 'Stock', stockHoldingType: 'Short_Term' }), settings, {})).toMatchObject({ kind: 'Stock', holding: 'Trading' });
    });

    it('marks a mandatory pension', () => {
        expect(toZakatAsset(asset({ type: 'Retirement', retirementType: 'Mandatory' }), settings, {})).toMatchObject({
            kind: 'Account',
            mandatoryRetirement: true,
        });
    });

    it('names an unnamed item by its type', () => {
        expect(toZakatAsset(asset({ type: 'Bank', name: '  ' }), settings, {}).name).toBe('Bank account');
    });
});

describe('liabilities', () => {
    const l: Liability = { id: 'l1', zakatYear: '2026', type: 'Mortgage', name: 'Home', currency: 'CAD', totalAmount: 300000, monthlyPayment: 2000 };
    it('passes long-term debts with their monthly payment', () => {
        expect(toZakatLiability(l, 'CAD')).toEqual({
            id: 'l1',
            name: 'Home',
            kind: 'Mortgage',
            total: { amount: 300000, currency: 'CAD' },
            dueNow: false,
            monthlyPayment: 2000,
        });
    });
    it('leaves out a missing monthly payment so the engine asks for it', () => {
        expect(toZakatLiability({ ...l, monthlyPayment: 0 }, 'CAD').monthlyPayment).toBeUndefined();
    });
});

describe('whole input', () => {
    it('carries the settings and the user’s own rates', () => {
        const input = toZakatInput({
            settings: { ...settings, fxRates: 'PKR=0.0049' },
            assets: [asset({})],
            liabilities: [],
            asOf: '2026-12-01',
            rates: {},
        });
        expect(input.settings).toEqual({
            baseCurrency: 'CAD',
            asOf: '2026-12-01',
            calendar: 'Hijri',
            nisabStandard: 'Silver',
            madhab: 'Hanafi',
            userRates: { PKR: 0.0049 },
        });
    });
});
