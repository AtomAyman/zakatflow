import { afterEach, describe, expect, it, vi } from 'vitest';

function chart(price: number | null, time = 1765300000) {
    return {
        ok: true,
        json: async () => ({ chart: { result: [{ meta: price === null ? {} : { regularMarketPrice: price, regularMarketTime: time } }] } }),
    };
}

afterEach(() => {
    vi.unstubAllGlobals();
    vi.resetModules();
});

describe('getMetalPrices', () => {
    it('refuses to fall back to an old price when silver is missing', async () => {
        vi.stubGlobal('fetch', vi.fn(async (url: string) => (url.includes('SI%3DF') ? chart(null) : chart(3772))));
        const { getMetalPrices, MetalPricesUnavailableError } = await import('./price-service');
        await expect(getMetalPrices()).rejects.toBeInstanceOf(MetalPricesUnavailableError);
    });

    it('labels prices with the market time, not the time of the request', async () => {
        vi.stubGlobal('fetch', vi.fn(async (url: string) => (url.includes('GC%3DF') ? chart(3772) : url.includes('SI%3DF') ? chart(46) : chart(1))));
        const { getMetalPrices } = await import('./price-service');
        const p = await getMetalPrices();
        expect(p.goldPerGram).toBeCloseTo(3772 / 31.1035, 4);
        expect(p.lastUpdated).toBe(new Date(1765300000 * 1000).toISOString());
    });
});
