import { describe, it, expect, vi } from 'vitest';
import { createZakatDataClient, fundResult, normalizeTicker, sha256Hex, stockResult } from './client';
import type { EngineStockProfile, StockDataset, ZakatEngine } from './types';

const base = 'https://data.example/dataset/';

const verifiedApple: EngineStockProfile = {
    ticker: 'AAPL',
    companyName: 'Apple Inc.',
    asOf: '2026-03-20',
    status: 'ok',
    balanceSheet: { periodEnd: '2025-12-27', form: '10-Q', accession: '0000320193-26-000006', filingIndexUrl: 'https://sec.example/aapl' },
    methods: { assetRatio: { zakatablePercent: 21.234 } },
    verification: { status: 'verified', issues: [] },
    warnings: [],
};

function setup(over: Partial<{ ds: Partial<StockDataset>; engine: Partial<ZakatEngine>; manifest: object; failManifest: boolean }> = {}) {
    const ds: StockDataset = {
        version: 2,
        generatedAt: '2026-11-30T00:00:00Z',
        tickers: { AAPL: {}, DE: {} },
        funds: {
            SPUS: {
                name: 'SP Funds S&P 500 Sharia', reportDate: '2026-09-30', url: 'https://sec.example/spus',
                assetRatioPercent: 18.4, assetRatioRange: { low: 18.1, high: 18.6 }, assetRatioVerified: true,
                holdingsCount: 220, confidence: 'high', warnings: [],
            },
            VEQT: {
                name: 'Vanguard All-Equity ETF Portfolio', reportDate: '2026-10-31', url: '',
                assetRatioPercent: 24, assetRatioRange: { low: 15, high: 40 }, assetRatioVerified: false,
                holdingsCount: 4, confidence: 'low', warnings: [],
            },
        },
        ...over.ds,
    };
    const getProfileFromDataset = vi.fn((_ds: StockDataset, req: { ticker: string; asOf: string }) => {
        if (req.ticker === 'AAPL') return verifiedApple;
        if (req.ticker === 'DE') {
            return { ...verifiedApple, ticker: 'DE', companyName: 'Deere & Company', verification: { status: 'unverified' as const, issues: ['Financing receivables are tagged with a custom concept.'] } };
        }
        return null;
    });
    const engine: ZakatEngine = { DATASET_VERSION: 2, getProfileFromDataset, ...over.engine };
    const fetchJson = vi.fn(async (url: string) => {
        if (url === `${base}manifest.json`) {
            if (over.failManifest) throw new Error('HTTP 404');
            return over.manifest ?? { version: 2, generatedAt: ds.generatedAt, files: { latest: 'stocks-latest.json', history: { A: 'history/A.json' } } };
        }
        if (url === `${base}stocks-latest.json`) return ds;
        if (url === `${base}history/A.json`) return { ...ds, tickers: {} };
        throw new Error(`unexpected ${url}`);
    });
    const importEngine = vi.fn(async () => engine);
    const client = createZakatDataClient({ baseUrl: base, fetchJson, importEngine, now: () => new Date('2026-12-01') });
    return { client, fetchJson, importEngine, getProfileFromDataset };
}

describe('zakat data client', () => {
    it('returns a verified company figure as calculated, with its source', async () => {
        const { client } = setup();
        const r = await client.lookup('aapl', '2026-03-20');
        expect(r).toMatchObject({ status: 'calculated', kind: 'stock', percent: 21.23, name: 'Apple Inc.' });
        expect(r.source?.url).toBe('https://sec.example/aapl');
        expect(r.source?.label).toContain('10-Q');
    });

    it('never calls an unverified figure calculated, and says why', async () => {
        const { client } = setup();
        const r = await client.lookup('DE', '2026-03-20');
        expect(r.status).toBe('not_calculated');
        expect(r.percent).toBeUndefined();
        expect(r.reason).toContain('custom concept');
    });

    it('drops the backend fallback proxy sentence instead of applying it', () => {
        const r = stockResult('JPM', {
            ...verifiedApple, ticker: 'JPM', companyName: 'JPMorgan', status: 'fallback', methods: undefined,
            fallback: { reason: "JPMorgan's balance sheet is not split into current and non-current assets. Using the 30% proxy.", proxyPercent: 30 },
        });
        expect(r.status).toBe('not_calculated');
        expect(r.reason).not.toMatch(/30%/);
        expect(r.percent).toBeUndefined();
    });

    it('uses pre-computed funds: verified as calculated, otherwise the range', async () => {
        const { client, getProfileFromDataset } = setup();
        expect(await client.lookup('SPUS', '2026-03-20')).toMatchObject({ status: 'calculated', kind: 'fund', percent: 18.4 });
        const veqt = await client.lookup('VEQT', '2026-03-20');
        expect(veqt).toMatchObject({ status: 'not_calculated', kind: 'fund', range: { low: 15, high: 40 } });
        expect(veqt.percent).toBeUndefined();
        expect(getProfileFromDataset).not.toHaveBeenCalled();
        const unverified = fundResult('X', {
            name: 'X', reportDate: '', url: '', assetRatioPercent: 1, assetRatioRange: { low: 0, high: 2 },
            assetRatioVerified: false, holdingsCount: 1, confidence: 'low', warnings: [],
        });
        expect(unverified.status).toBe('not_calculated');
        expect(unverified.source?.url).toBeUndefined();
    });

    it('says a ticker is not covered when the engine does not know it', async () => {
        const { client } = setup();
        expect(await client.lookup('ZZZZ', '2026-03-20')).toMatchObject({ status: 'not_found' });
    });

    it('reports unavailable (not a guess) when the dataset cannot be loaded, and retries later', async () => {
        const { client, fetchJson } = setup({ failManifest: true });
        const r = await client.lookup('AAPL', '2026-03-20');
        expect(r.status).toBe('unavailable');
        expect(r.percent).toBeUndefined();
        await client.lookup('AAPL', '2026-03-20');
        expect(fetchJson.mock.calls.filter(([u]) => u.endsWith('manifest.json')).length).toBe(2);
        expect((await client.status()).ok).toBe(false);
    });

    it('refuses to mix a dataset and engine of different versions', async () => {
        const { client } = setup({ engine: { DATASET_VERSION: 3 } });
        const r = await client.lookup('AAPL', '2026-03-20');
        expect(r.status).toBe('unavailable');
        expect(r.reason).toContain("don't match");
    });

    it('downloads the dataset and engine once for many lookups', async () => {
        const { client, fetchJson, importEngine } = setup();
        await Promise.all([client.lookup('AAPL', '2026-03-20'), client.lookup('DE', '2026-03-20'), client.lookup('SPUS', '2026-03-20')]);
        expect(importEngine).toHaveBeenCalledTimes(1);
        expect(importEngine).toHaveBeenCalledWith(`${base}engine.mjs`, undefined);
        expect(fetchJson.mock.calls.filter(([u]) => u.endsWith('stocks-latest.json')).length).toBe(1);
    });

    it('loads only the needed history shard for an older Zakat date', async () => {
        const mergeHistory = vi.fn((ds: StockDataset) => ds);
        const { client, fetchJson } = setup({ engine: { mergeHistory, shardFor: (t: string) => t[0] } });
        await client.lookup('AAPL', '2024-01-15');
        await client.lookup('AAPL', '2024-01-15');
        expect(mergeHistory).toHaveBeenCalledTimes(1);
        expect(fetchJson.mock.calls.map(([u]) => u)).toContain(`${base}history/A.json`);
        await client.lookup('AAPL', '2026-06-01');
        expect(mergeHistory).toHaveBeenCalledTimes(1);
    });

    it('normalizes tickers the way the backend does', () => {
        expect(normalizeTicker(' brk.b ')).toBe('BRK-B');
        expect(normalizeTicker('tsco/l')).toBe('TSCO-L');
    });
});

describe('whole-wealth calculation', () => {
    const input = {
        settings: { baseCurrency: 'CAD', asOf: '2026-12-01', calendar: 'Hijri' as const, nisabStandard: 'Silver' as const, madhab: 'Hanafi' as const },
        assets: [{ id: 'c', name: 'Cash', kind: 'Cash' as const, value: { amount: 5000, currency: 'USD' } }],
    };

    it('says so when the published engine predates it, so the app keeps its own figures', async () => {
        const { client } = setup();
        expect(await client.calculate(input)).toMatchObject({ ok: false, code: 'engine_missing' });
    });

    it('runs the engine with the snapshot for the Zakat date', async () => {
        const snap = { date: '2026-11-30', usdPerUnit: { USD: 1, CAD: 0.73 }, sources: { CAD: 'BoC' } };
        const history = { version: 1, generatedAt: '2026-12-01T00:00:00Z', days: { '2026-11-30': snap } };
        const calculateZakat = vi.fn(() => ({ outcome: { status: 'due' } }) as never);
        const snapshotFor = vi.fn(() => snap);
        const engine: ZakatEngine = { DATASET_VERSION: 2, getProfileFromDataset: () => null, calculateZakat, snapshotFor };
        const fetchJson = vi.fn(async (url: string) => {
            if (url.endsWith('manifest.json')) return { version: 2, generatedAt: '', files: { latest: 'stocks-latest.json' } };
            if (url.endsWith('stocks-latest.json')) return { version: 2, generatedAt: '2026-11-30T00:00:00Z', tickers: {} };
            if (url.endsWith('fx/history.json')) return history;
            throw new Error(url);
        });
        const client = createZakatDataClient({ baseUrl: base, fetchJson, importEngine: async () => engine });
        const r = await client.calculate(input);
        expect(r).toMatchObject({ ok: true, fxDate: '2026-11-30' });
        expect(snapshotFor).toHaveBeenCalledWith(history, '2026-12-01');
        expect(calculateZakat).toHaveBeenCalledWith(input, snap);
    });

    it('still calculates without published rates (the engine then asks for them)', async () => {
        const calculateZakat = vi.fn(() => ({ outcome: { status: 'incomplete' } }) as never);
        const engine: ZakatEngine = { DATASET_VERSION: 2, getProfileFromDataset: () => null, calculateZakat, snapshotFor: () => null };
        const fetchJson = vi.fn(async (url: string) => {
            if (url.endsWith('manifest.json')) return { version: 2, generatedAt: '', files: { latest: 'stocks-latest.json' } };
            if (url.endsWith('stocks-latest.json')) return { version: 2, generatedAt: '', tickers: {} };
            throw new Error('HTTP 404');
        });
        const client = createZakatDataClient({ baseUrl: base, fetchJson, importEngine: async () => engine });
        expect(await client.calculate(input)).toMatchObject({ ok: true, fxDate: null });
        expect(calculateZakat).toHaveBeenCalledWith(input, null);
    });

    it('reports an input the engine rejects instead of throwing', async () => {
        const engine: ZakatEngine = {
            DATASET_VERSION: 2,
            getProfileFromDataset: () => null,
            calculateZakat: () => {
                throw new Error('Invalid input.');
            },
            snapshotFor: () => null,
        };
        const fetchJson = vi.fn(async (url: string) => {
            if (url.endsWith('manifest.json')) return { version: 2, generatedAt: '', files: { latest: 'stocks-latest.json' } };
            if (url.endsWith('stocks-latest.json')) return { version: 2, generatedAt: '', tickers: {} };
            throw new Error('HTTP 404');
        });
        const client = createZakatDataClient({ baseUrl: base, fetchJson, importEngine: async () => engine });
        expect(await client.calculate(input)).toMatchObject({ ok: false, code: 'invalid' });
    });
});

describe('engine checksum', () => {
    it('hashes bytes as lowercase hex SHA-256', async () => {
        const bytes = new TextEncoder().encode('abc').buffer as ArrayBuffer;
        expect(await sha256Hex(bytes)).toBe('ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad');
    });
});
