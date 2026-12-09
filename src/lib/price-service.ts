import { type PriceData } from './types';
import { convertToBase } from './zakat-data/currency';

// ─── Cache ────────────────────────────────────────────────

let cachedPrices: PriceData | null = null;
let cacheTimestamp = 0;
const CACHE_TTL = 5 * 60 * 1000; // 5 minutes

// Common currency pairs to fetch against USD
const FOREX_PAIRS = [
    'CAD', 'GBP', 'EUR', 'PKR', 'INR', 'SAR', 'AED', 'BDT', 'EGP', 'TRY', 'MYR',
];

// ─── Yahoo Finance Helper ─────────────────────────────────

async function yahooQuoteWithTime(symbol: string): Promise<{ price: number; time: string | null } | null> {
    try {
        const res = await fetch(
            `https://query1.finance.yahoo.com/v8/finance/chart/${encodeURIComponent(symbol)}?interval=1d&range=1d`,
            { next: { revalidate: 300 } }
        );
        if (!res.ok) return null;
        const data = await res.json();
        const meta = data.chart?.result?.[0]?.meta;
        const price = meta?.regularMarketPrice;
        if (typeof price !== 'number' || !(price > 0)) return null;
        const t = meta?.regularMarketTime;
        return { price, time: typeof t === 'number' ? new Date(t * 1000).toISOString() : null };
    } catch {
        return null;
    }
}

async function yahooQuote(symbol: string): Promise<number | null> {
    return (await yahooQuoteWithTime(symbol))?.price ?? null;
}

// ─── Gold & Silver Prices (Yahoo Finance Futures) ─────────

/** Thrown when today's gold or silver price can't be loaded. Never replaced with a guess. */
export class MetalPricesUnavailableError extends Error {
    constructor(missing: string[]) {
        super(`Live ${missing.join(' and ')} price unavailable`);
        this.name = 'MetalPricesUnavailableError';
    }
}

async function fetchMetalPrices(): Promise<{ goldPerGram: number; silverPerGram: number; asOf: string }> {
    const TROY_OZ_TO_GRAMS = 31.1035;

    // Gold futures (GC=F) and Silver futures (SI=F) on Yahoo Finance
    const [gold, silver] = await Promise.all([yahooQuoteWithTime('GC=F'), yahooQuoteWithTime('SI=F')]);

    // Nisab depends on these prices, so a missing one is an error, never an old
    // hard-coded figure: a stale price can put someone on the wrong side of Nisab.
    const missing = [!gold && 'gold', !silver && 'silver'].filter(Boolean) as string[];
    if (!gold || !silver) throw new MetalPricesUnavailableError(missing);

    // The older of the two market times, so the label never overstates freshness.
    const times = [gold.time, silver.time].filter((t): t is string => !!t).sort();
    return {
        goldPerGram: gold.price / TROY_OZ_TO_GRAMS,
        silverPerGram: silver.price / TROY_OZ_TO_GRAMS,
        asOf: times[0] ?? new Date().toISOString(),
    };
}

// ─── Exchange Rates (Yahoo Finance Forex) ─────────────────

async function fetchExchangeRates(): Promise<Record<string, number>> {
    const rates: Record<string, number> = { USD: 1 };

    // Fetch rates from Yahoo Finance forex pairs (XXXUSD=X gives USD value of 1 unit of XXX)
    // We want: how many USD is 1 unit of foreign currency
    const promises = FOREX_PAIRS.map(async (cur) => {
        // For USD-based pairs, XXXUSD=X gives the price of 1 XXX in USD
        const price = await yahooQuote(`${cur}USD=X`);
        if (price && price > 0) {
            // Yahoo returns price of 1 unit of the first currency in the second
            // CADUSD=X = price of 1 CAD in USD — but Yahoo convention is actually
            // the pair format where CADUSD=X gives how much 1 CAD costs in USD
            rates[cur] = price;
        }
    });

    await Promise.all(promises);

    // A rate that didn't load stays missing. Never fill it with an old figure or
    // 1:1: the app asks for a rate instead, and a locked rate would keep the guess.
    return rates;
}

// ─── Combined Price Fetcher ───────────────────────────────

export async function getMetalPrices(): Promise<PriceData> {
    const now = Date.now();
    if (cachedPrices && now - cacheTimestamp < CACHE_TTL) {
        return cachedPrices;
    }

    const [metals, exchangeRates] = await Promise.all([
        fetchMetalPrices(),
        fetchExchangeRates(),
    ]);

    cachedPrices = {
        goldPerGram: metals.goldPerGram,
        silverPerGram: metals.silverPerGram,
        exchangeRates,
        lastUpdated: metals.asOf,
    };
    cacheTimestamp = now;
    return cachedPrices;
}

// ─── Convert to Base Currency ─────────────────────────────

export function convertToBaseCurrency(
    amount: number,
    fromCurrency: string,
    baseCurrency: string,
    exchangeRates: Record<string, number>
): number {
    // One conversion path for the whole app (multi-currency plugs in there).
    return convertToBase(amount, fromCurrency, baseCurrency, exchangeRates);
}

// ─── Stock Price ──────────────────────────────────────────

const stockCache: Record<string, { price: number; timestamp: number }> = {};

export async function getStockPrice(ticker: string): Promise<number> {
    const now = Date.now();
    const cached = stockCache[ticker];
    if (cached && now - cached.timestamp < CACHE_TTL) {
        return cached.price;
    }

    const price = await yahooQuote(ticker);
    if (price !== null) {
        stockCache[ticker] = { price, timestamp: now };
        return price;
    }

    return 0;
}
