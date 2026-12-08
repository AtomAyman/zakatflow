'use client';

/**
 * "Where your wealth goes" (brand guide §9): one card, three views
 * (Flow · Breakdown · Donut) sharing one asset-to-colour mapping, a summary
 * row below every view and a table that doubles as the text alternative.
 */
import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { buildFolio, type CategoryRow, type Folio } from './sample-data';
import { SampleTag, Segmented, Tooltip, compact, pct, tipAt, useInViewOnce, useMedia, useStoredString, usd, type TipState } from './ui';
import { cn } from '@/lib/utils';

type View = 'flow' | 'breakdown' | 'donut';
const VIEWS = ['flow', 'breakdown', 'donut'] as const;
const PREF_KEY = 'zf.landing.chartView';

export function WealthChart({ folio: given }: { folio?: Folio }) {
    const folio = useMemo(() => given ?? buildFolio(), [given]);
    const [stored, setStored] = useStoredString(PREF_KEY);
    const phone = useMedia('(max-width: 767px)');
    const view: View = stored && (VIEWS as readonly string[]).includes(stored) ? (stored as View) : phone ? 'donut' : 'flow';
    const setView = (v: View) => setStored(v);
    const [highlightZakat, setHighlightZakat] = useState(false);
    const { ref, seen } = useInViewOnce<HTMLDivElement>(0.2);
    const [drawn, setDrawn] = useState<Set<View>>(new Set());

    // Draw each view in once, the first time it is seen.
    const animate = seen && !drawn.has(view);
    useEffect(() => {
        if (!animate) return;
        const t = window.setTimeout(() => setDrawn((d) => new Set(d).add(view)), 450);
        return () => window.clearTimeout(t);
    }, [animate, view]);
    const drawClass = !seen ? 'opacity-0' : animate ? 'mk-draw' : '';

    return (
        <div className="rounded-2xl border border-border bg-card p-4 sm:p-6">
            <div className="flex flex-wrap items-start justify-between gap-3">
                <div className="max-w-[60ch]">
                    <h3 className="text-h3 font-semibold text-foreground">Where your wealth goes</h3>
                    <p className="mt-1 text-sm text-muted-foreground">
                        Each asset flows to what you keep, what is exempt, and the 2.5% that is Zakat. Hover or tab through for details.
                    </p>
                </div>
                <SampleTag />
            </div>

            <div className="mt-4 flex flex-wrap items-center gap-2">
                <Segmented
                    label="Chart view"
                    value={view}
                    onChange={setView}
                    options={[
                        { value: 'flow', label: 'Flow' },
                        { value: 'breakdown', label: 'Breakdown' },
                        { value: 'donut', label: 'Donut' },
                    ]}
                />
                {view === 'flow' && (
                    <button
                        type="button"
                        aria-pressed={highlightZakat}
                        onClick={() => setHighlightZakat((h) => !h)}
                        className={cn(
                            'h-10 rounded-[10px] border px-3 text-sm font-medium transition-colors duration-200 focus-visible:outline-2 focus-visible:outline-ring',
                            highlightZakat ? 'border-primary bg-primary-soft text-primary' : 'border-border bg-card text-foreground hover:bg-muted'
                        )}
                    >
                        Highlight Zakat
                    </button>
                )}
            </div>

            <div ref={ref} className="mt-5">
                {view === 'flow' && (
                    <div className="-mx-4 overflow-x-auto px-4 sm:mx-0 sm:px-0" tabIndex={-1}>
                        <div className={cn('min-w-[560px]', drawClass)}>
                            <Sankey folio={folio} highlightZakat={highlightZakat} />
                        </div>
                    </div>
                )}
                {view === 'breakdown' && (
                    <div className={cn(drawClass, !animate && 'mk-fade')}>
                        <Breakdown folio={folio} />
                    </div>
                )}
                {view === 'donut' && (
                    <div className={cn(!seen ? 'opacity-0' : 'mk-fade')}>
                        <Donut folio={folio} animate={animate} />
                    </div>
                )}
            </div>

            <SummaryRow folio={folio} />
            <p className="mt-4 text-[12.5px] leading-relaxed text-muted-foreground">
                &ldquo;Exempt&rdquo; is the estimated tax and early-withdrawal penalty on retirement funds, which isn&rsquo;t zakatable. Debts are
                deducted separately.
            </p>
        </div>
    );
}

// ─── Summary row ──────────────────────────────────────────

function SummaryRow({ folio }: { folio: Folio }) {
    const items: { k: string; v: ReactNode }[] = [
        { k: 'Total assets', v: usd(folio.total) },
        { k: 'Exempt', v: `−${usd(folio.exempt)}` },
        { k: 'Zakatable', v: usd(folio.zakatable) },
    ];
    return (
        <dl className="mt-6 grid grid-cols-2 gap-x-4 gap-y-4 border-t border-border pt-5 sm:grid-cols-4">
            {items.map((i) => (
                <div key={i.k}>
                    <dt className="text-[13px] text-muted-foreground">{i.k}</dt>
                    <dd className="mt-1 text-xl font-semibold tabular text-foreground">{i.v}</dd>
                </div>
            ))}
            <div>
                <dt className="text-[13px] text-muted-foreground">Zakat due · {pct(folio.rate)}</dt>
                <dd className="mt-0.5 font-display text-[1.75rem] leading-none tabular text-primary">{usd(folio.zakat)}</dd>
            </div>
        </dl>
    );
}

// ─── Flow (Sankey) ────────────────────────────────────────

type Target = 'retained' | 'zakat' | 'exempt';

interface Flow {
    id: string;
    row: CategoryRow;
    target: Target;
    value: number;
    x0: number;
    y0: number;
    x1: number;
    y1: number;
    t: number;
}

const W_DEFAULT = 760;
const H = 340;
const NODE_W = 10;
const LX = 176;
const RIGHT_LABEL_W = 210;

function Sankey({ folio, highlightZakat }: { folio: Folio; highlightZakat: boolean }) {
    const box = useRef<HTMLDivElement>(null);
    const [hover, setHover] = useState<string | null>(null);
    const [tip, setTip] = useState<TipState | null>(null);
    // Draw at the card's own width so labels stay at their real type size.
    const [W, setW] = useState(W_DEFAULT);
    useEffect(() => {
        const el = box.current;
        if (!el || typeof ResizeObserver === 'undefined') return;
        const ro = new ResizeObserver(([e]) => setW(Math.max(560, Math.round(e.contentRect.width))));
        ro.observe(el);
        return () => ro.disconnect();
    }, []);
    const RX = W - RIGHT_LABEL_W;

    const layout = useMemo(() => {
        // Rows with an exempt part go last, so their flows to "Exempt" don't cross the others.
        const rows = [...folio.rows].sort((a, b) => Number(a.exempt > 0) - Number(b.exempt > 0));
        const gapL = 14;
        const gapR = 34;
        const pad = 12;
        const k = (H - pad * 2 - gapL * (rows.length - 1)) / folio.total;

        const parts = (r: CategoryRow): Record<Target, number> => ({
            retained: r.zakatable - r.zakat,
            zakat: r.zakat,
            exempt: r.exempt,
        });
        const totals: Record<Target, number> = { retained: 0, zakat: 0, exempt: 0 };
        rows.forEach((r) => {
            const p = parts(r);
            (Object.keys(p) as Target[]).forEach((t) => (totals[t] += p[t]));
        });
        const targets = (['retained', 'zakat', 'exempt'] as Target[]).filter((t) => totals[t] > 0);
        const th = (t: Target) => Math.max(3, totals[t] * k);
        const rightH = targets.reduce((s, t) => s + th(t), 0) + gapR * (targets.length - 1);
        const rightNodes: { t: Target; y: number; h: number; value: number }[] = [];
        for (let i = 0, y = (H - rightH) / 2; i < targets.length; i++) {
            const t = targets[i];
            rightNodes.push({ t, y, h: th(t), value: totals[t] });
            y += th(t) + gapR;
        }

        const leftNodes: { row: CategoryRow; y: number; h: number }[] = [];
        for (let i = 0, y = pad; i < rows.length; i++) {
            leftNodes.push({ row: rows[i], y, h: rows[i].value * k });
            y += rows[i].value * k + gapL;
        }

        const fill: Record<Target, number> = { retained: 0, zakat: 0, exempt: 0 };
        const flows: Flow[] = [];
        leftNodes.forEach((ln) => {
            let sy = ln.y;
            const p = parts(ln.row);
            (['retained', 'zakat', 'exempt'] as Target[]).forEach((t) => {
                if (p[t] <= 0) return;
                const node = rightNodes.find((n) => n.t === t)!;
                // The tiny Zakat node is drawn at a minimum height; spread its flows across it.
                const scale = node.h / (node.value * k);
                const t0 = p[t] * k;
                const t1 = t0 * scale;
                flows.push({
                    id: `${ln.row.key}-${t}`,
                    row: ln.row,
                    target: t,
                    value: p[t],
                    x0: LX + NODE_W,
                    y0: sy + t0 / 2,
                    x1: RX,
                    y1: node.y + fill[t] + t1 / 2,
                    t: t0,
                });
                sy += t0;
                fill[t] += t1;
            });
        });
        return { leftNodes, rightNodes, flows };
    }, [folio, RX]);

    const TARGET_LABEL: Record<Target, string> = { retained: 'Retained', zakat: 'Zakat due', exempt: 'Exempt' };
    const TARGET_COLOR: Record<Target, string> = { retained: 'var(--muted-foreground)', zakat: 'var(--primary)', exempt: 'var(--input)' };

    const flowTip = (f: Flow) => (
        <>
            <span className="font-semibold">
                {f.row.label} → {TARGET_LABEL[f.target]}
            </span>
            <span className="tabular"> · {usd(f.value)}</span>
            {f.target === 'zakat' && <span className="block text-muted-foreground">{pct(folio.rate)} of {usd(f.row.zakatable)}</span>}
            {f.target === 'exempt' && f.row.exemptReason && <span className="block text-muted-foreground">{f.row.exemptReason}</span>}
        </>
    );

    const show = (f: Flow, e: { clientX: number; clientY: number } | Element) => {
        setHover(f.id);
        setTip({ ...tipAt(box.current, e), content: flowTip(f) });
    };
    const clear = () => {
        setHover(null);
        setTip(null);
    };

    const opacityOf = (f: Flow) => {
        const isZ = f.target === 'zakat';
        const base = isZ ? 0.85 : 0.3;
        if (hover) return hover === f.id ? Math.max(base, 0.6) : 0.07;
        if (highlightZakat) return isZ ? 0.95 : 0.06;
        return base;
    };

    return (
        <div ref={box} className="relative" onMouseLeave={clear}>
            <svg viewBox={`0 0 ${W} ${H}`} className="block h-auto w-full" role="group" aria-label="Flow of each asset to retained, Zakat due and exempt">
                <g>
                    {layout.flows.map((f) => {
                        const xm = (f.x0 + f.x1) / 2;
                        const thin = f.t < 1;
                        const t1 = f.target === 'zakat' ? Math.max(f.t, 1) : f.t;
                        const d = thin
                            ? `M${f.x0},${f.y0} C${xm},${f.y0} ${xm},${f.y1} ${f.x1},${f.y1}`
                            : `M${f.x0},${f.y0 - f.t / 2} C${xm},${f.y0 - f.t / 2} ${xm},${f.y1 - t1 / 2} ${f.x1},${f.y1 - t1 / 2} L${f.x1},${f.y1 + t1 / 2} C${xm},${f.y1 + t1 / 2} ${xm},${f.y0 + f.t / 2} ${f.x0},${f.y0 + f.t / 2} Z`;
                        return (
                            <path
                                key={f.id}
                                d={d}
                                fill={thin ? 'none' : f.row.color}
                                stroke={thin ? f.row.color : 'none'}
                                strokeWidth={thin ? 1.6 : 0}
                                style={{ opacity: opacityOf(f), transition: 'opacity 200ms cubic-bezier(.2,.8,.2,1)' }}
                                tabIndex={0}
                                aria-label={`${f.row.label} to ${TARGET_LABEL[f.target]}: ${usd(f.value)}`}
                                onMouseMove={(e) => show(f, e)}
                                onFocus={(e) => show(f, e.currentTarget)}
                                onBlur={clear}
                                className="cursor-default outline-none focus-visible:[stroke:var(--ring)] focus-visible:[stroke-width:2]"
                            />
                        );
                    })}
                    {/* Wider invisible hit areas for the hairline flows */}
                    {layout.flows
                        .filter((f) => f.t < 1)
                        .map((f) => {
                            const xm = (f.x0 + f.x1) / 2;
                            return (
                                <path
                                    key={`hit-${f.id}`}
                                    d={`M${f.x0},${f.y0} C${xm},${f.y0} ${xm},${f.y1} ${f.x1},${f.y1}`}
                                    fill="none"
                                    stroke="transparent"
                                    strokeWidth={8}
                                    onMouseMove={(e) => show(f, e)}
                                    aria-hidden
                                />
                            );
                        })}
                </g>
                {layout.leftNodes.map((n) => (
                    <g key={n.row.key}>
                        <rect x={LX} y={n.y} width={NODE_W} height={n.h} rx={2} fill={n.row.color} />
                        <text x={LX - 10} y={n.y + n.h / 2 - 3} textAnchor="end" className="fill-foreground text-[13px] font-semibold">
                            {n.row.label}
                        </text>
                        <text x={LX - 10} y={n.y + n.h / 2 + 13} textAnchor="end" className="fill-muted-foreground text-[12px] tabular">
                            {usd(n.row.value)}
                        </text>
                    </g>
                ))}
                {layout.rightNodes.map((n) => (
                    <g key={n.t}>
                        <rect x={RX} y={n.y} width={NODE_W} height={n.h} rx={2} fill={TARGET_COLOR[n.t]} />
                        <text
                            x={RX + NODE_W + 10}
                            y={n.y + n.h / 2 - 3}
                            className={cn('text-[13px] font-semibold', n.t === 'zakat' ? 'fill-primary' : 'fill-foreground')}
                        >
                            {TARGET_LABEL[n.t]}
                        </text>
                        <text
                            x={RX + NODE_W + 10}
                            y={n.y + n.h / 2 + 13}
                            className={cn('text-[12px] tabular', n.t === 'zakat' ? 'fill-primary' : 'fill-muted-foreground')}
                        >
                            {n.t === 'zakat' ? `${usd(n.value)} · ${pct(folio.rate)} of ${compact(folio.zakatable)}` : usd(n.value)}
                        </text>
                    </g>
                ))}
            </svg>
            <Tooltip tip={tip} />
        </div>
    );
}

// ─── Breakdown ────────────────────────────────────────────

function Breakdown({ folio }: { folio: Folio }) {
    const box = useRef<HTMLDivElement>(null);
    const [tip, setTip] = useState<TipState | null>(null);
    const [hover, setHover] = useState<string | null>(null);
    const rows = folio.rows.filter((r) => r.zakatable > 0);
    const content = (r: CategoryRow) => (
        <>
            <span className="font-semibold">{r.label}</span>
            <span className="block tabular">
                {usd(r.zakatable)} · {pct(r.zakatable / folio.zakatable)} of zakatable
            </span>
            <span className="block text-muted-foreground tabular">Zakat {usd(r.zakat)}</span>
        </>
    );
    return (
        <div>
            <div ref={box} className="relative" onMouseLeave={() => (setTip(null), setHover(null))}>
                <p className="mb-2 text-[13px] text-muted-foreground">Zakatable wealth by asset · {usd(folio.zakatable)}</p>
                <div className="flex h-9 gap-[2px] overflow-hidden rounded-[4px]" role="list" aria-label="Zakatable wealth by asset">
                    {rows.map((r) => (
                        <div
                            key={r.key}
                            role="listitem"
                            tabIndex={0}
                            aria-label={`${r.label}: ${usd(r.zakatable)}, ${pct(r.zakatable / folio.zakatable)} of zakatable, Zakat ${usd(r.zakat)}`}
                            className="h-full outline-none transition-opacity duration-200 focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-inset"
                            style={{
                                width: `${(r.zakatable / folio.zakatable) * 100}%`,
                                background: r.color,
                                opacity: hover && hover !== r.key ? 0.35 : 1,
                            }}
                            onMouseMove={(e) => (setHover(r.key), setTip({ ...tipAt(box.current, e), content: content(r) }))}
                            onFocus={(e) => (setHover(r.key), setTip({ ...tipAt(box.current, e.currentTarget), content: content(r) }))}
                            onBlur={() => (setTip(null), setHover(null))}
                        />
                    ))}
                </div>
                <Tooltip tip={tip} />
            </div>
            <ul className="mt-4 flex flex-wrap gap-x-5 gap-y-2">
                {rows.map((r) => (
                    <li key={r.key} className="flex items-center gap-2 text-[13px]">
                        <span className="size-2.5 rounded-[3px]" style={{ background: r.color }} aria-hidden />
                        <span className="text-foreground">{r.label}</span>
                        <span className="tabular text-muted-foreground">{usd(r.zakatable)}</span>
                    </li>
                ))}
            </ul>
            <ChartTable folio={folio} />
        </div>
    );
}

function ChartTable({ folio }: { folio: Folio }) {
    return (
        <div className="mt-5 overflow-x-auto">
            <table className="w-full min-w-[480px] text-sm">
                <caption className="sr-only">Sample figures: value, exempt part, zakatable part and Zakat for each asset</caption>
                <thead>
                    <tr className="border-b border-border text-left text-[12.5px] text-muted-foreground">
                        <th scope="col" className="py-2 pr-3 font-medium">Asset</th>
                        <th scope="col" className="py-2 px-3 text-right font-medium">Value</th>
                        <th scope="col" className="py-2 px-3 text-right font-medium">Exempt</th>
                        <th scope="col" className="py-2 px-3 text-right font-medium">Zakatable</th>
                        <th scope="col" className="py-2 pl-3 text-right font-medium">Zakat</th>
                    </tr>
                </thead>
                <tbody>
                    {folio.rows.map((r) => (
                        <tr key={r.key} className="border-b border-border">
                            <th scope="row" className="py-2.5 pr-3 text-left font-medium text-foreground">
                                <span className="inline-flex items-center gap-2">
                                    <span className="size-2.5 rounded-[3px]" style={{ background: r.color }} aria-hidden />
                                    {r.label}
                                </span>
                            </th>
                            <td className="py-2.5 px-3 text-right text-foreground">{usd(r.value)}</td>
                            <td className="py-2.5 px-3 text-right text-muted-foreground">{r.exempt ? `−${usd(r.exempt)}` : '–'}</td>
                            <td className="py-2.5 px-3 text-right text-foreground">{usd(r.zakatable)}</td>
                            <td className="py-2.5 pl-3 text-right text-foreground">{usd(r.zakat)}</td>
                        </tr>
                    ))}
                </tbody>
                <tfoot>
                    <tr className="font-semibold text-foreground">
                        <th scope="row" className="py-2.5 pr-3 text-left">Total</th>
                        <td className="py-2.5 px-3 text-right">{usd(folio.total)}</td>
                        <td className="py-2.5 px-3 text-right">−{usd(folio.exempt)}</td>
                        <td className="py-2.5 px-3 text-right">{usd(folio.zakatable)}</td>
                        <td className="py-2.5 pl-3 text-right text-primary">{usd(folio.zakat)}</td>
                    </tr>
                </tfoot>
            </table>
        </div>
    );
}

// ─── Donut ────────────────────────────────────────────────

function arc(cx: number, cy: number, R: number, r: number, a0: number, a1: number) {
    const p = (rad: number, a: number) => [cx + rad * Math.sin(a), cy - rad * Math.cos(a)];
    const large = a1 - a0 > Math.PI ? 1 : 0;
    const [x0, y0] = p(R, a0);
    const [x1, y1] = p(R, a1);
    const [x2, y2] = p(r, a1);
    const [x3, y3] = p(r, a0);
    return `M${x0},${y0} A${R},${R} 0 ${large} 1 ${x1},${y1} L${x2},${y2} A${r},${r} 0 ${large} 0 ${x3},${y3} Z`;
}

function Donut({ folio, animate }: { folio: Folio; animate: boolean }) {
    const box = useRef<HTMLDivElement>(null);
    const [tip, setTip] = useState<TipState | null>(null);
    const [hover, setHover] = useState<string | null>(null);
    const rows = folio.rows.filter((r) => r.zakatable > 0);
    const S = 240;
    const R = 112;
    const r = 80;
    const segs: { row: CategoryRow; a0: number; a1: number }[] = [];
    for (let i = 0, a = 0; i < rows.length; i++) {
        const span = (rows[i].zakatable / folio.zakatable) * Math.PI * 2;
        segs.push({ row: rows[i], a0: a, a1: a + span });
        a += span;
    }
    const content = (row: CategoryRow) => (
        <>
            <span className="font-semibold">{row.label}</span>
            <span className="block tabular">
                {usd(row.zakatable)} · {pct(row.zakatable / folio.zakatable)}
            </span>
            <span className="block text-muted-foreground tabular">Zakat {usd(row.zakat)}</span>
        </>
    );
    return (
        <div className="grid items-center gap-6 md:grid-cols-[minmax(240px,300px)_1fr]">
            <div ref={box} className="relative mx-auto w-full max-w-[300px]" onMouseLeave={() => (setTip(null), setHover(null))}>
                <svg viewBox={`0 0 ${S} ${S}`} className={cn('block h-auto w-full', animate && 'mk-fade')} role="group" aria-label="Zakatable wealth by asset">
                    {segs.map((s) => (
                        <path
                            key={s.row.key}
                            d={arc(S / 2, S / 2, R, r, s.a0, s.a1)}
                            fill={s.row.color}
                            stroke="var(--card)"
                            strokeWidth={2}
                            tabIndex={0}
                            aria-label={`${s.row.label}: ${usd(s.row.zakatable)}, ${pct(s.row.zakatable / folio.zakatable)}`}
                            style={{ opacity: hover && hover !== s.row.key ? 0.35 : 1, transition: 'opacity 200ms' }}
                            className="outline-none focus-visible:[stroke:var(--ring)] focus-visible:[stroke-width:3]"
                            onMouseMove={(e) => (setHover(s.row.key), setTip({ ...tipAt(box.current, e), content: content(s.row) }))}
                            onFocus={(e) => (setHover(s.row.key), setTip({ ...tipAt(box.current, e.currentTarget), content: content(s.row) }))}
                            onBlur={() => (setTip(null), setHover(null))}
                        />
                    ))}
                </svg>
                <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center text-center">
                    <span className="text-[12.5px] text-muted-foreground">Zakat due</span>
                    <span className="font-display text-[2rem] leading-none tabular text-primary">{usd(folio.zakat)}</span>
                    <span className="mt-1 text-[12px] text-muted-foreground tabular">
                        {pct(folio.rate)} of {compact(folio.zakatable)}
                    </span>
                </div>
                <Tooltip tip={tip} />
            </div>
            <div>
                <ul className="divide-y divide-border">
                    {rows.map((row) => (
                        <li key={row.key} className="flex items-center justify-between gap-3 py-2.5 text-sm">
                            <span className="flex items-center gap-2 text-foreground">
                                <span className="size-2.5 rounded-[3px]" style={{ background: row.color }} aria-hidden />
                                {row.label}
                            </span>
                            <span className="tabular text-foreground">
                                {usd(row.zakatable)}
                                <span className="ml-2 inline-block w-12 text-right text-muted-foreground">{pct(row.zakatable / folio.zakatable, 0)}</span>
                            </span>
                        </li>
                    ))}
                </ul>
                <p className="mt-3 text-[12.5px] text-muted-foreground">Retirement is shown after estimated tax and penalty.</p>
            </div>
        </div>
    );
}
