/**
 * Server-safe building blocks for the marketing pages: money formatting,
 * button classes, the "Sample figures" tag and section headings. Token
 * classes only (docs/brand §4). Interactive helpers live in ./ui.
 */
import type { ReactNode } from 'react';
import { FlaskConical } from 'lucide-react';
import { cn } from '@/lib/utils';
import './marketing.css';

// ─── Formatting ───────────────────────────────────────────
// A fixed locale, so server and browser render the same text.

const usd0 = new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD', maximumFractionDigits: 0 });
const usd2 = new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD', minimumFractionDigits: 2, maximumFractionDigits: 2 });

export const usd = (n: number, cents = false) => (cents ? usd2 : usd0).format(Math.round((n || 0) * 100) / 100);
export const compact = (n: number) =>
    n >= 1000 ? `$${(n / 1000).toLocaleString('en-US', { maximumFractionDigits: 1 })}K` : usd(n);
export const pct = (n: number, digits = 1) => `${(n * 100).toLocaleString('en-US', { maximumFractionDigits: digits })}%`;

// ─── Buttons ──────────────────────────────────────────────

const btnBase =
    'inline-flex items-center justify-center gap-2 rounded-[10px] font-semibold whitespace-nowrap transition-colors duration-[120ms] ease-soft focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring disabled:opacity-45 disabled:pointer-events-none';

export const btn = {
    primary: cn(btnBase, 'h-11 px-5 text-[15px] bg-primary text-primary-foreground hover:bg-primary-hover'),
    secondary: cn(btnBase, 'h-11 px-5 text-[15px] border border-border bg-card text-foreground hover:bg-muted'),
    ghost: cn(btnBase, 'h-10 px-3 text-sm text-foreground hover:bg-muted'),
    smallPrimary: cn(btnBase, 'h-8 px-3 text-[13px] bg-primary text-primary-foreground hover:bg-primary-hover'),
    smallSecondary: cn(btnBase, 'h-8 px-3 text-[13px] border border-border bg-card text-foreground hover:bg-muted'),
};

// ─── Bits of type ─────────────────────────────────────────

export function Eyebrow({ children, className }: { children: ReactNode; className?: string }) {
    return <p className={cn('text-label font-semibold uppercase text-brass-ink', className)}>{children}</p>;
}

export function SampleTag({ className }: { className?: string }) {
    return (
        <span
            className={cn(
                'inline-flex items-center gap-1 rounded-full border border-border bg-muted px-2 py-0.5 text-[11.5px] font-medium text-muted-foreground',
                className
            )}
        >
            <FlaskConical className="size-3" strokeWidth={1.75} aria-hidden />
            Sample figures
        </span>
    );
}

export function SectionHead({
    eyebrow,
    title,
    lead,
    id,
    center,
}: {
    eyebrow: string;
    title: ReactNode;
    lead?: ReactNode;
    id?: string;
    center?: boolean;
}) {
    return (
        <div className={cn('max-w-[65ch]', center && 'mx-auto text-center')}>
            <Eyebrow>{eyebrow}</Eyebrow>
            <h2 id={id} className="mt-3 font-display text-[2.25rem] leading-[1.1] sm:text-h1 text-foreground text-balance">
                {title}
            </h2>
            {lead && <p className="mt-4 text-[17px] leading-[1.65] text-muted-foreground text-pretty">{lead}</p>}
        </div>
    );
}

