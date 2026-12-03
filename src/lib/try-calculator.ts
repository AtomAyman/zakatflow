/**
 * The try-it calculator on the public site: no sign-in, nothing stored.
 *
 * It covers the simple cases exactly and is honest about the one it can't:
 * long-term investments, whose Zakatable share depends on each company's
 * balance sheet. Those show as a range (none of it up to all of it) until the
 * person signs in and the app works out each holding.
 */

import { getZakatRate, calculateNisab } from './zakat-engine';
import type { CalcBasis, NisabStandard, PriceData } from './types';

export interface TryInput {
    currency: string;
    nisabStandard: NisabStandard;
    calculationBasis: CalcBasis;
    cash: number;           // cash and bank balances
    goldSilver: number;     // market value of gold and silver
    shortTerm: number;      // investments bought to sell within the year
    longTerm: number;       // investments held for the long term
    business: number;       // goods held for sale
    owedToYou: number;      // money owed to you that you expect back
    debtsDue: number;       // debts and bills due now
}

export interface TryResult {
    nisab: number;
    rate: number;
    /** Wealth counted in full, after debts due now. */
    countedWealth: number;
    /** Zakat on everything except long-term investments. */
    zakatExact: number;
    /** Up to this much more, for long-term investments. */
    longTermUpTo: number;
    /** Above Nisab without long-term investments. */
    aboveNisab: boolean;
    /** Above Nisab only once long-term investments are counted (in part or in full). */
    mayBeAboveNisab: boolean;
}

const clean = (n: number) => (Number.isFinite(n) && n > 0 ? n : 0);

export function tryCalculate(i: TryInput, prices: PriceData): TryResult {
    const rate = getZakatRate(i.calculationBasis);
    const nisab = calculateNisab(i.nisabStandard, prices, i.currency);
    const counted = Math.max(
        0,
        clean(i.cash) + clean(i.goldSilver) + clean(i.shortTerm) + clean(i.business) + clean(i.owedToYou) - clean(i.debtsDue)
    );
    const withAllLongTerm = counted + clean(i.longTerm);
    const aboveNisab = counted >= nisab && nisab > 0;
    const mayBeAboveNisab = !aboveNisab && withAllLongTerm >= nisab && nisab > 0;

    const zakatExact = aboveNisab ? counted * rate : 0;
    const longTermUpTo = aboveNisab || mayBeAboveNisab ? withAllLongTerm * rate - zakatExact : 0;

    return {
        nisab,
        rate,
        countedWealth: counted,
        zakatExact: round2(zakatExact),
        longTermUpTo: round2(longTermUpTo),
        aboveNisab,
        mayBeAboveNisab,
    };
}

function round2(n: number) {
    return Math.round(n * 100) / 100;
}
