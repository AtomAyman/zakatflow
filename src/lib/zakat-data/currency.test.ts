import { describe, expect, it } from 'vitest';
import { checkRates, convertToBase, effectiveRates, withUserRates } from './currency';

const rates = { USD: 1, CAD: 0.72 };

describe('convertToBase', () => {
    it('converts through USD', () => {
        expect(convertToBase(100, 'USD', 'CAD', rates)).toBeCloseTo(138.89, 2);
        expect(convertToBase(100, 'cad', 'CAD', rates)).toBe(100);
    });

    it('never treats a missing rate as 1:1', () => {
        expect(convertToBase(100000, 'PKR', 'USD', rates)).toBe(0);
        expect(convertToBase(100, 'USD', 'EGP', rates)).toBe(0);
    });
});

describe('user rates', () => {
    it('adds a rate given in the base currency, and it wins', () => {
        const r = withUserRates(rates, { PKR: 0.0049, CAD: 0.7 }, 'USD');
        expect(r.PKR).toBeCloseTo(0.0049, 6);
        expect(r.CAD).toBe(0.7);
        expect(convertToBase(100000, 'PKR', 'USD', r)).toBeCloseTo(490, 2);
    });

    it('scales by the base currency’s own rate', () => {
        // 1 PKR = 0.0068 CAD and 1 CAD = 0.72 USD
        const r = effectiveRates(rates, 'PKR=0.0068', 'CAD');
        expect(convertToBase(100000, 'PKR', 'CAD', r)).toBeCloseTo(680, 2);
    });

    it('leaves rates alone when the base has none', () => {
        expect(withUserRates(rates, { PKR: 1 }, 'EGP')).toEqual(rates);
    });
});

describe('checkRates', () => {
    it('lists currencies with no rate, the base included', () => {
        expect(checkRates(['USD', 'cad', 'PKR'], 'EGP', rates).missing).toEqual(['EGP', 'PKR']);
        expect(checkRates(['USD'], 'USD', rates).missing).toEqual([]);
    });
});
