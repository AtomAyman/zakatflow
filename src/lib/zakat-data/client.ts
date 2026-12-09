/**
 * Loads the backend's published dataset and browser engine, and answers
 * "how much of this holding is Zakatable?" on the device.
 *
 * Privacy: the whole dataset is downloaded, so the request never names a
 * holding. Older Zakat dates load one history shard, which only reveals the
 * first letter of a ticker (that's how the backend shards it).
 *
 * Accuracy: only a verified figure comes back as 'calculated'. Anything else
 * says why, and the app asks the user rather than guessing.
 */

import type {
    DatasetManifest,
    EngineStockProfile,
    HoldingResult,
    StockDataset,
    ZakatEngine,
} from './types';
import type { FxHistory, ZakatInput, ZakatResult } from './whole-wealth-types';

export const DEFAULT_DATASET_URL = 'https://atomayman.github.io/zakatfolio-data/dataset/';

/** Where the dataset lives. Override with NEXT_PUBLIC_ZAKAT_DATASET_URL (e.g. a local build). */
export function datasetBaseUrl(): string {
    const fromEnv = process.env.NEXT_PUBLIC_ZAKAT_DATASET_URL;
    const base = fromEnv && fromEnv.trim() ? fromEnv.trim() : DEFAULT_DATASET_URL;
    return base.endsWith('/') ? base : `${base}/`;
}

export interface ClientDeps {
    baseUrl?: string;
    fetchJson?: (url: string) => Promise<unknown>;
    /** Loads the engine module, checking it against `sha256` when given. Tests pass a local engine. */
    importEngine?: (url: string, sha256?: string) => Promise<ZakatEngine>;
    /** Today, for deciding when a history shard is needed. */
    now?: () => Date;
}

/** Snapshots in stocks-latest.json cover about the last 15 months. */
const LATEST_WINDOW_MONTHS = 13;

const defaultFetchJson = async (url: string) => {
    const res = await fetch(url, { cache: 'no-cache' });
    if (!res.ok) throw new Error(`HTTP ${res.status} for ${url}`);
    return res.json();
};

/** Hex SHA-256 of `bytes`. */
export async function sha256Hex(bytes: ArrayBuffer): Promise<string> {
    const digest = await crypto.subtle.digest('SHA-256', bytes);
    return [...new Uint8Array(digest)].map((b) => b.toString(16).padStart(2, '0')).join('');
}

const importModule = async (url: string): Promise<ZakatEngine> =>
    // Loaded at run time from the dataset site, not bundled into the app.
    (await import(/* webpackIgnore: true */ /* turbopackIgnore: true */ url)) as ZakatEngine;

const defaultImportEngine = async (url: string, sha256?: string): Promise<ZakatEngine> => {
    if (!sha256) return importModule(url);
    // Check the exact bytes we run: fetch, compare with the manifest, then import
    // those bytes (the engine is one self-contained file with no imports).
    const res = await fetch(url, { cache: 'no-cache' });
    if (!res.ok) throw new Error(`HTTP ${res.status} for ${url}`);
    const bytes = await res.arrayBuffer();
    const actual = await sha256Hex(bytes);
    if (actual !== sha256.toLowerCase()) {
        throw new Error('The published calculator doesn’t match its checksum, so it wasn’t loaded.');
    }
    const blobUrl = URL.createObjectURL(new Blob([bytes], { type: 'text/javascript' }));
    try {
        return await importModule(blobUrl);
    } finally {
        URL.revokeObjectURL(blobUrl);
    }
};

export function normalizeTicker(input: string): string {
    return input.trim().toUpperCase().replace(/[./]/g, '-');
}

function monthsBefore(d: Date, months: number): string {
    const x = new Date(d);
    x.setUTCMonth(x.getUTCMonth() - months);
    return x.toISOString().slice(0, 10);
}

function firstLetterShard(ticker: string): string {
    const c = ticker.charAt(0).toUpperCase();
    return c >= 'A' && c <= 'Z' ? c : '_';
}

export type WholeWealthResult =
    | { ok: true; result: ZakatResult; fxDate: string | null }
    /** `engine_missing`: the published engine predates whole-wealth Zakat; use the app's own figures. */
    | { ok: false; code: 'engine_missing' | 'unavailable' | 'invalid'; reason: string };

export interface ZakatDataClient {
    lookup(ticker: string, asOf: string): Promise<HoldingResult>;
    /** The backend's whole-wealth calculation, on the device. Never throws. */
    calculate(input: ZakatInput): Promise<WholeWealthResult>;
    /** Whether the dataset could be loaded; never throws. */
    status(): Promise<{ ok: true; generatedAt: string } | { ok: false; reason: string }>;
    /**
     * The backend's rate locker over today's published rates (Bank of Canada,
     * ECB, central-bank pegs), or null when the engine or rates aren't
     * published. Never throws.
     */
    officialLocker(): Promise<OfficialLocker | null>;
    /** The published tax and penalty estimator, or null when the engine doesn't have one. Never throws. */
    taxEstimator(): Promise<import('../retirement-tax').PublishedTaxEstimator | null>;
}

/** Locks `from` into `to` at today's published rate; null when there's none. */
export type OfficialLocker = (from: string, to: string) => import('./whole-wealth-types').LockedRate | null;

export function createZakatDataClient(deps: ClientDeps = {}): ZakatDataClient {
    const base = deps.baseUrl ?? datasetBaseUrl();
    const fetchJson = deps.fetchJson ?? defaultFetchJson;
    const importEngine = deps.importEngine ?? defaultImportEngine;
    const now = deps.now ?? (() => new Date());

    let loading: Promise<{ manifest: DatasetManifest; ds: StockDataset; engine: ZakatEngine }> | null = null;
    const shardsLoaded = new Set<string>();
    let fxLoading: Promise<FxHistory | null> | null = null;

    const load = () => {
        if (!loading) {
            loading = (async () => {
                const manifest = (await fetchJson(`${base}manifest.json`)) as DatasetManifest;
                const [ds, engine] = await Promise.all([
                    fetchJson(`${base}${manifest.files.latest}`) as Promise<StockDataset>,
                    importEngine(`${base}${manifest.files.engine ?? 'engine.mjs'}`, manifest.engine?.sha256),
                ]);
                if (engine.DATASET_VERSION !== ds.version) {
                    throw new Error(
                        `The published data (version ${ds.version}) and its calculator (version ${engine.DATASET_VERSION}) don't match.`
                    );
                }
                return { manifest, ds, engine };
            })();
            // A failed load can be retried on the next lookup.
            loading.catch(() => {
                loading = null;
            });
        }
        return loading;
    };

    const ensureHistory = async (
        ctx: { manifest: DatasetManifest; ds: StockDataset; engine: ZakatEngine },
        ticker: string,
        asOf: string
    ) => {
        const generated = ctx.ds.generatedAt ? new Date(ctx.ds.generatedAt) : now();
        if (asOf >= monthsBefore(generated, LATEST_WINDOW_MONTHS)) return;
        const shard = ctx.engine.shardFor?.(ticker) ?? firstLetterShard(ticker);
        const file = ctx.manifest.files.history?.[shard];
        if (!file || shardsLoaded.has(shard) || !ctx.engine.mergeHistory) return;
        const shardData = (await fetchJson(`${base}${file}`)) as StockDataset;
        ctx.ds = ctx.engine.mergeHistory(ctx.ds, shardData);
        shardsLoaded.add(shard);
    };

    /** Exchange-rate history; null when not published (the engine then asks for rates). */
    const loadFx = (manifest: DatasetManifest) => {
        if (!fxLoading) {
            fxLoading = (fetchJson(`${base}${manifest.files.fxHistory ?? 'fx/history.json'}`) as Promise<FxHistory>).catch(() => {
                fxLoading = null;
                return null;
            });
        }
        return fxLoading;
    };

    return {
        async calculate(input) {
            let ctx: Awaited<ReturnType<typeof load>>;
            try {
                ctx = await load();
            } catch (e) {
                return { ok: false, code: 'unavailable', reason: e instanceof Error ? e.message : String(e) };
            }
            const { engine } = ctx;
            if (!engine.calculateZakat || !engine.snapshotFor) {
                return { ok: false, code: 'engine_missing', reason: 'The published calculator doesn’t include whole-wealth Zakat yet.' };
            }
            const history = await loadFx(ctx.manifest);
            const fx = history ? engine.snapshotFor(history, input.settings.asOf) : null;
            try {
                const valid = engine.parseZakatInput ? engine.parseZakatInput(input) : input;
                return { ok: true, result: engine.calculateZakat(valid, fx), fxDate: fx?.date ?? null };
            } catch (e) {
                // The engine validates its input strictly; a rejection is a bug on our side.
                return { ok: false, code: 'invalid', reason: e instanceof Error ? e.message : String(e) };
            }
        },

        async taxEstimator() {
            try {
                const { engine } = await load();
                if (!engine.estimatePortfolio) return null;
                const estimate = engine.estimatePortfolio;
                return { estimate: (...args) => estimate(...args), tables: engine.TAX_TABLES ?? [] };
            } catch {
                return null;
            }
        },

        async officialLocker() {
            try {
                const ctx = await load();
                const { engine } = ctx;
                if (!engine.lockRate || !engine.snapshotFor) return null;
                const history = await loadFx(ctx.manifest);
                if (!history) return null;
                const snap = engine.snapshotFor(history, now().toISOString().slice(0, 10));
                if (!snap) return null;
                return (from: string, to: string) => {
                    try {
                        const r = engine.lockRate!(from, to, snap);
                        return r.ok ? r.lock : null;
                    } catch {
                        return null;
                    }
                };
            } catch {
                return null;
            }
        },

        async status() {
            try {
                const { ds } = await load();
                return { ok: true, generatedAt: ds.generatedAt };
            } catch (e) {
                return { ok: false, reason: e instanceof Error ? e.message : String(e) };
            }
        },

        async lookup(input, asOf) {
            const ticker = normalizeTicker(input);
            if (!ticker) {
                return { ticker, kind: 'unknown', status: 'not_found', reason: 'Enter a ticker symbol to look it up.' };
            }
            let ctx: Awaited<ReturnType<typeof load>>;
            try {
                ctx = await load();
            } catch (e) {
                return {
                    ticker,
                    kind: 'unknown',
                    status: 'unavailable',
                    reason: `The company figures couldn't be loaded right now${
                        e instanceof Error && e.message ? ` (${e.message})` : ''
                    }. You can enter your own figure, or try again later.`,
                };
            }

            const fund = ctx.ds.funds?.[ticker];
            if (fund) return fundResult(ticker, fund);

            try {
                await ensureHistory(ctx, ticker, asOf);
            } catch {
                // Fall through: the lookup below explains that no balance sheet was found for that date.
            }
            const profile = ctx.engine.getProfileFromDataset(ctx.ds, { ticker, asOf });
            if (!profile) {
                return {
                    ticker,
                    kind: 'unknown',
                    status: 'not_found',
                    reason: `${ticker} isn't in our data. We cover companies that file with the SEC (US, and Canadian and UK companies listed in the US), UK annual reports, and popular funds. Enter your own figure.`,
                };
            }
            return stockResult(ticker, profile);
        },
    };
}

/** A stock profile becomes 'calculated' only when the backend verified every figure. */
export function stockResult(ticker: string, p: EngineStockProfile): HoldingResult {
    const source = p.balanceSheet
        ? {
              label: `${p.balanceSheet.form} balance sheet, ${p.balanceSheet.periodEnd}`,
              url: p.balanceSheet.filingIndexUrl || undefined,
              periodEnd: p.balanceSheet.periodEnd,
              accession: p.balanceSheet.accession,
          }
        : undefined;

    if (p.status === 'ok' && p.methods && p.verification?.status === 'verified') {
        return {
            ticker,
            kind: 'stock',
            status: 'calculated',
            name: p.companyName,
            percent: round2(p.methods.assetRatio.zakatablePercent),
            reason: `From ${p.companyName}'s own balance sheet, checked line by line.`,
            source,
        };
    }

    const reason =
        p.status === 'fallback'
            ? stripProxySentence(p.fallback?.reason ?? 'There is no usable balance sheet for this company.')
            : p.verification?.issues?.[0]
              ? `We couldn't check every figure on ${p.companyName}'s balance sheet: ${p.verification.issues[0]}`
              : `We couldn't check every figure on ${p.companyName}'s balance sheet.`;

    return { ticker, kind: 'stock', status: 'not_calculated', name: p.companyName, reason, source };
}

export function fundResult(ticker: string, f: import('./types').FundSummary): HoldingResult {
    const source = { label: `Holdings report, ${f.reportDate}`, url: f.url || undefined, periodEnd: f.reportDate };
    if (f.assetRatioVerified) {
        return {
            ticker,
            kind: 'fund',
            status: 'calculated',
            name: f.name,
            percent: round2(f.assetRatioPercent),
            reason: `From ${f.name}'s own holdings (${f.holdingsCount} holdings), each worked out from its filings.`,
            range: f.assetRatioRange,
            source,
        };
    }
    return {
        ticker,
        kind: 'fund',
        status: 'not_calculated',
        name: f.name,
        range: f.assetRatioRange,
        reason: `Not every holding in ${f.name} could be checked, so the figure lies somewhere between ${round2(
            f.assetRatioRange.low
        )}% and ${round2(f.assetRatioRange.high)}%.`,
        source,
    };
}

/** The backend's fallback reasons end with "Using the 30% proxy." The app never applies it silently. */
function stripProxySentence(reason: string): string {
    return reason.replace(/\s*Using the 30% proxy\.?\s*$/i, '').trim();
}

function round2(n: number): number {
    return Math.round(n * 100) / 100;
}

// ─── Shared instance for the app ─────────────────────────

let shared: ZakatDataClient | null = null;

export function zakatData(): ZakatDataClient {
    if (!shared) shared = createZakatDataClient();
    return shared;
}
