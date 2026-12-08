'use client';

import { useMemo, useState } from 'react';
import { HIJRI_MONTHS, getNextHijriAnniversary } from '@/lib/hijri-calendar';
import { HawlRing } from './FolioPreview';
import { SampleTag, Segmented, useMounted } from './ui';

const OPTIONS = [
    { value: '9-1', label: '1 Ramadan', m: 9, d: 1 },
    { value: '1-1', label: '1 Muharram', m: 1, d: 1 },
    { value: '12-10', label: '10 Dhul Hijjah', m: 12, d: 10 },
] as const;
type Opt = (typeof OPTIONS)[number]['value'];

/** Pick a sample Zakat date and see the countdown the dashboard shows. */
export function HawlPanel() {
    const [opt, setOpt] = useState<Opt>('9-1');
    const mounted = useMounted();
    const info = useMemo(() => {
        if (!mounted) return null;
        const o = OPTIONS.find((x) => x.value === opt)!;
        const n = getNextHijriAnniversary(o.m, o.d);
        return {
            days: n.daysRemaining,
            hijri: `${n.hijriDate.day} ${HIJRI_MONTHS[n.hijriDate.month - 1]} ${n.hijriDate.year}`,
            greg: n.gregorianDate.toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' }),
        };
    }, [mounted, opt]);

    return (
        <div className="rounded-2xl border border-border bg-card p-5 sm:p-6">
            <div className="flex items-center justify-between gap-3">
                <p className="text-sm font-semibold text-foreground">Your Zakat date</p>
                <SampleTag />
            </div>
            <div className="mt-4">
                <Segmented size="sm" label="Sample Zakat date" value={opt} onChange={setOpt} options={OPTIONS.map((o) => ({ value: o.value, label: o.label }))} className="max-w-full overflow-x-auto" />
            </div>
            <div className="mt-6 flex items-center gap-5" aria-live="polite">
                <HawlRing key={opt} days={info?.days ?? null} size={112} />
                <div>
                    <p className="font-display text-[1.75rem] leading-tight text-foreground">{info?.hijri ?? ' '}</p>
                    <p className="mt-1 text-[14px] text-muted-foreground">{info ? `≈ ${info.greg}` : ' '}</p>
                    <p className="mt-3 inline-flex rounded-full bg-brass-soft px-2.5 py-1 text-[12.5px] font-semibold text-brass-ink">
                        {info ? `In ${info.days} days` : ' '}
                    </p>
                </div>
            </div>
            <p className="mt-6 border-t border-border pt-4 text-[13px] text-muted-foreground">
                &ldquo;Your Zakat date is in 14 days. Your numbers are ready to review.&rdquo; That is the kind of reminder we send: calm, and never with
                figures in it.
            </p>
        </div>
    );
}
