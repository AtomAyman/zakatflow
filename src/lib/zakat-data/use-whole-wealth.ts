'use client';

import { useEffect, useMemo, useState } from 'react';
import { useZakatStore } from '../store';
import { lookupDate } from '../format';
import { toZakatInput } from './adapter';
import { zakatData, type WholeWealthResult } from './client';

/**
 * The backend's whole-wealth Zakat for a year, worked out on the device.
 * `null` while it runs, or when the published engine doesn't have it yet
 * (`state: 'unsupported'`): screens then show the app's own figures.
 */
export function useWholeWealth(year: string): {
    state: 'loading' | 'ready' | 'unsupported' | 'error';
    data: WholeWealthResult | null;
} {
    const settings = useZakatStore((s) => s.settings);
    const allAssets = useZakatStore((s) => s.assets);
    const allLiabilities = useZakatStore((s) => s.liabilities);
    const prices = useZakatStore((s) => s.prices);

    const input = useMemo(
        () =>
            toZakatInput({
                settings,
                assets: allAssets.filter((a) => a.zakatYear === year),
                liabilities: allLiabilities.filter((l) => l.zakatYear === year),
                asOf: lookupDate(year),
                rates: prices.exchangeRates ?? {},
                prices,
            }),
        [settings, allAssets, allLiabilities, prices, year]
    );
    const key = JSON.stringify(input);

    const [data, setData] = useState<WholeWealthResult | null>(null);
    useEffect(() => {
        let live = true;
        // Short pause so typing a figure doesn't recalculate on every key.
        const t = setTimeout(() => {
            zakatData()
                .calculate(input)
                .then((r) => {
                    if (live) setData(r);
                });
        }, 250);
        return () => {
            live = false;
            clearTimeout(t);
        };
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [key]);

    if (!data) return { state: 'loading', data: null };
    if (data.ok) return { state: 'ready', data };
    if (data.code === 'engine_missing') return { state: 'unsupported', data };
    return { state: 'error', data };
}
