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

export function convertToBase(amount: number, from: string, to: string, rates: ExchangeRates): number {
    if (!amount || from === to) return amount;
    const fromUsd = rates[from] ?? 1;
    const toUsd = rates[to] ?? 1;
    return (amount * fromUsd) / toUsd;
}

/** Which currencies can't be converted with the rates we have (shown as a warning, never guessed silently). */
export function checkRates(currencies: Iterable<string>, base: string, rates: ExchangeRates): ConversionCheck {
    const missing = new Set<string>();
    for (const c of [...currencies, base]) {
        if (c && c !== 'USD' && !(rates[c] > 0)) missing.add(c);
    }
    return { missing: [...missing].sort() };
}
