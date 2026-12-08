'use client';

/**
 * A mini calculator that runs the real engine (calculateDashboard) on three
 * inputs, next to a stylised copy of the spreadsheet the app writes. "Save to
 * my sheet" writes the rows into the mock, the way the app writes to the
 * user's own Google Sheet. Nothing leaves this page.
 */
import { useId, useMemo, useRef, useState } from 'react';
import { CircleAlert, CircleCheck, FileSpreadsheet, Save } from 'lucide-react';
import { calculateAssetNetValue, calculateDashboard } from '@/lib/zakat-engine';
import { ASSETS_TAB } from '@/lib/storage/schema';
import type { Asset, Madhab } from '@/lib/types';
import { SAMPLE_PRICES, SAMPLE_YEAR, asset, sampleSettings } from './sample-data';
import { SampleTag, Segmented, btn, usd } from './ui';
import { cn } from '@/lib/utils';

type Karat = '24' | '22' | '21' | '18';
type StockKind = 'Short_Term' | 'Long_Term';

interface Inputs {
    cash: string;
    gold: string;
    karat: Karat;
    stocks: string;
    stockKind: StockKind;
    worn: boolean;
}

const num = (s: string) => {
    const n = Number(String(s).replace(/,/g, ''));
    return Number.isFinite(n) && n > 0 ? n : 0;
};

function buildAssets(i: Inputs): Asset[] {
    const list: Asset[] = [];
    if (num(i.cash)) list.push(asset('c-cash', { type: 'Bank', name: 'Bank accounts', grossValue: num(i.cash) }));
    if (num(i.gold))
        list.push(
            asset('c-gold', {
                type: 'Gold',
                name: i.worn ? `Gold jewellery (${i.karat}k)` : `Gold (${i.karat}k)`,
                grossValue: 0,
                weightGrams: num(i.gold),
                weightUnit: 'grams',
                goldPurity: Number(i.karat),
                isJewelry: i.worn,
            })
        );
    if (num(i.stocks))
        list.push(
            asset('c-stocks', {
                type: 'Stock',
                name: i.stockKind === 'Short_Term' ? 'Shares to sell this year' : 'Long-term funds',
                grossValue: num(i.stocks),
                stockHoldingType: i.stockKind,
                zakatMethod: i.stockKind === 'Long_Term' ? 'Passive_Proxy' : 'Market',
            })
        );
    return list;
}

function compute(i: Inputs, madhab: Madhab) {
    const assets = buildAssets(i);
    const settings = sampleSettings(madhab);
    const summary = calculateDashboard(assets, [], settings, SAMPLE_PRICES);
    const rows = assets.map((a) => {
        const v = calculateAssetNetValue(a, settings, SAMPLE_PRICES.exchangeRates, SAMPLE_PRICES);
        return { asset: a, value: v.computedGrossInBase, exempt: v.deductible, zakatable: v.netZakatable };
    });
    return { summary, rows };
}

type Computed = ReturnType<typeof compute>;

// ─── Sheet columns come from the real schema ──────────────

const SHEET_KEYS = ['zakatYear', 'type', 'name', 'currency', 'grossValue', 'weightGrams', 'goldPurity', 'stockHoldingType', 'zakatMethod', 'netZakatableValue'] as const;
const SHEET_COLS = SHEET_KEYS.map((k) => ASSETS_TAB.columns.find((c) => c.key === k)!).filter(Boolean);

const SUMMARY_HEADERS = ['Zakat Year', 'Total Assets', 'Not Zakatable', 'Debts Deducted', 'Net Zakatable', 'Nisab', 'Above Nisab?', 'Zakat Due', 'Zakat Paid', 'Remaining'];

const label = (key: string, value: unknown) => {
    const col = ASSETS_TAB.columns.find((c) => c.key === key);
    return col?.options?.find((o) => o.value === value)?.label ?? String(value ?? '');
};

function sheetCell(key: string, r: Computed['rows'][number]): string {
    const a = r.asset;
    switch (key) {
        case 'zakatYear':
            return a.zakatYear;
        case 'type':
        case 'stockHoldingType':
        case 'zakatMethod':
            return a[key] ? label(key, a[key]) : '';
        case 'name':
            return a.name;
        case 'currency':
            return a.currency;
        case 'grossValue':
            return a.weightGrams ? '' : r.value.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
        case 'weightGrams':
            return a.weightGrams ? String(a.weightGrams) : '';
        case 'goldPurity':
            return a.goldPurity ? String(a.goldPurity) : '';
        case 'netZakatableValue':
            return r.zakatable.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
        default:
            return '';
    }
}

const LETTERS = 'ABCDEFGHIJKLMNOP';

export function CalculatorSheet() {
    const id = useId();
    const [inputs, setInputs] = useState<Inputs>({ cash: '18400', gold: '85', karat: '22', stocks: '', stockKind: 'Short_Term', worn: false });
    const [madhab, setMadhab] = useState<Madhab>('Hanafi');
    const live = useMemo(() => compute(inputs, madhab), [inputs, madhab]);

    const [saved, setSaved] = useState<Computed>(() => live);
    const [flash, setFlash] = useState<{ n: number; added: Set<string>; changed: Set<string> }>({ n: 0, added: new Set(), changed: new Set() });
    const [tab, setTab] = useState<'assets' | 'summary'>('assets');
    const [announce, setAnnounce] = useState('');
    const prevSaved = useRef(saved);

    const sig = (c: Computed) => c.rows.map((r) => `${r.asset.id}:${r.asset.name}:${r.value.toFixed(2)}:${r.zakatable.toFixed(2)}`).join('|') + `|${c.summary.zakatDue.toFixed(2)}`;
    const dirty = sig(live) !== sig(saved);

    const save = () => {
        const before = new Map(prevSaved.current.rows.map((r) => [r.asset.id, r]));
        const added = new Set<string>();
        const changed = new Set<string>();
        for (const r of live.rows) {
            const b = before.get(r.asset.id);
            if (!b) added.add(r.asset.id);
            else if (b.value !== r.value || b.asset.name !== r.asset.name || b.zakatable !== r.zakatable) changed.add(r.asset.id);
        }
        prevSaved.current = live;
        setSaved(live);
        setFlash((f) => ({ n: f.n + 1, added, changed }));
        setAnnounce(
            added.size
                ? `Added ${added.size} row${added.size > 1 ? 's' : ''} to the Assets tab.`
                : changed.size
                  ? `Updated ${changed.size} row${changed.size > 1 ? 's' : ''} in the Assets tab.`
                  : 'Saved to your sheet.'
        );
    };

    const set = (k: keyof Inputs) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => setInputs((s) => ({ ...s, [k]: e.target.value }));
    const s = live.summary;
    const anything = live.rows.length > 0;

    const field =
        'mk-num h-10 w-full rounded-[10px] border border-input bg-card px-3 text-[15px] tabular text-foreground placeholder:text-muted-foreground transition-[border-color,box-shadow] duration-[120ms] focus:border-primary focus:outline-none focus:ring-[3px] focus:ring-primary/20';

    return (
        <div className="grid gap-5 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)]">
            {/* Calculator */}
            <div className="rounded-2xl border border-border bg-card p-4 sm:p-6">
                <div className="flex items-center justify-between gap-3">
                    <h3 className="text-h3 font-semibold text-foreground">Mini calculator</h3>
                    <SampleTag />
                </div>
                <p className="mt-1 text-[13px] text-muted-foreground">
                    Sample prices: gold ${SAMPLE_PRICES.goldPerGram}/g. The app uses today&rsquo;s prices.
                </p>

                <div className="mt-5 grid gap-4">
                    <div>
                        <label htmlFor={`${id}-cash`} className="text-sm font-semibold text-foreground">
                            Cash and bank accounts
                        </label>
                        <div className="relative mt-1.5">
                            <span className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground">$</span>
                            <input id={`${id}-cash`} inputMode="decimal" type="number" min={0} className={cn(field, 'pl-7')} value={inputs.cash} onChange={set('cash')} placeholder="0" />
                        </div>
                    </div>
                    <div>
                        <label htmlFor={`${id}-gold`} className="text-sm font-semibold text-foreground">
                            Gold you own
                        </label>
                        <div className="mt-1.5 grid grid-cols-[1fr_96px] gap-2">
                            <div className="relative">
                                <input id={`${id}-gold`} inputMode="decimal" type="number" min={0} className={cn(field, 'pr-9')} value={inputs.gold} onChange={set('gold')} placeholder="0" aria-describedby={`${id}-gold-hint`} />
                                <span className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-sm text-muted-foreground">g</span>
                            </div>
                            <select aria-label="Purity" className={cn(field, 'pr-2')} value={inputs.karat} onChange={set('karat')}>
                                {(['24', '22', '21', '18'] as Karat[]).map((k) => (
                                    <option key={k} value={k}>
                                        {k}k
                                    </option>
                                ))}
                            </select>
                        </div>
                        <p id={`${id}-gold-hint`} className="mt-1 text-[12.5px] text-muted-foreground">
                            Weight and purity. We work out the value.
                        </p>
                        <label className="mt-2 inline-flex min-h-8 cursor-pointer items-center gap-2 text-sm text-foreground">
                            <input
                                type="checkbox"
                                checked={inputs.worn}
                                onChange={(e) => setInputs((x) => ({ ...x, worn: e.target.checked }))}
                                className="size-4 rounded border-input accent-[var(--primary)]"
                            />
                            It&rsquo;s jewellery I wear regularly
                        </label>
                    </div>
                    <div>
                        <label htmlFor={`${id}-stocks`} className="text-sm font-semibold text-foreground">
                            Stocks and funds
                        </label>
                        <div className="relative mt-1.5">
                            <span className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground">$</span>
                            <input id={`${id}-stocks`} inputMode="decimal" type="number" min={0} className={cn(field, 'pl-7')} value={inputs.stocks} onChange={set('stocks')} placeholder="e.g. 12,000" />
                        </div>
                        <div className="mt-2">
                            <Segmented
                                size="sm"
                                label="How you hold them"
                                value={inputs.stockKind}
                                onChange={(v) => setInputs((x) => ({ ...x, stockKind: v }))}
                                options={[
                                    { value: 'Short_Term', label: 'Selling this year' },
                                    { value: 'Long_Term', label: 'Holding long term' },
                                ]}
                            />
                        </div>
                        <p className="mt-1 text-[12.5px] text-muted-foreground">
                            {inputs.stockKind === 'Short_Term'
                                ? 'Counted in full, like cash.'
                                : 'Counted at 30% here. Signed in, we look up each holding’s own figure.'}
                        </p>
                    </div>
                    <div>
                        <span className="text-sm font-semibold text-foreground" id={`${id}-mad`}>
                            Madhab
                        </span>
                        <span className="ml-2 text-[12.5px] text-muted-foreground">
                            {inputs.worn ? (madhab === 'Hanafi' ? 'Hanafi counts worn jewellery.' : 'Worn jewellery is exempt here.') : 'Matters for worn jewellery and debts.'}
                        </span>
                        <div className="mt-1.5">
                            <Segmented
                                size="sm"
                                label="Madhab"
                                value={madhab}
                                onChange={setMadhab}
                                options={[
                                    { value: 'Hanafi', label: 'Hanafi' },
                                    { value: 'Shafi', label: "Shafi'i" },
                                    { value: 'Maliki', label: 'Maliki' },
                                    { value: 'Hanbali', label: 'Hanbali' },
                                ]}
                                className="max-w-full overflow-x-auto"
                            />
                        </div>
                    </div>
                </div>

                <div className="mt-6 rounded-xl bg-muted/60 p-4" aria-live="polite">
                    <div className="flex items-center justify-between gap-2">
                        <p className="text-sm text-muted-foreground">Zakat due</p>
                        {anything &&
                            (s.isAboveNisab ? (
                                <span className="inline-flex items-center gap-1 rounded-full border border-success px-2 py-0.5 text-xs font-semibold text-success">
                                    <CircleCheck className="size-3.5" strokeWidth={1.75} aria-hidden /> Above nisab
                                </span>
                            ) : (
                                <span className="inline-flex items-center gap-1 rounded-full border border-input px-2 py-0.5 text-xs font-semibold text-muted-foreground">
                                    <CircleAlert className="size-3.5" strokeWidth={1.75} aria-hidden /> Below nisab
                                </span>
                            ))}
                    </div>
                    <p className="mt-1 font-display text-figure tabular text-foreground">{usd(s.zakatDue, true)}</p>
                    <p className="mt-1 text-[13px] text-muted-foreground tabular">
                        {s.isAboveNisab
                            ? `2.5% of ${usd(s.netZakatableWealth)} zakatable wealth.`
                            : `Zakat is due once zakatable wealth reaches nisab, ${usd(s.nisabThreshold)}.`}
                    </p>
                    <button type="button" onClick={save} disabled={!dirty} className={cn(btn.primary, 'mt-4 w-full')}>
                        <Save className="size-4" strokeWidth={1.75} aria-hidden />
                        {dirty ? 'Save to my sheet' : 'Saved to your sheet'}
                    </button>
                </div>
            </div>

            {/* Sheet */}
            <SheetMock saved={saved} flash={flash} tab={tab} setTab={setTab} dirty={dirty} />
            <p className="sr-only" aria-live="polite">
                {announce}
            </p>
        </div>
    );
}

function SheetMock({
    saved,
    flash,
    tab,
    setTab,
    dirty,
}: {
    saved: Computed;
    flash: { n: number; added: Set<string>; changed: Set<string> };
    tab: 'assets' | 'summary';
    setTab: (t: 'assets' | 'summary') => void;
    dirty: boolean;
}) {
    const s = saved.summary;
    const paid = 0;
    const summaryRow = [
        SAMPLE_YEAR,
        usd(s.totalGrossAssets, true),
        usd(s.totalDeductions, true),
        usd(s.liabilityDeduction, true),
        usd(s.netZakatableWealth, true),
        usd(s.nisabThreshold, true),
        s.isAboveNisab ? 'Yes' : 'No',
        usd(s.zakatDue, true),
        usd(paid, true),
        usd(Math.max(0, s.zakatDue - paid), true),
    ];
    const cols = tab === 'assets' ? SHEET_COLS.map((c) => c.header) : SUMMARY_HEADERS;
    const bodyRows = tab === 'assets' ? saved.rows : [];
    const minRows = 14;

    return (
        <div className="flex min-w-0 flex-col overflow-hidden rounded-2xl border border-border bg-card">
            <div className="flex items-center justify-between gap-3 border-b border-border px-4 py-3">
                <div className="flex min-w-0 items-center gap-2.5">
                    <span className="inline-flex size-8 shrink-0 items-center justify-center rounded-lg bg-primary-soft text-primary">
                        <FileSpreadsheet className="size-[18px]" strokeWidth={1.75} aria-hidden />
                    </span>
                    <div className="min-w-0">
                        <p className="truncate text-sm font-semibold text-foreground">Zakatfolio</p>
                        <p className="truncate text-[12px] text-muted-foreground">Your Google Drive · only file the app can open</p>
                    </div>
                </div>
                <span
                    className={cn(
                        'shrink-0 rounded-full px-2 py-0.5 text-[11.5px] font-medium',
                        dirty ? 'bg-brass-soft text-brass-ink' : 'bg-primary-soft text-primary'
                    )}
                >
                    {dirty ? 'Unsaved changes' : 'Up to date'}
                </span>
            </div>

            <div className="relative min-h-[264px] flex-1 overflow-x-auto" role="region" aria-label={`Sample sheet, ${tab === 'assets' ? 'Assets' : 'Summary'} tab`} tabIndex={0}>
                <table className="w-max min-w-full border-collapse text-[12.5px]">
                    <thead>
                        <tr>
                            <th className="sticky left-0 z-10 w-9 border-b border-r border-border bg-muted" aria-hidden />
                            {cols.map((_, i) => (
                                <th key={i} aria-hidden className="h-6 border-b border-r border-border bg-muted px-2 text-center text-[11px] font-medium text-muted-foreground">
                                    {LETTERS[i]}
                                </th>
                            ))}
                        </tr>
                        <tr>
                            <th className="sticky left-0 z-10 border-b border-r border-border bg-muted text-center text-[11px] font-medium text-muted-foreground" aria-hidden>
                                1
                            </th>
                            {cols.map((h) => (
                                <th key={h} scope="col" className="h-8 whitespace-nowrap border-b border-r border-border bg-card px-2.5 text-left font-semibold text-foreground">
                                    {h}
                                </th>
                            ))}
                        </tr>
                    </thead>
                    <tbody>
                        {tab === 'assets' &&
                            bodyRows.map((r, i) => (
                                <tr
                                    key={`${r.asset.id}-${flash.added.has(r.asset.id) || flash.changed.has(r.asset.id) ? flash.n : 0}`}
                                    className={cn(flash.added.has(r.asset.id) ? 'mk-row-in' : flash.changed.has(r.asset.id) ? 'mk-row-update' : '')}
                                >
                                    <th className="sticky left-0 border-b border-r border-border bg-muted text-center text-[11px] font-medium text-muted-foreground" aria-hidden>
                                        {i + 2}
                                    </th>
                                    {SHEET_COLS.map((c) => {
                                        const v = sheetCell(c.key, r);
                                        const right = c.type === 'money' || c.type === 'number' || c.type === 'percent';
                                        return (
                                            <td key={c.key} className={cn('h-8 whitespace-nowrap border-b border-r border-border px-2.5 tabular text-foreground', right && 'text-right')}>
                                                {v}
                                            </td>
                                        );
                                    })}
                                </tr>
                            ))}
                        {tab === 'summary' && (
                            <tr key={`sum-${flash.n}`} className={flash.n ? 'mk-row-update' : ''}>
                                <th className="sticky left-0 border-b border-r border-border bg-muted text-center text-[11px] font-medium text-muted-foreground" aria-hidden>
                                    2
                                </th>
                                {summaryRow.map((v, i) => (
                                    <td key={i} className={cn('h-8 whitespace-nowrap border-b border-r border-border px-2.5 tabular text-foreground', i > 0 && i !== 6 && 'text-right', i === 7 && 'font-semibold')}>
                                        {v}
                                    </td>
                                ))}
                            </tr>
                        )}
                        {Array.from({ length: Math.max(0, minRows - (tab === 'assets' ? bodyRows.length : 1)) }).map((_, i) => (
                            <tr key={`empty-${i}`} aria-hidden>
                                <th className="sticky left-0 border-b border-r border-border bg-muted text-center text-[11px] font-medium text-muted-foreground">
                                    {(tab === 'assets' ? bodyRows.length : 1) + i + 2}
                                </th>
                                {cols.map((_, j) => (
                                    <td key={j} className="h-8 border-b border-r border-border" />
                                ))}
                            </tr>
                        ))}
                    </tbody>
                </table>
            </div>

            <div className="flex items-center gap-1 border-t border-border bg-muted/50 px-2 py-1.5" role="tablist" aria-label="Sheet tabs">
                {(
                    [
                        ['assets', 'Assets'],
                        ['summary', 'Summary'],
                    ] as const
                ).map(([k, l]) => (
                    <button
                        key={k}
                        role="tab"
                        aria-selected={tab === k}
                        onClick={() => setTab(k)}
                        className={cn(
                            'h-8 rounded-md px-3 text-[13px] font-medium transition-colors duration-200 focus-visible:outline-2 focus-visible:outline-ring',
                            tab === k ? 'bg-card text-primary shadow-[0_1px_2px_rgb(16_41_43/0.08)]' : 'text-muted-foreground hover:text-foreground'
                        )}
                    >
                        {l}
                    </button>
                ))}
                <span className="ml-auto hidden truncate pr-2 text-[11.5px] text-muted-foreground sm:block">Liabilities · Donations · History · Settings</span>
            </div>
        </div>
    );
}
