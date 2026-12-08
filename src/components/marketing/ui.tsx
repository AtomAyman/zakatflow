'use client';

/**
 * Interactive building blocks for the marketing pages: a segmented control,
 * a tooltip, a draw-in-once hook and a per-device preference. Server-safe
 * helpers are in ./base and re-exported here for client components.
 */
import { useEffect, useRef, useState, useSyncExternalStore, type ReactNode, type KeyboardEvent } from 'react';
import { cn } from '@/lib/utils';

export { usd, compact, pct, btn, Eyebrow, SampleTag, SectionHead } from './base';

// ─── Segmented control (a radio group, arrow keys move) ──

export function Segmented<T extends string>({
    options,
    value,
    onChange,
    label,
    size = 'md',
    className,
}: {
    options: { value: T; label: ReactNode }[];
    value: T;
    onChange: (v: T) => void;
    label: string;
    size?: 'sm' | 'md';
    className?: string;
}) {
    const refs = useRef<(HTMLButtonElement | null)[]>([]);
    const onKey = (e: KeyboardEvent, i: number) => {
        const dir = e.key === 'ArrowRight' || e.key === 'ArrowDown' ? 1 : e.key === 'ArrowLeft' || e.key === 'ArrowUp' ? -1 : 0;
        if (!dir) return;
        e.preventDefault();
        const next = (i + dir + options.length) % options.length;
        onChange(options[next].value);
        refs.current[next]?.focus();
    };
    return (
        <div role="radiogroup" aria-label={label} className={cn('inline-flex rounded-[10px] bg-muted p-1 gap-0.5', className)}>
            {options.map((o, i) => {
                const on = o.value === value;
                return (
                    <button
                        key={o.value}
                        ref={(el) => {
                            refs.current[i] = el;
                        }}
                        type="button"
                        role="radio"
                        aria-checked={on}
                        tabIndex={on ? 0 : -1}
                        onClick={() => onChange(o.value)}
                        onKeyDown={(e) => onKey(e, i)}
                        className={cn(
                            'rounded-[7px] font-medium transition-colors duration-200 ease-soft focus-visible:outline-2 focus-visible:outline-ring focus-visible:outline-offset-1',
                            size === 'sm' ? 'h-7 px-2.5 text-[13px]' : 'h-8 px-3 text-sm',
                            on ? 'bg-card text-foreground shadow-[0_1px_2px_rgb(16_41_43/0.08)]' : 'text-muted-foreground hover:text-foreground'
                        )}
                    >
                        {o.label}
                    </button>
                );
            })}
        </div>
    );
}

// ─── Draw in once, on first view ──────────────────────────

export function useInViewOnce<T extends Element>(threshold = 0.25) {
    const ref = useRef<T>(null);
    const [seen, setSeen] = useState(false);
    useEffect(() => {
        const el = ref.current;
        if (!el || seen) return;
        if (typeof IntersectionObserver === 'undefined') {
            const id = requestAnimationFrame(() => setSeen(true));
            return () => cancelAnimationFrame(id);
        }
        const io = new IntersectionObserver(
            (entries) => {
                if (entries.some((e) => e.isIntersecting)) {
                    setSeen(true);
                    io.disconnect();
                }
            },
            { threshold }
        );
        io.observe(el);
        return () => io.disconnect();
    }, [seen, threshold]);
    return { ref, seen };
}

// ─── Tooltip (positioned inside a relative container) ────

export interface TipState {
    x: number;
    y: number;
    content: ReactNode;
}

export function Tooltip({ tip }: { tip: TipState | null }) {
    if (!tip) return null;
    return (
        <div
            role="tooltip"
            className="mk-fade pointer-events-none absolute z-20 max-w-[260px] -translate-x-1/2 -translate-y-[calc(100%+10px)] rounded-[10px] border border-border bg-popover px-3 py-2 text-[13px] leading-snug text-popover-foreground shadow-overlay"
            style={{ left: tip.x, top: tip.y }}
        >
            {tip.content}
        </div>
    );
}

/** Tooltip position from a pointer or a focused element, relative to `box`. */
export function tipAt(box: HTMLElement | null, e: { clientX: number; clientY: number } | Element): { x: number; y: number } {
    if (!box) return { x: 0, y: 0 };
    const b = box.getBoundingClientRect();
    if ('clientX' in e) {
        const x = Math.min(Math.max(e.clientX - b.left, 120), b.width - 120);
        return { x, y: e.clientY - b.top };
    }
    const r = e.getBoundingClientRect();
    const x = Math.min(Math.max(r.left + r.width / 2 - b.left, 120), b.width - 120);
    return { x, y: r.top - b.top };
}

const noopSubscribe = () => () => {};

/** False while rendering on the server and hydrating, true after: for values only the browser knows (today's date, the theme). */
export function useMounted() {
    return useSyncExternalStore(noopSubscribe, () => true, () => false);
}

/** A per-device preference kept in localStorage, never failing when storage is blocked. */
export function useStoredString(key: string): [string | null, (v: string) => void] {
    const subscribe = (cb: () => void) => {
        const on = (e: Event) => (e instanceof StorageEvent ? e.key === key : (e as CustomEvent).detail === key) && cb();
        window.addEventListener('storage', on);
        window.addEventListener('mk-pref', on);
        return () => {
            window.removeEventListener('storage', on);
            window.removeEventListener('mk-pref', on);
        };
    };
    const read = () => {
        try {
            return window.localStorage.getItem(key);
        } catch {
            return null;
        }
    };
    const value = useSyncExternalStore(subscribe, read, () => null);
    const set = (v: string) => {
        try {
            window.localStorage.setItem(key, v);
        } catch {
            /* storage blocked: the choice lasts for this view only */
        }
        window.dispatchEvent(new CustomEvent('mk-pref', { detail: key }));
    };
    return [value, set];
}

/** Whether a media query matches, false on the server. */
export function useMedia(query: string) {
    return useSyncExternalStore(
        (cb) => {
            const m = window.matchMedia(query);
            m.addEventListener('change', cb);
            return () => m.removeEventListener('change', cb);
        },
        () => window.matchMedia(query).matches,
        () => false
    );
}
