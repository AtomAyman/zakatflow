'use client';

import { useMemo } from 'react';
import Link from 'next/link';
import { CalendarDays } from 'lucide-react';
import { formatHijriDate, getNextHijriAnniversary, gregorianToHijri } from '@/lib/hijri-calendar';
import { cn } from '@/lib/utils';

/** The Hawl date ring with a countdown (brand §9, top row). */
export default function HawlRing({ anniversaryHijri }: { anniversaryHijri?: string }) {
    const today = useMemo(() => new Date(), []);
    const next = useMemo(() => {
        if (!anniversaryHijri) return null;
        const [m, d] = anniversaryHijri.split('-').map(Number);
        return m && d ? getNextHijriAnniversary(m, d) : null;
    }, [anniversaryHijri]);

    if (!next) {
        return (
            <div className="rounded-2xl border border-dashed border-border bg-card p-4 sm:p-6 flex flex-col">
                <p className="text-label uppercase font-semibold text-muted-foreground">Your Zakat date</p>
                <CalendarDays className="mt-4 text-muted-foreground" size={24} strokeWidth={1.75} />
                <p className="mt-2 text-sm text-muted-foreground">
                    Set the date your wealth first reached nisab, and we&rsquo;ll count down to it each Hijri year.
                </p>
                <p className="mt-1 text-xs text-muted-foreground">Today is {formatHijriDate(gregorianToHijri(today))}.</p>
                <Link href="/dashboard/settings" className="mt-auto pt-4 text-sm font-semibold text-primary hover:text-primary-hover">
                    Set my Zakat date
                </Link>
            </div>
        );
    }

    const days = next.daysRemaining;
    const progress = Math.max(0, Math.min(1, (354 - days) / 354));
    const soon = days <= 30;
    const S = 112;
    const W = 8;
    const r = (S - W) / 2;
    const C = 2 * Math.PI * r;

    return (
        <div className="rounded-2xl border border-border bg-card p-4 sm:p-6">
            <p className="text-label uppercase font-semibold text-muted-foreground">Your Zakat date</p>
            <div className="mt-4 flex items-center gap-5">
                <div className="relative shrink-0" style={{ width: S, height: S }}>
                    <svg width={S} height={S} className="-rotate-90" aria-hidden>
                        <circle cx={S / 2} cy={S / 2} r={r} fill="none" strokeWidth={W} className="stroke-muted" />
                        <circle
                            cx={S / 2}
                            cy={S / 2}
                            r={r}
                            fill="none"
                            strokeWidth={W}
                            strokeLinecap="round"
                            strokeDasharray={C}
                            strokeDashoffset={C * (1 - progress)}
                            className={soon ? 'stroke-brass' : 'stroke-primary'}
                        />
                    </svg>
                    <div className="absolute inset-0 flex flex-col items-center justify-center">
                        <span className="font-display text-[2.25rem] leading-none text-foreground tabular-nums">{days}</span>
                        <span className="text-[11px] font-semibold text-muted-foreground">{days === 1 ? 'day' : 'days'}</span>
                    </div>
                </div>
                <div className="min-w-0">
                    <p className="font-semibold text-foreground">{formatHijriDate(next.hijriDate)}</p>
                    <p className="text-sm text-muted-foreground">
                        {next.gregorianDate.toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric', year: 'numeric' })}
                    </p>
                    <span
                        className={cn(
                            'mt-3 inline-flex items-center gap-1.5 whitespace-nowrap rounded-full border px-2.5 py-0.5 text-xs font-semibold',
                            soon ? 'border-warning/40 text-warning bg-brass-soft' : 'border-primary/30 text-primary bg-primary-soft'
                        )}
                    >
                        <CalendarDays size={12} strokeWidth={2} />
                        {days === 0 ? 'Today' : soon ? `Due in ${days} days` : `${Math.round(progress * 100)}% of the year`}
                    </span>
                </div>
            </div>
        </div>
    );
}
