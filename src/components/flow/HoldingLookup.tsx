'use client';

import { useState } from 'react';
import { ExternalLink, Loader2, Search, ShieldCheck, AlertTriangle } from 'lucide-react';
import { zakatData } from '@/lib/zakat-data/client';
import type { HoldingResult } from '@/lib/zakat-data/types';
import type { Asset } from '@/lib/types';
import { cn } from '@/lib/utils';

/**
 * Works out how much of a long-term holding is Zakatable, from the company's
 * (or fund's) own filings, on the device. Never applies a figure by itself:
 * the user presses "Use", enters their own, or knowingly picks the 30% estimate.
 */
export default function HoldingLookup({
    ticker: initialTicker = '',
    asOf,
    onApply,
    compact = false,
}: {
    ticker?: string;
    /** YYYY-MM-DD: the balance sheet must be on or before this date. */
    asOf: string;
    onApply: (patch: Partial<Asset>) => void;
    compact?: boolean;
}) {
    const [ticker, setTicker] = useState(initialTicker);
    const [busy, setBusy] = useState(false);
    const [result, setResult] = useState<HoldingResult | null>(null);
    const [manual, setManual] = useState('');
    const [showManual, setShowManual] = useState(false);

    const lookup = async () => {
        if (!ticker.trim()) return;
        setBusy(true);
        try {
            setResult(await zakatData().lookup(ticker, asOf));
        } finally {
            setBusy(false);
        }
    };

    const applyFigure = (percent: number, fromFilings: boolean) => {
        const r = result;
        onApply(
            fromFilings && r
                ? {
                      ticker: r.ticker,
                      zakatMethod: 'Filings',
                      filingsMethod: 'Asset_Ratio',
                      zakatableAssetPercent: percent,
                      filingPeriodEnd: r.source?.periodEnd,
                      filingAccession: r.source?.accession,
                  }
                : {
                      ...(ticker.trim() ? { ticker: ticker.trim().toUpperCase() } : {}),
                      zakatMethod: 'Manual',
                      zakatableAssetPercent: percent,
                      filingsMethod: undefined,
                      filingPeriodEnd: undefined,
                      filingAccession: undefined,
                  }
        );
    };

    const manualValue = Number(manual);
    const manualOk = manual.trim() !== '' && manualValue >= 0 && manualValue <= 100;

    return (
        <div className={cn('space-y-3', !compact && 'rounded-xl border border-border bg-card p-4')}>
            <div className="flex gap-2">
                <input
                    value={ticker}
                    onChange={(e) => {
                        setTicker(e.target.value);
                        setResult(null);
                    }}
                    onKeyDown={(e) => {
                        if (e.key === 'Enter') {
                            e.preventDefault();
                            void lookup();
                        }
                    }}
                    placeholder="Ticker, e.g. AAPL or VOO"
                    aria-label="Ticker symbol"
                    className="flex-1 min-w-0 px-3 py-2 rounded-lg bg-background border border-border text-sm text-foreground uppercase placeholder:normal-case outline-none focus:ring-2 focus:ring-ring/40"
                />
                <button
                    type="button"
                    onClick={lookup}
                    disabled={busy || !ticker.trim()}
                    className="inline-flex items-center gap-1.5 rounded-lg bg-primary px-3 py-2 text-sm font-semibold text-primary-foreground hover:bg-primary/90 disabled:opacity-50"
                >
                    {busy ? <Loader2 size={15} className="animate-spin" /> : <Search size={15} />}
                    Look up
                </button>
            </div>

            {result && result.status === 'calculated' && result.percent !== undefined && (
                <div className="rounded-lg border border-success/40 bg-success/5 p-3 space-y-2">
                    <p className="flex items-center gap-2 font-semibold text-foreground">
                        <ShieldCheck size={16} className="text-success" />
                        {result.percent}% Zakatable
                        {result.name && <span className="font-normal text-muted-foreground truncate">· {result.name}</span>}
                    </p>
                    <p className="text-sm text-muted-foreground">{result.reason}</p>
                    <SourceLine result={result} />
                    <button
                        type="button"
                        onClick={() => applyFigure(result.percent as number, true)}
                        className="rounded-lg bg-primary px-3 py-2 text-sm font-semibold text-primary-foreground hover:bg-primary/90"
                    >
                        Use {result.percent}%
                    </button>
                </div>
            )}

            {result && result.status !== 'calculated' && (
                <div className="rounded-lg border border-warning/40 bg-warning/5 p-3 space-y-2">
                    <p className="flex items-center gap-2 font-semibold text-foreground">
                        <AlertTriangle size={16} className="text-warning" />
                        {result.status === 'not_calculated'
                            ? 'We couldn’t work this one out exactly'
                            : result.status === 'not_found'
                              ? 'Not in our data'
                              : 'Couldn’t load the figures'}
                    </p>
                    <p className="text-sm text-muted-foreground">{result.reason}</p>
                    <SourceLine result={result} />
                    {result.range && (
                        <button
                            type="button"
                            onClick={() => applyFigure(round2(result.range!.high), false)}
                            className="rounded-lg border border-border bg-background px-3 py-2 text-sm font-medium text-foreground hover:bg-secondary"
                        >
                            Use the highest, {round2(result.range.high)}%, to be safe
                        </button>
                    )}
                </div>
            )}

            <div className="space-y-2">
                {!showManual ? (
                    <button
                        type="button"
                        onClick={() => setShowManual(true)}
                        className="text-sm text-primary font-medium hover:underline underline-offset-4"
                    >
                        Enter my own figure
                    </button>
                ) : (
                    <div className="flex flex-wrap items-center gap-2">
                        <label className="text-sm text-foreground" htmlFor="manual-percent">
                            Zakatable share
                        </label>
                        <div className="flex items-center gap-1">
                            <input
                                id="manual-percent"
                                type="number"
                                inputMode="decimal"
                                min={0}
                                max={100}
                                step="0.01"
                                value={manual}
                                onChange={(e) => setManual(e.target.value)}
                                className="w-24 px-3 py-2 rounded-lg bg-background border border-border text-sm text-foreground outline-none focus:ring-2 focus:ring-ring/40"
                            />
                            <span className="text-sm text-muted-foreground">%</span>
                        </div>
                        <button
                            type="button"
                            disabled={!manualOk}
                            onClick={() => applyFigure(manualValue, false)}
                            className="rounded-lg border border-border bg-background px-3 py-2 text-sm font-medium text-foreground hover:bg-secondary disabled:opacity-50"
                        >
                            Use it
                        </button>
                    </div>
                )}
                <button
                    type="button"
                    onClick={() =>
                        onApply({
                            zakatMethod: 'Passive_Proxy',
                            zakatableAssetPercent: undefined,
                            filingsMethod: undefined,
                            filingPeriodEnd: undefined,
                            filingAccession: undefined,
                        })
                    }
                    className="block text-xs text-muted-foreground hover:text-foreground hover:underline underline-offset-4"
                >
                    Use the common 30% estimate instead (less precise)
                </button>
            </div>
        </div>
    );
}

function SourceLine({ result }: { result: HoldingResult }) {
    if (!result.source) return null;
    return (
        <p className="text-xs text-muted-foreground">
            Source:{' '}
            {result.source.url ? (
                <a
                    href={result.source.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 text-primary hover:underline underline-offset-4"
                >
                    {result.source.label} <ExternalLink size={11} />
                </a>
            ) : (
                result.source.label
            )}
        </p>
    );
}

function round2(n: number) {
    return Math.round(n * 100) / 100;
}
