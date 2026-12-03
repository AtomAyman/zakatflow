/**
 * Turns the app's Settings, Assets and Liabilities into the backend
 * whole-wealth engine's input (see whole-wealth-types.ts).
 *
 * Rules:
 * - Amounts go in their own currency; the engine converts at the Zakat date's
 *   official rate and never guesses a missing one.
 * - A long-term holding's share is passed only when the user has one:
 *   verified filings ("Calculated"), a figure they typed ("Your figure"), or
 *   the 30% estimate they chose ("Estimated"). Otherwise none is sent and the
 *   engine reports the holding as not calculated.
 * - Retirement accounts: the app's account rules (tax and penalty on early
 *   withdrawal) give the share in hand; the engine converts it. Marked approximate.
 */

import type { Asset, Liability, PriceData, Settings } from '../types';
import { calculateAssetNetValue } from '../zakat-engine';
import type { LockedRate, Money, ZakatAssetInput, ZakatInput, ZakatLiabilityInput } from './whole-wealth-types';
import { lockedRateInto, parseFxRates, USER_RATE_SOURCE, type RateLockFields } from './currency';

const LABELS: Record<string, string> = {
    Cash: 'Cash',
    Bank: 'Bank account',
    Stock: 'Investment',
    Crypto: 'Crypto',
    Retirement: 'Retirement account',
    Gold: 'Gold',
    Silver: 'Silver',
    Merchandise: 'Business stock',
    Debt_Receivable: 'Money owed to me',
};

export { parseFxRates };

export function serializeFxRates(rates: Record<string, number>): string {
    return Object.keys(rates)
        .sort()
        .map((c) => `${c}=${rates[c]}`)
        .join('; ');
}

const finite = (n: unknown): n is number => typeof n === 'number' && Number.isFinite(n);

/** The item's locked rate in the engine's shape, when it has one into the home currency. */
function lockOf(item: RateLockFields & { currency: string }, base: string): { locked: LockedRate } | Record<string, never> {
    const rate = lockedRateInto(item, base);
    if (rate === undefined || !item.lockedRateDate || !/^\d{4}-\d{2}-\d{2}$/.test(item.lockedRateDate)) return {};
    // Locks saved before these fields existed: the user's own rate counts as official, a market quote doesn't.
    const official = item.lockedRateOfficial ?? item.lockedRateSource === USER_RATE_SOURCE;
    const note = (item.lockedRateNote ?? '').slice(0, 300);
    return {
        locked: { rate, to: base.toUpperCase(), date: item.lockedRateDate, official, ...(note ? { note } : {}) },
    };
}

function money(a: { grossValue: number; currency: string } & RateLockFields, base: string): Money {
    return { amount: finite(a.grossValue) ? a.grossValue : 0, currency: (a.currency || base).toUpperCase(), ...lockOf(a, base) };
}

export function toZakatAsset(a: Asset, settings: Settings, rates: Record<string, number>, prices?: PriceData): ZakatAssetInput {
    const base = settings.baseCurrency || 'USD';
    const head = {
        id: a.id.slice(0, 100),
        name: (a.name?.trim() || LABELS[a.type] || a.type).slice(0, 200),
    };
    const value = money(a, base);

    switch (a.type) {
        case 'Cash':
        case 'Bank':
        case 'Merchandise':
            return { ...head, kind: a.type, value };
        case 'Crypto':
            return { ...head, kind: 'Crypto', value, ...(a.cryptoIntent ? { cryptoIntent: a.cryptoIntent } : {}) };
        case 'Debt_Receivable':
            return { ...head, kind: 'Debt_Receivable', value, ...(a.debtStrength ? { debtStrength: a.debtStrength } : {}) };
        case 'Gold':
        case 'Silver': {
            const jewelry = a.isJewelry ? { jewelry: true } : {};
            if (!a.isETF && finite(a.weightGrams) && a.weightGrams > 0) {
                return {
                    ...head,
                    kind: a.type,
                    weight: {
                        amount: a.weightGrams,
                        unit: 'grams',
                        ...(a.type === 'Gold' && finite(a.goldPurity) && a.goldPurity > 0 ? { karat: a.goldPurity } : {}),
                    },
                    ...jewelry,
                };
            }
            return { ...head, kind: a.type, value, ...jewelry };
        }
        case 'Stock': {
            if (a.stockHoldingType !== 'Long_Term') return { ...head, kind: 'Stock', holding: 'Trading', value };
            const pct = a.zakatableAssetPercent;
            let share: ZakatAssetInput['share'];
            if (a.zakatMethod === 'Filings' && finite(pct)) {
                share = {
                    percent: pct,
                    basis: 'Calculated',
                    verified: true,
                    ...(a.filingPeriodEnd ? { source: `Balance sheet, ${a.filingPeriodEnd}` } : {}),
                };
            } else if (a.zakatMethod === 'Manual' && finite(pct)) {
                share = { percent: pct, basis: 'Your figure' };
            } else if (a.zakatMethod === 'Passive_Proxy') {
                share = { percent: 30, basis: 'Estimated', source: 'The 30% estimate you chose' };
            } else if (a.zakatMethod === 'Commodity_ETF') {
                share = { percent: 100, basis: 'Estimated', source: 'Commodity fund, counted in full' };
            }
            return { ...head, kind: 'Stock', holding: 'Long_Term', value, ...(share ? { share } : {}) };
        }
        case 'Retirement': {
            if (a.retirementType === 'Mandatory') return { ...head, kind: 'Account', value, mandatoryRetirement: true };
            const local = calculateAssetNetValue(a, settings, rates, prices);
            const ratio = local.computedGrossInBase > 0 ? local.netZakatable / local.computedGrossInBase : 0;
            return {
                ...head,
                kind: 'Account',
                value,
                account: {
                    zakatable: { amount: Math.max(0, value.amount * ratio), currency: value.currency, ...(value.locked ? { locked: value.locked } : {}) },
                    due: true,
                    approximate: true,
                },
            };
        }
        default:
            return { ...head, kind: 'Other', value, share: { percent: finite(a.valuationPercent) ? a.valuationPercent : 100, basis: 'Your figure' } };
    }
}

export function toZakatLiability(l: Liability, base: string): ZakatLiabilityInput {
    return {
        id: l.id.slice(0, 100),
        name: (l.name?.trim() || l.type.replace(/_/g, ' ')).slice(0, 200),
        kind: l.type,
        total: { amount: finite(l.totalAmount) ? l.totalAmount : 0, currency: (l.currency || base).toUpperCase(), ...lockOf(l, base) },
        dueNow: !!l.isImmediate,
        ...(finite(l.monthlyPayment) && l.monthlyPayment > 0 ? { monthlyPayment: l.monthlyPayment } : {}),
    };
}

export function toZakatInput(args: {
    settings: Settings;
    assets: Asset[];
    liabilities: Liability[];
    /** Zakat date, YYYY-MM-DD. */
    asOf: string;
    /** The app's rates, used only for the retirement-account rules. */
    rates: Record<string, number>;
    prices?: PriceData;
}): ZakatInput {
    const { settings, assets, liabilities, asOf, rates, prices } = args;
    const base = (settings.baseCurrency || 'USD').toUpperCase();
    const userRates = parseFxRates(settings.fxRates);
    return {
        settings: {
            baseCurrency: base,
            asOf,
            calendar: settings.calculationBasis,
            nisabStandard: settings.nisabStandard,
            madhab: settings.madhab,
            ...(Object.keys(userRates).length ? { userRates } : {}),
        },
        assets: assets.map((a) => toZakatAsset(a, settings, rates, prices)),
        liabilities: liabilities.map((l) => toZakatLiability(l, base)),
    };
}
