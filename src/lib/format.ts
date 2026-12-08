import type { AssetType } from './types';

/** Money in the user's currency, without cents for large amounts. */
export function money(n: number, currency: string, opts: { cents?: boolean } = {}): string {
    const cents = opts.cents ?? Math.abs(n) < 1000;
    try {
        return new Intl.NumberFormat(undefined, {
            style: 'currency',
            currency,
            minimumFractionDigits: cents ? 2 : 0,
            maximumFractionDigits: cents ? 2 : 0,
        }).format(n || 0);
    } catch {
        // An unknown currency code: show the number with the code.
        return `${(n || 0).toLocaleString(undefined, { maximumFractionDigits: cents ? 2 : 0 })} ${currency}`;
    }
}

export const ASSET_TYPE_LABELS: Record<AssetType, string> = {
    Cash: 'Cash',
    Bank: 'Bank accounts',
    Stock: 'Stocks and funds',
    Crypto: 'Crypto',
    Retirement: 'Retirement accounts',
    Gold: 'Gold',
    Silver: 'Silver',
    Merchandise: 'Business stock',
    Debt_Receivable: 'Money owed to you',
    Real_Estate: 'Property',
};

/** The date to look a holding up at: the end of the Zakat year, or today if that's still ahead. */
export function lookupDate(year: string, today = new Date().toISOString().slice(0, 10)): string {
    const end = `${year}-12-31`;
    return end < today ? end : today;
}
