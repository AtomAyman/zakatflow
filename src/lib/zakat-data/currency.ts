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
