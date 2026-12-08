'use client';

import { useEffect, useMemo, useState } from 'react';
import { PieChart } from 'lucide-react';
import Link from 'next/link';
import type { WealthFlow, WealthGroup } from '@/lib/wealth-flow';
import { cn } from '@/lib/utils';
import Segmented from '@/components/ui/segmented';

type View = 'flow' | 'breakdown' | 'donut';
const VIEW_KEY = 'zakatfolio.wealthView';

/**
 * "Where your wealth goes" (docs/brand §9): one card, three views of the same
 * numbers. Each asset family keeps its chart colour in every view; labels use
 * text colours. The Breakdown table doubles as the text alternative.
 */
export default function WealthChart({ flow, format }: { flow: WealthFlow; format: (n: number) => string }) {
    const [view, setView] = useState<View>('donut');
    const [highlightZakat, setHighlightZakat] = useState(false);

    // Remember the last view on this device; phones open on Donut.
    useEffect(() => {
        let saved: string | null = null;
        try {
            saved = window.localStorage.getItem(VIEW_KEY);
        } catch {}
        const initial = saved === 'flow' || saved === 'breakdown' || saved === 'donut'
            ? saved
            : window.matchMedia('(min-width: 768px)').matches ? 'flow' : 'donut';
        // eslint-disable-next-line react-hooks/set-state-in-effect -- reading a per-device preference once
        setView(initial);
    }, []);
    const choose = (v: View) => {
        setView(v);
        try {
            window.localStorage.setItem(VIEW_KEY, v);
        } catch {}
    };

    if (flow.groups.length === 0) {
        return (
            <section className="rounded-2xl border border-dashed border-border bg-card p-8 text-center">
                <PieChart className="mx-auto mb-3 text-muted-foreground" size={24} strokeWidth={1.75} />
                <h2 className="font-display text-h3 text-foreground">Where your wealth goes</h2>
                <p className="mt-1 text-sm text-muted-foreground max-w-sm mx-auto">
                    Add what you own and we&rsquo;ll show how it splits into what you keep, what&rsquo;s exempt and your Zakat.
                </p>
                <Link href="/dashboard/assets" className="mt-4 inline-flex h-10 items-center rounded-[10px] bg-primary px-4 text-sm font-semibold text-primary-foreground hover:bg-primary-hover transition-colors duration-[var(--duration-fast)]">
                    Add an asset
                </Link>
            </section>
        );
    }

    return (
        <section className="rounded-2xl border border-border bg-card p-4 sm:p-6" aria-labelledby="wealth-chart-title">
            <div className="flex flex-wrap items-center justify-between gap-3">
                <h2 id="wealth-chart-title" className="font-display text-h3 sm:text-[1.625rem] text-foreground">
                    Where your wealth goes
                </h2>
                <div className="flex items-center gap-3">
                    {view === 'flow' && (
                        <label className="flex items-center gap-2 text-sm text-muted-foreground cursor-pointer select-none">
                            <input
                                type="checkbox"
                                className="h-4 w-4 accent-primary"
                                checked={highlightZakat}
                                onChange={(e) => setHighlightZakat(e.target.checked)}
                            />
                            Highlight Zakat
                        </label>
                    )}
                    <Segmented
                        label="Chart view"
                        value={view}
                        onChange={choose}
                        options={[
                            { value: 'flow', label: 'Flow' },
                            { value: 'breakdown', label: 'Breakdown' },
                            { value: 'donut', label: 'Donut' },
                        ]}
                    />
                </div>
            </div>

            <div className="mt-5">
                {view === 'flow' && <FlowView flow={flow} format={format} highlightZakat={highlightZakat} />}
                {view === 'breakdown' && <BreakdownView flow={flow} format={format} />}
                {view === 'donut' && <DonutView flow={flow} format={format} />}
            </div>

            <SummaryRow flow={flow} format={format} />
        </section>
    );
}

/* ── Shared ─────────────────────────────────────────────────────────────── */

function SummaryRow({ flow, format }: { flow: WealthFlow; format: (n: number) => string }) {
    const items: [string, string, boolean?][] = [
        ['Total assets', format(flow.totalGross)],
        ['Exempt', flow.totalExempt > 0 ? `−${format(flow.totalExempt)}` : format(0)],
        ['Zakatable', format(flow.totalZakatable)],
    ];
    return (
        <dl className="mt-6 grid grid-cols-2 sm:grid-cols-4 gap-x-4 gap-y-3 border-t border-border pt-4">
            {items.map(([k, v]) => (
                <div key={k}>
                    <dt className="text-label uppercase font-semibold text-muted-foreground">{k}</dt>
                    <dd className="mt-1 text-base font-semibold text-foreground tabular-nums">{v}</dd>
                </div>
            ))}
            <div>
                <dt className="text-label uppercase font-semibold text-muted-foreground">Zakat due</dt>
                <dd className="mt-0.5 font-display text-[1.75rem] leading-none text-primary tabular-nums">{format(flow.zakatDue)}</dd>
            </div>
        </dl>
    );
}

interface Tip {
    left: number;
    top: number;
    title: string;
    lines: string[];
}

function useTooltip() {
    const [box, setBox] = useState<HTMLDivElement | null>(null);
    const [tip, setTip] = useState<Tip | null>(null);
    const show = (e: React.MouseEvent | React.FocusEvent, title: string, lines: string[]) => {
        if (!box) return;
        const b = box.getBoundingClientRect();
        let x: number, y: number;
        if ('clientX' in e) {
            x = e.clientX - b.left;
            y = e.clientY - b.top;
        } else {
            const t = (e.target as Element).getBoundingClientRect();
            x = t.left + t.width / 2 - b.left;
            y = t.top - b.top;
        }
        setTip({ left: Math.max(0, Math.min(x + 12, b.width - 220)), top: y + 12, title, lines });
    };
    const hide = () => setTip(null);
    const node = tip && (
        <div
            role="tooltip"
            className="pointer-events-none absolute z-10 min-w-40 max-w-64 rounded-[10px] border border-border bg-popover px-3 py-2 text-sm shadow-overlay"
            style={{ left: tip.left, top: tip.top }}
        >
            <p className="font-semibold text-foreground">{tip.title}</p>
            {tip.lines.map((l) => (
                <p key={l} className="text-muted-foreground tabular-nums">{l}</p>
            ))}
        </div>
    );
    return { setBox, show, hide, node };
}

const pct = (n: number, d: number) => (d > 0 ? `${((n / d) * 100).toFixed(n / d < 0.1 ? 1 : 0)}%` : '0%');

/* ── 1. Flow (Sankey) ───────────────────────────────────────────────────── */

type Sink = 'retained' | 'zakat' | 'exempt';
const SINKS: { key: Sink; label: string; color: string }[] = [
    { key: 'retained', label: 'Retained', color: 'var(--muted-foreground)' },
    { key: 'zakat', label: 'Zakat due', color: 'var(--primary)' },
    { key: 'exempt', label: 'Exempt', color: 'var(--input)' },
];

function FlowView({ flow, format, highlightZakat }: { flow: WealthFlow; format: (n: number) => string; highlightZakat: boolean }) {
    const { setBox, show, hide, node: tipNode } = useTooltip();
    const [hover, setHover] = useState<string | null>(null);

    const W = 760;
    const H = Math.max(260, 64 * flow.groups.length + 40);
    const PAD_Y = 8;
    const NODE_W = 10;
    const LEFT_X = 170;
    const RIGHT_X = W - 190;
    const GAP_L = 12;
    const GAP_R = 18;

    const layout = useMemo(() => {
        const total = flow.totalGross || 1;
        const sinkTotals: Record<Sink, number> = {
            retained: flow.groups.reduce((t, g) => t + g.retained, 0),
            zakat: flow.zakatDue,
            exempt: flow.totalExempt,
        };
        const activeSinks = SINKS.filter((s) => sinkTotals[s.key] > 0);
        const usableL = H - 2 * PAD_Y - GAP_L * (flow.groups.length - 1);
        const usableR = H - 2 * PAD_Y - GAP_R * (activeSinks.length - 1);
        const scale = Math.min(usableL, usableR) / total;

        // Left nodes
        const left: { g: WealthGroup; y: number; h: number }[] = [];
        for (const g of flow.groups) {
            const prev = left[left.length - 1];
            left.push({ g, y: prev ? prev.y + prev.h + GAP_L : PAD_Y, h: Math.max(2, g.gross * scale) });
        }
        // Right nodes, stacked Retained, Zakat, Exempt; centred vertically
        const rightH = activeSinks.reduce((t, s) => t + Math.max(3, sinkTotals[s.key] * scale), 0) + GAP_R * (activeSinks.length - 1);
        let ry = (H - rightH) / 2;
        const right = new Map<Sink, { y: number; h: number; total: number; cursor: number }>();
        for (const s of activeSinks) {
            const h = Math.max(3, sinkTotals[s.key] * scale);
            right.set(s.key, { y: ry, h, total: sinkTotals[s.key], cursor: ry });
            ry += h + GAP_R;
        }
        // Links: for each left node, outflows in sink order
        const links: { id: string; g: WealthGroup; sink: Sink; value: number; y0: number; y1: number; w: number }[] = [];
        for (const n of left) {
            let cursor = n.y;
            for (const s of activeSinks) {
                const value = n.g[s.key];
                if (!(value > 0)) continue;
                const w = value * scale;
                const r = right.get(s.key)!;
                const rw = r.total > 0 ? (value / r.total) * r.h : w;
                links.push({ id: `${n.g.key}-${s.key}`, g: n.g, sink: s.key, value, y0: cursor + w / 2, y1: r.cursor + rw / 2, w: Math.max(w, 0) });
                cursor += w;
                r.cursor += rw;
            }
        }
        return { left, right, links, activeSinks, sinkTotals };
    }, [flow, H]);

    const mid = (LEFT_X + NODE_W + RIGHT_X) / 2;
    const path = (y0: number, y1: number) =>
        `M${LEFT_X + NODE_W},${y0} C${mid},${y0} ${mid},${y1} ${RIGHT_X},${y1}`;

    return (
        <div ref={setBox} className="relative -mx-4 sm:mx-0 overflow-x-auto">
            <svg viewBox={`0 0 ${W} ${H}`} className="block w-full min-w-[560px] h-auto" role="img" aria-label="How each asset splits into retained wealth, Zakat due and exempt amounts. The Breakdown view has the same figures as a table.">
                {layout.links.map((l) => {
                    const isZakat = l.sink === 'zakat';
                    const dim = (hover && hover !== l.id) || (highlightZakat && !isZakat);
                    const thin = l.w < 1;
                    return (
                        <path
                            key={l.id}
                            d={path(l.y0, l.y1)}
                            fill="none"
                            stroke={l.g.color}
                            strokeOpacity={dim ? 0.08 : isZakat ? 0.85 : 0.3}
                            strokeWidth={thin ? 1.6 : l.w}
                            className="transition-[stroke-opacity] duration-[var(--duration-base)] ease-soft cursor-pointer"
                            onMouseMove={(e) => {
                                setHover(l.id);
                                show(e, `${l.g.label} → ${SINKS.find((s) => s.key === l.sink)!.label}`, [
                                    isZakat ? `2.5% of ${format(l.g.zakatable)} · ${format(l.value)}` : format(l.value),
                                    ...(l.sink === 'exempt' && l.g.exemptReason ? [l.g.exemptReason] : []),
                                ]);
                            }}
                            onMouseLeave={() => {
                                setHover(null);
                                hide();
                            }}
                        />
                    );
                })}
                {layout.left.map((n) => (
                    <g key={n.g.key}>
                        <rect x={LEFT_X} y={n.y} width={NODE_W} height={n.h} rx={2} style={{ fill: n.g.color }} />
                        <text x={LEFT_X - 10} y={n.y + n.h / 2 - 7} textAnchor="end" className="fill-foreground text-[13px] font-semibold">
                            {n.g.label}
                        </text>
                        <text x={LEFT_X - 10} y={n.y + n.h / 2 + 10} textAnchor="end" className="fill-muted-foreground text-[12px] tabular-nums">
                            {format(n.g.gross)}
                        </text>
                    </g>
                ))}
                {layout.activeSinks.map((s) => {
                    const r = layout.right.get(s.key)!;
                    const isZakat = s.key === 'zakat';
                    return (
                        <g key={s.key}>
                            <rect x={RIGHT_X} y={r.y} width={NODE_W} height={r.h} rx={2} style={{ fill: s.color }} />
                            <text x={RIGHT_X + NODE_W + 10} y={r.y + r.h / 2 - 7} className={cn('text-[13px]', isZakat ? 'fill-primary font-bold' : 'fill-foreground font-semibold')}>
                                {s.label}
                            </text>
                            <text x={RIGHT_X + NODE_W + 10} y={r.y + r.h / 2 + 10} className="fill-muted-foreground text-[12px] tabular-nums">
                                {isZakat ? `${format(r.total)} · 2.5% of ${format(flow.totalZakatable)}` : format(r.total)}
                            </text>
                        </g>
                    );
                })}
            </svg>
            {tipNode}
        </div>
    );
}

/* ── 2. Breakdown ───────────────────────────────────────────────────────── */

function BreakdownView({ flow, format }: { flow: WealthFlow; format: (n: number) => string }) {
    const { setBox, show, hide, node: tipNode } = useTooltip();
    const parts = flow.groups.filter((g) => g.zakatable > 0);
    return (
        <div ref={setBox} className="relative">
            <div className="flex h-4 w-full gap-[2px]" role="img" aria-label="Zakatable wealth by asset">
                {parts.map((g) => (
                    <div
                        key={g.key}
                        tabIndex={0}
                        className="h-full first:rounded-l-[4px] last:rounded-r-[4px] outline-offset-2"
                        style={{ width: `${(g.zakatable / (flow.totalZakatable || 1)) * 100}%`, background: g.color }}
                        onMouseMove={(e) => show(e, g.label, [format(g.zakatable), `${pct(g.zakatable, flow.totalZakatable)} of zakatable`, `Zakat ${format(g.zakat)}`])}
                        onFocus={(e) => show(e, g.label, [format(g.zakatable), `${pct(g.zakatable, flow.totalZakatable)} of zakatable`, `Zakat ${format(g.zakat)}`])}
                        onMouseLeave={hide}
                        onBlur={hide}
                    />
                ))}
            </div>
            <ul className="mt-3 flex flex-wrap gap-x-5 gap-y-1.5 text-sm">
                {parts.map((g) => (
                    <li key={g.key} className="flex items-center gap-2">
                        <span className="h-2.5 w-2.5 rounded-full" style={{ background: g.color }} />
                        <span className="text-muted-foreground">{g.label}</span>
                        <span className="font-semibold text-foreground tabular-nums">{format(g.zakatable)}</span>
                    </li>
                ))}
            </ul>
            <div className="mt-5 -mx-4 sm:mx-0 overflow-x-auto">
                <table className="w-full min-w-[520px] text-sm">
                    <caption className="sr-only">Your assets, what is exempt, what is zakatable, and the Zakat on each</caption>
                    <thead>
                        <tr className="text-left text-label uppercase font-semibold text-muted-foreground">
                            <th className="py-2 pl-4 sm:pl-0 font-semibold">Asset</th>
                            <th className="py-2 text-right font-semibold">Value</th>
                            <th className="py-2 text-right font-semibold">Exempt</th>
                            <th className="py-2 text-right font-semibold">Zakatable</th>
                            <th className="py-2 pr-4 sm:pr-0 text-right font-semibold">Zakat</th>
                        </tr>
                    </thead>
                    <tbody>
                        {flow.groups.map((g) => (
                            <tr key={g.key} className="border-t border-border">
                                <td className="py-2.5 pl-4 sm:pl-0">
                                    <span className="inline-flex items-center gap-2 text-foreground">
                                        <span className="h-2.5 w-2.5 rounded-full" style={{ background: g.color }} />
                                        {g.label}
                                    </span>
                                </td>
                                <td className="py-2.5 text-right tabular-nums text-foreground">{format(g.gross)}</td>
                                <td className="py-2.5 text-right tabular-nums text-muted-foreground">{g.exempt > 0 ? `−${format(g.exempt)}` : '—'}</td>
                                <td className="py-2.5 text-right tabular-nums text-foreground">{format(g.zakatable)}</td>
                                <td className="py-2.5 pr-4 sm:pr-0 text-right tabular-nums font-semibold text-foreground">{format(g.zakat)}</td>
                            </tr>
                        ))}
                        <tr className="border-t-2 border-border font-semibold">
                            <td className="py-2.5 pl-4 sm:pl-0 text-foreground">Total</td>
                            <td className="py-2.5 text-right tabular-nums text-foreground">{format(flow.totalGross)}</td>
                            <td className="py-2.5 text-right tabular-nums text-muted-foreground">{flow.totalExempt > 0 ? `−${format(flow.totalExempt)}` : '—'}</td>
                            <td className="py-2.5 text-right tabular-nums text-foreground">{format(flow.totalZakatable)}</td>
                            <td className="py-2.5 pr-4 sm:pr-0 text-right tabular-nums text-primary">{format(flow.zakatDue)}</td>
                        </tr>
                    </tbody>
                </table>
            </div>
            {tipNode}
        </div>
    );
}

/* ── 3. Donut ───────────────────────────────────────────────────────────── */

function arc(cx: number, cy: number, r0: number, r1: number, a0: number, a1: number) {
    const p = (r: number, a: number) => [cx + r * Math.sin(a), cy - r * Math.cos(a)];
    const large = a1 - a0 > Math.PI ? 1 : 0;
    const [x0, y0] = p(r1, a0);
    const [x1, y1] = p(r1, a1);
    const [x2, y2] = p(r0, a1);
    const [x3, y3] = p(r0, a0);
    return `M${x0},${y0} A${r1},${r1} 0 ${large} 1 ${x1},${y1} L${x2},${y2} A${r0},${r0} 0 ${large} 0 ${x3},${y3} Z`;
}

function DonutView({ flow, format }: { flow: WealthFlow; format: (n: number) => string }) {
    const { setBox, show, hide, node: tipNode } = useTooltip();
    const parts = flow.groups.filter((g) => g.zakatable > 0);
    const total = flow.totalZakatable || 1;
    const S = 240;
    const c = S / 2;
    const gap = parts.length > 1 ? 0.025 : 0; // radians, shows as a surface gap
    const segs: { g: WealthGroup; a0: number; a1: number }[] = [];
    for (const g of parts) {
        const start = segs.length ? segs[segs.length - 1].a1 + gap / 2 : 0;
        const sweep = (g.zakatable / total) * Math.PI * 2;
        segs.push({ g, a0: start + gap / 2, a1: start + sweep - gap / 2 });
    }
    const hasRetirement = flow.groups.some((g) => g.key === 'retirement');

    return (
        <div ref={setBox} className="relative flex flex-col sm:flex-row items-center gap-6 sm:gap-10">
            <div className="relative shrink-0" style={{ width: S, height: S }}>
                <svg viewBox={`0 0 ${S} ${S}`} width={S} height={S} role="img" aria-label="Zakatable wealth by asset">
                    {segs.length === 1 ? (
                        <circle cx={c} cy={c} r={(c - 4 + c - 34) / 2} fill="none" strokeWidth={30} style={{ stroke: segs[0].g.color }} />
                    ) : (
                        segs.map((s) => (
                            <path
                                key={s.g.key}
                                d={arc(c, c, c - 34, c - 4, s.a0, s.a1)}
                                style={{ fill: s.g.color }}
                                tabIndex={0}
                                className="outline-none focus-visible:opacity-80 cursor-pointer"
                                onMouseMove={(e) => show(e, s.g.label, [format(s.g.zakatable), pct(s.g.zakatable, total)])}
                                onFocus={(e) => show(e, s.g.label, [format(s.g.zakatable), pct(s.g.zakatable, total)])}
                                onMouseLeave={hide}
                                onBlur={hide}
                            />
                        ))
                    )}
                </svg>
                <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center text-center">
                    <span className="text-label uppercase font-semibold text-muted-foreground">Zakat due</span>
                    <span className="font-display text-[2rem] leading-tight text-primary tabular-nums">{format(flow.zakatDue)}</span>
                    <span className="text-xs text-muted-foreground tabular-nums">2.5% of {format(flow.totalZakatable)}</span>
                </div>
            </div>
            <div className="w-full">
                <ul className="space-y-2.5">
                    {parts.map((g) => (
                        <li key={g.key} className="flex items-center justify-between gap-4 text-sm">
                            <span className="flex items-center gap-2.5 text-foreground">
                                <span className="h-2.5 w-2.5 rounded-full" style={{ background: g.color }} />
                                {g.label}
                            </span>
                            <span className="tabular-nums">
                                <span className="font-semibold text-foreground">{format(g.zakatable)}</span>
                                <span className="ml-2 inline-block w-12 text-right text-muted-foreground">{pct(g.zakatable, total)}</span>
                            </span>
                        </li>
                    ))}
                </ul>
                {hasRetirement && (
                    <p className="mt-4 text-xs text-muted-foreground">Retirement is shown after estimated tax and penalty.</p>
                )}
            </div>
            {tipNode}
        </div>
    );
}
