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
 *   Approaches B and C (Settings → Calculation rules) send it as not due this year.
 * - Joint items: only the user's share is sent (amount and weight), named so.
 * - Real estate: sent as Other, 100% when held to sell, 0% when kept.
 * - Jewelry and debt rules set apart from the madhab are applied here, since the
 *   engine only knows the madhab: exempt jewelry goes in at 0%; "12 months" or
 *   "due now" debts are sent so the engine's madhab rule gives that result.
 */

import type { Asset, Liability, PriceData, Settings } from '../types';
import { assetGrossInBase, calculateAssetNetValue, ownershipFraction, resolveRules } from '../zakat-engine';
import { estimateRetirementNets, type RetirementNet } from '../retirement-tax';
import { effectiveRates } from './currency';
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
    Real_Estate: 'Property',
};

const scaleMoney = (m: Money, f: number): Money => (f === 1 ? m : { ...m, amount: m.amount * f });

/** "Joint checking (my 50%)" for joint items; the name as is otherwise. */
function shareName(name: string, item: { ownership?: string }, f: number): string {
    return item.ownership === 'Joint' ? `${name} (my ${Math.round(f * 1000) / 10}%)`.slice(0, 200) : name;
}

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

export function toZakatAsset(a: Asset, settings: Settings, rates: Record<string, number>, prices?: PriceData, retirementNets?: Map<string, RetirementNet>): ZakatAssetInput {
    const base = settings.baseCurrency || 'USD';
    const f = ownershipFraction(a);
    const rules = resolveRules(settings);
    const head = {
        id: a.id.slice(0, 100),
        name: shareName((a.name?.trim() || LABELS[a.type] || a.type).slice(0, 200), a, f),
    };
    const value = scaleMoney(money(a, base), f);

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
            // Worn jewelry the user's rule exempts: sent at 0% with the reason.
            if (a.isJewelry && rules.jewelryRule === 'Exempt' && settings.madhab === 'Hanafi') {
                return { ...head, kind: 'Other', value: weightValue(a, settings, rates, prices, f) ?? value, share: { percent: 0, basis: 'Your figure', source: 'Worn jewelry: exempt under your settings' } };
            }
            // Zakatable under the user's rule where the madhab would exempt it: not flagged
            // as jewelry, so the engine counts it. Otherwise the flag is sent as before.
            const madhabExempts = resolveRules({ madhab: settings.madhab }).jewelryRule === 'Exempt';
            const jewelry = a.isJewelry && !(madhabExempts && rules.jewelryRule === 'Zakatable') ? { jewelry: true } : {};
            if (!a.isETF && finite(a.weightGrams) && a.weightGrams > 0) {
                return {
                    ...head,
                    kind: a.type,
                    weight: {
                        amount: a.weightGrams * f,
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
            const local = calculateAssetNetValue(a, settings, rates, prices, retirementNets);
            // Approach B (noted, paid on access) and C (not until penalty-free): not due this year.
            const deferred = local.deferredZakatable !== undefined;
            const notYet = rules.retirementApproach === 'Penalty_Free' && local.netZakatable === 0 && local.computedGrossInBase > 0;
            const zakatableInBase = deferred ? local.deferredZakatable! : local.netZakatable;
            const ratio = local.computedGrossInBase > 0 ? zakatableInBase / local.computedGrossInBase : 0;
            return {
                ...head,
                kind: 'Account',
                value,
                account: {
                    zakatable: { amount: Math.max(0, value.amount * ratio), currency: value.currency, ...(value.locked ? { locked: value.locked } : {}) },
                    due: !deferred && !notYet,
                    approximate: true,
                    ...(deferred ? { lockedReason: 'Noted this year; paid when you take the money out (your setting).' } : {}),
                    ...(notYet ? { lockedReason: 'Not due while an early-withdrawal penalty applies (your setting).' } : {}),
                },
            };
        }
        case 'Real_Estate': {
            return {
                ...head,
                kind: 'Other',
                value,
                share: a.isForSale
                    ? { percent: 100, basis: 'Your figure', source: 'Property held to sell: full market value' }
                    : { percent: 0, basis: 'Your figure', source: 'Home or rental kept: the property itself is not Zakatable' },
            };
        }
        default:
            return { ...head, kind: 'Other', value, share: { percent: finite(a.valuationPercent) ? a.valuationPercent : 100, basis: 'Your figure' } };
    }
}

export function toZakatLiability(l: Liability, base: string, settings?: Settings): ZakatLiabilityInput | null {
    const f = ownershipFraction(l);
    const total = finite(l.totalAmount) ? l.totalAmount * f : 0;
    const monthly = finite(l.monthlyPayment) && l.monthlyPayment > 0 ? l.monthlyPayment * f : 0;
    let dueNow = !!l.isImmediate;
    let amount = total;
    let monthlyPayment: number | undefined = monthly || undefined;
    if (settings?.debtRule) {
        const madhabTwelve = resolveRules({ madhab: settings.madhab }).debtRule === 'Twelve_Months';
        if (settings.debtRule === 'Due_Now' && madhabTwelve && !dueNow) {
            // Only debts due now count under the user's rule: this one isn't.
            return null;
        }
        if (settings.debtRule === 'Twelve_Months' && !madhabTwelve && !dueNow && monthly > 0) {
            // The madhab would skip it; the user's rule deducts 12 months of payments.
            dueNow = true;
            amount = Math.min(total, Math.max(0, monthly - (finite(l.monthlyInterest) ? Math.max(0, l.monthlyInterest) * f : 0)) * 12);
            monthlyPayment = undefined;
        }
    }
    return {
        id: l.id.slice(0, 100),
        name: shareName((l.name?.trim() || l.type.replace(/_/g, ' ')).slice(0, 200), l, f),
        kind: l.type,
        total: { amount, currency: (l.currency || base).toUpperCase(), ...lockOf(l, base) },
        dueNow,
        ...(monthlyPayment ? { monthlyPayment } : {}),
        ...(monthlyPayment && finite(l.monthlyInterest) && l.monthlyInterest >= 0 ? { monthlyInterest: Math.min(l.monthlyInterest * f, monthlyPayment) } : {}),
    };
}

/** Gold/silver by weight, valued in its own currency at today's price, for items sent as Other. */
function weightValue(a: Asset, settings: Settings, rates: Record<string, number>, prices: PriceData | undefined, f: number): Money | undefined {
    if (a.isETF || !finite(a.weightGrams) || !(a.weightGrams > 0)) return undefined;
    const local = calculateAssetNetValue({ ...a, isJewelry: false }, settings, rates, prices);
    return { amount: local.computedGrossInBase * f, currency: (settings.baseCurrency || 'USD').toUpperCase() };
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
    // Retirement tax for all accounts together (stacked), as on the dashboard.
    const fx = effectiveRates(rates, settings.fxRates, settings.baseCurrency);
    const retirementNets = estimateRetirementNets(assets, settings, fx, (x) => assetGrossInBase(x, settings, fx, prices));
    return {
        settings: {
            baseCurrency: base,
            asOf,
            calendar: settings.calculationBasis,
            nisabStandard: settings.nisabStandard,
            madhab: settings.madhab,
            ...(Object.keys(userRates).length ? { userRates } : {}),
        },
        assets: assets.map((a) => toZakatAsset(a, settings, rates, prices, retirementNets)),
        liabilities: liabilities.map((l) => toZakatLiability(l, base, settings)).filter((l): l is ZakatLiabilityInput => l !== null),
    };
}
