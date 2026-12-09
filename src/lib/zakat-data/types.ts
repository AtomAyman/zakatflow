/**
 * What the app needs from the backend's published data.
 *
 * The backend (AtomAyman/zakatfolio-backend, private) publishes a static
 * dataset to GitHub Pages. The browser downloads it and works out each
 * holding's Zakatable percentage on the device, so no server ever learns
 * what the user holds.
 *
 * These are structural types: only the fields the app reads. The backend's
 * own types are the source of truth (src/dataset/format.ts and
 * src/stock-zakat/types.ts there); keep these in step with them.
 */

// ─── Published files ─────────────────────────────────────

export interface DatasetManifest {
    version: number;
    generatedAt: string;
    counts?: Record<string, number>;
    files: {
        latest: string;
        history?: Record<string, string>;
        engine?: string;
        /** Daily exchange rates and metal prices; defaults to fx/history.json. */
        fxHistory?: string;
    };
    /** Checksum of the engine file; the app refuses an engine that doesn't match. */
    engine?: { sha256: string; bytes?: number };
}

/** Pre-computed fund look-through (dataset.funds[ticker]). */
export interface FundSummary {
    name: string;
    reportDate: string;
    url: string;
    assetRatioPercent: number;
    assetRatioRange: { low: number; high: number };
    assetRatioVerified: boolean;
    holdingsCount: number;
    confidence: 'high' | 'medium' | 'low';
    warnings: string[];
}

/** The parts of stocks-latest.json the app reads directly. Everything else is passed to the engine. */
export interface StockDataset {
    version: number;
    generatedAt: string;
    tickers: Record<string, unknown>;
    funds?: Record<string, FundSummary>;
    [key: string]: unknown;
}

// ─── Browser engine (engine.mjs, built from the backend) ─

/** The fields of the backend's StockZakatProfile the app reads. */
export interface EngineStockProfile {
    ticker: string;
    companyName: string;
    asOf: string;
    status: 'ok' | 'fallback';
    fallback?: { reason: string; proxyPercent: number };
    balanceSheet?: {
        periodEnd: string;
        form: string;
        accession: string;
        filingIndexUrl?: string;
    };
    methods?: { assetRatio: { zakatablePercent: number } };
    verification?: { status: 'verified' | 'unverified'; issues: string[] };
    warnings: string[];
}

export interface ZakatEngine {
    DATASET_VERSION: number;
    /** null = ticker not in the dataset. */
    getProfileFromDataset(ds: StockDataset, req: { ticker: string; asOf: string }): EngineStockProfile | null;
    mergeHistory?(ds: StockDataset, shard: StockDataset): StockDataset;
    shardFor?(ticker: string): string;
    normalizeTicker?(ticker: string): string;
    /**
     * Whole-wealth Zakat (backend src/zakat). Optional so an older engine.mjs
     * keeps working: the app then falls back to its own calculation.
     */
    calculateZakat?(input: import('./whole-wealth-types').ZakatInput, fx: import('./whole-wealth-types').FxSnapshot | null): import('./whole-wealth-types').ZakatResult;
    /**
     * Validates and normalises the input (backend src/zakat/schema, zod):
     * uppercases currency codes, rejects unknown fields, throws on problems.
     * calculateZakat assumes its input already passed this.
     */
    parseZakatInput?(input: unknown): import('./whole-wealth-types').ZakatInput;
    /**
     * Tax and penalties if accounts were cashed out together on a date
     * (backend src/accounts estimatePortfolio, 2026 tables). Optional: older
     * engines don't have it, and the app falls back to a rough estimate.
     */
    estimatePortfolio?: import('../retirement-tax').PortfolioEstimator;
    /** Each tax table's year and source (backend src/accounts/table-info). */
    TAX_TABLES?: import('../retirement-tax').EngineTaxTable[];
    /** The rates snapshot for a Zakat date (backend src/fx snapshotFor). */
    snapshotFor?(history: import('./whole-wealth-types').FxHistory, date: string): import('./whole-wealth-types').FxSnapshot | null;
    /** The rate to lock for an item being entered (backend src/fx lockRate). */
    lockRate?(
        from: string,
        to: string,
        snapshot: import('./whole-wealth-types').FxSnapshot | null,
        userRates?: Record<string, number>
    ): { ok: true; lock: import('./whole-wealth-types').LockedRate } | { ok: false; reason: string };
}

// ─── What the app works with ─────────────────────────────

/**
 * - calculated: a verified figure from the company's or fund's own filings.
 * - not_calculated: we have the company or fund but can't prove a figure. The
 *   user enters their own figure or explicitly chooses the proxy.
 * - not_found: the ticker isn't covered (e.g. not an SEC filer).
 * - unavailable: the dataset couldn't be loaded right now.
 */
export type HoldingStatus = 'calculated' | 'not_calculated' | 'not_found' | 'unavailable';

export interface HoldingResult {
    ticker: string;
    kind: 'stock' | 'fund' | 'unknown';
    status: HoldingStatus;
    name?: string;
    /** % of market value that is Zakatable. Only set when status is 'calculated'. */
    percent?: number;
    /** Plain-language reason, always set. */
    reason: string;
    /** For funds that aren't verified: the guaranteed bounds. */
    range?: { low: number; high: number };
    source?: {
        label: string;
        url?: string;
        periodEnd?: string;
        accession?: string;
    };
}
