import { describe, it, expect } from 'vitest';
import { tryCalculate, type TryInput } from './try-calculator';
import type { PriceData } from './types';

const prices: PriceData = { goldPerGram: 100, silverPerGram: 1, exchangeRates: { USD: 1, CAD: 0.75 }, lastUpdated: '' };
const zero: TryInput = {
    currency: 'USD', nisabStandard: 'Gold', calculationBasis: 'Hijri',
    cash: 0, goldSilver: 0, shortTerm: 0, longTerm: 0, business: 0, owedToYou: 0, debtsDue: 0,
};

describe('try-it calculator', () => {
    it('works out Zakat on simple wealth above Nisab', () => {
        const r = tryCalculate({ ...zero, cash: 10000, debtsDue: 1000 }, prices);
        expect(r.nisab).toBeCloseTo(8748);
        expect(r.aboveNisab).toBe(true);
        expect(r.zakatExact).toBeCloseTo(225);
        expect(r.longTermUpTo).toBe(0);
    });

    it('shows long-term investments as "up to", never a guessed percentage', () => {
        const r = tryCalculate({ ...zero, cash: 10000, longTerm: 4000 }, prices);
        expect(r.zakatExact).toBeCloseTo(250);
        expect(r.longTermUpTo).toBeCloseTo(100);
    });

    it('flags when Nisab is reached only through long-term investments', () => {
        const r = tryCalculate({ ...zero, cash: 5000, longTerm: 5000 }, prices);
        expect(r.aboveNisab).toBe(false);
        expect(r.mayBeAboveNisab).toBe(true);
        expect(r.zakatExact).toBe(0);
        expect(r.longTermUpTo).toBeCloseTo(250);
    });

    it('converts Nisab into the chosen currency and ignores bad input', () => {
        const r = tryCalculate({ ...zero, currency: 'CAD', nisabStandard: 'Silver', cash: Number.NaN, goldSilver: -5 }, prices);
        expect(r.nisab).toBeCloseTo(816.48);
        expect(r.countedWealth).toBe(0);
        expect(r.aboveNisab).toBe(false);
    });

    it('uses the solar-year rate for the Gregorian calendar', () => {
        expect(tryCalculate({ ...zero, cash: 100000, calculationBasis: 'Gregorian' }, prices).zakatExact).toBeCloseTo(2577);
    });
});
