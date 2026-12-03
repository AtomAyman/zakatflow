/**
 * Currency conversion: the one place the app turns an amount in one currency
 * into another.
 *
 * MULTI-CURRENCY SEAM. The backend is adding multi-currency support (rates
 * dated to the user's Zakat date, published with the dataset). When it lands,
 * swap the body of `convertToBase` and the source of `ExchangeRates` here;
 * every screen and the Zakat engine already go through this function.
 *
 * Today: `rates` maps a currency code to the USD value of one unit
 * (e.g. { USD: 1, CAD: 0.73 }), fetched by /api/prices.
 */

export type ExchangeRates = Record<string, number>;

export interface ConversionCheck {
    /** Currencies used by the user's data that have no rate. */
    missing: string[];
}

/** Whether we have a USD value for this currency. USD itself always does. */
export function hasRate(code: string, rates: ExchangeRates): boolean {
    const c = code.toUpperCase();
    return c === 'USD' || rates[c] > 0;
}

/**
 * Amount in `from` as an amount in `to`. A currency with no rate is never
 * guessed as 1:1 (that turned PKR 100,000 into USD 100,000): it converts to 0,
 * and `checkRates` lists it so the screens ask for a rate and Finalize waits.
 */
export function convertToBase(amount: number, from: string, to: string, rates: ExchangeRates): number {
    const f = (from || to).toUpperCase();
    const t = to.toUpperCase();
    if (!amount || f === t) return amount;
    if (!hasRate(f, rates) || !hasRate(t, rates)) return 0;
    const fromUsd = f === 'USD' ? 1 : rates[f];
    const toUsd = t === 'USD' ? 1 : rates[t];
    return (amount * fromUsd) / toUsd;
}

/**
 * Adds the user's own rates ("1 PKR = 0.0049 USD" when USD is the base) to the
 * published ones. The user's rate wins. Needs a rate for the base currency.
 */
export function withUserRates(rates: ExchangeRates, userRates: Record<string, number>, base: string): ExchangeRates {
    const b = base.toUpperCase();
    const baseUsd = b === 'USD' ? 1 : rates[b];
    if (!(baseUsd > 0)) return rates;
    const out: ExchangeRates = { ...rates };
    for (const [code, value] of Object.entries(userRates)) {
        if (value > 0 && code.toUpperCase() !== b) out[code.toUpperCase()] = value * baseUsd;
    }
    return out;
}

const CURRENCY = /^[A-Z]{3}$/;

/** "PKR=0.0049; EGP=0.028" → { PKR: 0.0049, EGP: 0.028 }. Bad entries are dropped. */
export function parseFxRates(text: string | undefined): Record<string, number> {
    const out: Record<string, number> = {};
    for (const part of (text ?? '').split(/[;,\n]/)) {
        const [code, value] = part.split('=').map((x) => x?.trim());
        const c = (code ?? '').toUpperCase();
        const v = Number(value);
        if (CURRENCY.test(c) && Number.isFinite(v) && v > 0) out[c] = v;
    }
    return out;
}

/** Which currencies can't be converted with the rates we have (shown as a warning, never guessed silently). */
export function checkRates(currencies: Iterable<string>, base: string, rates: ExchangeRates): ConversionCheck {
    const missing = new Set<string>();
    for (const c of [...currencies, base]) {
        if (c && !hasRate(c, rates)) missing.add(c.toUpperCase());
    }
    return { missing: [...missing].sort() };
}

/** The rates the app calculates with: published ones plus the user's own (Settings → My Exchange Rates). */
export function effectiveRates(rates: ExchangeRates, fxRatesSetting: string | undefined, base: string): ExchangeRates {
    return withUserRates(rates, parseFxRates(fxRatesSetting), base || 'USD');
}

// ─── Locked rates ─────────────────────────────────────────
//
// An amount in another currency converts once, when the user enters it, and
// keeps that rate: its value in the home currency doesn't move each time the
// app opens. The lock changes only when the amount or currency is edited, the
// home currency changes, or (for a rate the user typed) the user changes it.

/** The lock stored on an asset or debt (sheet columns "Locked Rate" …). */
export interface RateLockFields {
    /** Units of `lockedRateTo` per one unit of the item's currency. */
    lockedRate?: number;
    /** Home currency when the rate was locked. */
    lockedRateTo?: string;
    /** Day of the rate, YYYY-MM-DD. */
    lockedRateDate?: string;
    /** 'Published rate' (backend dataset), 'Market rate' (app price feed) or 'Your rate'. */
    lockedRateSource?: string;
    /** From an official source (central bank, or the user's own rate). */
    lockedRateOfficial?: boolean;
    /** Where the rate came from, e.g. "CAD 1 = USD 0.7310 (Bank of Canada daily rate, 2026-12-01)". */
    lockedRateNote?: string;
}

export const USER_RATE_SOURCE = 'Your rate';
export const MARKET_RATE_SOURCE = 'Market rate';
export const PUBLISHED_RATE_SOURCE = 'Published rate';

/** Locks at the backend's published rates; set once its engine and rates load. */
type PublishedLocker = (from: string, to: string) => { rate: number; to: string; date: string; official: boolean; note?: string } | null;
let publishedLocker: PublishedLocker | null = null;
export function setPublishedLocker(fn: PublishedLocker | null): void {
    publishedLocker = fn;
}

const ISO_DAY = /^\d{4}-\d{2}-\d{2}$/;

function fmtRate(r: number): string {
    return r >= 100 ? r.toFixed(2) : r >= 1 ? r.toFixed(4) : r.toPrecision(4);
}

function dayOf(asOf: string | undefined): string {
    const d = (asOf ?? '').slice(0, 10);
    return ISO_DAY.test(d) ? d : new Date().toISOString().slice(0, 10);
}

/**
 * The rate to lock for `currency` into `base`: the user's own rate first, then
 * the published one. Null when neither exists (the app asks for a rate, never
 * guesses) or the item is already in the home currency.
 */
export function lockFor(
    currency: string,
    base: string,
    rates: ExchangeRates,
    fxRatesSetting: string | undefined,
    asOf?: string
): Required<RateLockFields> | null {
    const c = (currency || base).toUpperCase();
    const b = (base || 'USD').toUpperCase();
    if (c === b) return null;
    const user = parseFxRates(fxRatesSetting)[c];
    if (user > 0) {
        return {
            lockedRate: user,
            lockedRateTo: b,
            lockedRateDate: dayOf(asOf),
            lockedRateSource: USER_RATE_SOURCE,
            lockedRateOfficial: true,
            lockedRateNote: `${c} 1 = ${b} ${fmtRate(user)} (your rate)`,
        };
    }
    // The backend's published rates first: official sources, with their source named.
    const pub = publishedLocker?.(c, b);
    if (pub && pub.rate > 0 && Number.isFinite(pub.rate) && pub.to.toUpperCase() === b && ISO_DAY.test(pub.date)) {
        return {
            lockedRate: pub.rate,
            lockedRateTo: b,
            lockedRateDate: pub.date,
            lockedRateSource: PUBLISHED_RATE_SOURCE,
            lockedRateOfficial: pub.official,
            lockedRateNote: pub.note ?? '',
        };
    }
    // Otherwise the app's live market feed: not an official rate, and marked so.
    if (!hasRate(c, rates) || !hasRate(b, rates)) return null;
    const rate = convertToBase(1, c, b, rates);
    if (!(rate > 0) || !Number.isFinite(rate)) return null;
    const date = dayOf(asOf);
    return {
        lockedRate: rate,
        lockedRateTo: b,
        lockedRateDate: date,
        lockedRateSource: MARKET_RATE_SOURCE,
        lockedRateOfficial: false,
        lockedRateNote: `${c} 1 = ${b} ${fmtRate(rate)} (market rate, ${date})`,
    };
}

/** The item's locked rate into `base`, or undefined when it has none that applies. */
export function lockedRateInto(item: RateLockFields & { currency: string }, base: string): number | undefined {
    const b = (base || 'USD').toUpperCase();
    if ((item.currency || b).toUpperCase() === b) return undefined;
    const r = item.lockedRate;
    if (!(typeof r === 'number' && r > 0 && Number.isFinite(r))) return undefined;
    return (item.lockedRateTo ?? '').toUpperCase() === b ? r : undefined;
}

/** `amount` (in the item's currency) in `base`: at the locked rate when there is one, else at today's rate. */
export function itemToBase(
    amount: number,
    item: RateLockFields & { currency: string },
    base: string,
    rates: ExchangeRates
): number {
    const lr = lockedRateInto(item, base);
    if (lr !== undefined) return amount * lr;
    return convertToBase(amount, item.currency || base, base, rates);
}

const NO_LOCK: RateLockFields = {
    lockedRate: undefined,
    lockedRateTo: undefined,
    lockedRateDate: undefined,
    lockedRateSource: undefined,
    lockedRateOfficial: undefined,
    lockedRateNote: undefined,
};

/**
 * The item as it should be saved. A new item, or one whose currency or amount
 * changed, gets today's rate; otherwise the lock it has stays. Items in the
 * home currency carry no lock. With no rate to lock, any old lock is dropped
 * and the screens ask for a rate.
 */
export function withRateLock<T extends RateLockFields & { currency: string }>(
    item: T,
    prev: T | undefined,
    amountsOf: (x: T) => number[],
    ctx: { base: string; rates: ExchangeRates; fxRates?: string; asOf?: string }
): T {
    const base = (ctx.base || 'USD').toUpperCase();
    if ((item.currency || base).toUpperCase() === base) {
        return item.lockedRate === undefined && item.lockedRateTo === undefined ? item : { ...item, ...NO_LOCK };
    }
    const unchanged =
        prev !== undefined &&
        (prev.currency || base).toUpperCase() === (item.currency || base).toUpperCase() &&
        amountsOf(prev).every((v, i) => v === amountsOf(item)[i]);
    if (unchanged && lockedRateInto(prev, base) !== undefined) {
        return {
            ...item,
            lockedRate: prev.lockedRate,
            lockedRateTo: prev.lockedRateTo,
            lockedRateDate: prev.lockedRateDate,
            lockedRateSource: prev.lockedRateSource,
            lockedRateOfficial: prev.lockedRateOfficial,
            lockedRateNote: prev.lockedRateNote,
        };
    }
    const lock = lockFor(item.currency, base, ctx.rates, ctx.fxRates, ctx.asOf);
    return lock ? { ...item, ...lock } : { ...item, ...NO_LOCK };
}

/**
 * Whether a saved item needs a (new) lock: it has none into the home currency
 * though a rate exists, or it was locked at the user's own rate and they've
 * since changed that rate. Used after loading and after settings change; a
 * market-rate lock is never refreshed here, so values don't move on open.
 */
export function needsRelock(
    item: RateLockFields & { currency: string },
    ctx: { base: string; rates: ExchangeRates; fxRates?: string }
): boolean {
    const base = (ctx.base || 'USD').toUpperCase();
    const c = (item.currency || base).toUpperCase();
    if (c === base) return false;
    const current = lockedRateInto(item, base);
    if (current === undefined) return lockFor(c, base, ctx.rates, ctx.fxRates) !== null;
    if (item.lockedRateSource === USER_RATE_SOURCE) {
        const user = parseFxRates(ctx.fxRates)[c];
        return user > 0 && user !== current;
    }
    return false;
}

/** Human line for a lock, e.g. "1 GBP = 1.7857 CAD, locked 2026-12-03 (market rate)". */
export function describeLock(item: RateLockFields & { currency: string }, base: string): string | null {
    const r = lockedRateInto(item, base);
    if (r === undefined) return null;
    const rate = fmtRate(r);
    const src =
        item.lockedRateSource === USER_RATE_SOURCE ? 'your rate' : item.lockedRateSource === PUBLISHED_RATE_SOURCE ? 'published rate' : 'market rate';
    const when = item.lockedRateDate ? ` ${item.lockedRateDate}` : '';
    return `1 ${item.currency.toUpperCase()} = ${rate} ${base.toUpperCase()}, locked${when} (${src})`;
}
