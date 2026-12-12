'use client';

import { useRef, useState } from 'react';
import { FileSpreadsheet } from 'lucide-react';
import { SAMPLE_PRICES } from './sample-data';
import { btn, usd } from './ui';
import { cn } from '@/lib/utils';

interface Step {
    title: string;
    lead: string;
    multi?: boolean;
    choices: { id: string; title: string; note: string }[];
}

const NISAB_GOLD = 87.48 * SAMPLE_PRICES.goldPerGram;
const NISAB_SILVER = 612.36 * SAMPLE_PRICES.silverPerGram;

const STEPS: Step[] = [
    {
        title: 'Where should we keep your numbers?',
        lead: 'Zakatfolio creates one spreadsheet in your Drive and only works with that file. We never see your bank accounts.',
        choices: [
            { id: 'sheets', title: 'Google Sheets', note: 'One file in your Drive, yours to keep' },
            { id: 'guest', title: 'Try it without signing up', note: 'Numbers stay in this browser until you connect' },
        ],
    },
    {
        title: 'Which madhab do you follow?',
        lead: 'The four schools agree on most of Zakat. Where they differ, we follow your choice and show the difference.',
        choices: [
            { id: 'hanafi', title: 'Hanafi', note: 'Includes gold and silver you wear' },
            { id: 'shafi', title: "Shafi'i", note: 'Exempts jewellery you wear regularly' },
            { id: 'maliki', title: 'Maliki', note: 'Exempts jewellery you wear regularly' },
            { id: 'hanbali', title: 'Hanbali', note: 'Exempts jewellery you wear regularly' },
        ],
    },
    {
        title: 'When is your Zakat date?',
        lead: 'Your Hawl: the day each lunar year when your Zakat falls due.',
        choices: [
            { id: 'know', title: 'I know my date', note: 'Pick it on the Hijri calendar, with the Gregorian date beside it' },
            { id: 'ramadan', title: 'Use 1 Ramadan each year', note: 'A date many people choose to remember' },
            { id: 'unsure', title: "I'm not sure", note: 'A short guide: the day your wealth first reached nisab' },
        ],
    },
    {
        title: 'Which nisab should we use?',
        lead: 'Nisab is the minimum wealth before Zakat is due. Silver gives a lower threshold, so more people pay.',
        choices: [
            { id: 'gold', title: 'Gold (87.48 g)', note: `${usd(NISAB_GOLD)} at sample prices` },
            { id: 'silver', title: 'Silver (612.36 g)', note: `${usd(NISAB_SILVER)} at sample prices` },
        ],
    },
    {
        title: 'What do you own?',
        lead: 'Tick what applies. You enter amounts on your dashboard.',
        multi: true,
        choices: [
            { id: 'cash', title: 'Cash', note: 'Bank accounts and cash at home' },
            { id: 'gold', title: 'Gold & silver', note: 'Bars, coins and jewellery' },
            { id: 'stocks', title: 'Stocks & funds', note: 'Shares, ETFs and mutual funds' },
            { id: 'retirement', title: 'Retirement', note: '401(k), IRA, RRSP and others' },
            { id: 'crypto', title: 'Crypto', note: 'Held as currency or to resell' },
            { id: 'owed', title: 'Money owed to you', note: 'Loans you expect to get back' },
        ],
    },
];

export function OnboardingPreview() {
    const [step, setStep] = useState(1);
    const [answers, setAnswers] = useState<Record<number, string[]>>({ 0: ['sheets'], 1: ['hanafi'] });
    const [finished, setFinished] = useState(false);
    const headRef = useRef<HTMLHeadingElement>(null);
    const s = STEPS[step];
    const chosen = answers[step] ?? [];

    const go = (n: number) => {
        setStep(n);
        requestAnimationFrame(() => headRef.current?.focus());
    };
    const pick = (id: string) =>
        setAnswers((a) => {
            const cur = a[step] ?? [];
            return { ...a, [step]: s.multi ? (cur.includes(id) ? cur.filter((x) => x !== id) : [...cur, id]) : [id] };
        });

    return (
        <div className="rounded-2xl border border-border bg-card p-4 sm:p-8">
            <div className="mx-auto max-w-[560px]">
                <div className="flex gap-1.5" aria-hidden>
                    {STEPS.map((_, i) => (
                        <span key={i} className={cn('h-1 flex-1 rounded-full transition-colors duration-200', i <= step || finished ? 'bg-primary' : 'bg-muted')} />
                    ))}
                </div>
                {finished ? (
                    <div className="mk-fade py-6">
                        <p className="text-label font-semibold uppercase text-muted-foreground">All set</p>
                        <h3 ref={headRef} tabIndex={-1} className="mt-2 font-display text-h2 text-foreground outline-none">
                            Your folio is ready.
                        </h3>
                        <p className="mt-3 text-[15px] text-muted-foreground">
                            You land on your dashboard with a place for each thing you own, and a card offering reminders: &ldquo;Email me 30 days before, 7 days
                            before and on my Zakat date&rdquo;.
                        </p>
                        <button type="button" className={cn(btn.secondary, 'mt-6')} onClick={() => (setFinished(false), go(0))}>
                            Go through it again
                        </button>
                    </div>
                ) : (
                    <div key={step} className="mk-fade">
                        <p className="mt-5 text-label font-semibold uppercase text-muted-foreground">
                            Step {step + 1} of {STEPS.length}
                        </p>
                        <h3 ref={headRef} tabIndex={-1} className="mt-2 font-display text-[1.75rem] leading-tight sm:text-h2 text-foreground outline-none">
                            {s.title}
                        </h3>
                        <p className="mt-2 text-[15px] text-muted-foreground">{s.lead}</p>
                        <div
                            role={s.multi ? 'group' : 'radiogroup'}
                            aria-label={s.title}
                            className={cn('mt-5 grid gap-2.5', s.choices.length > 3 && 'sm:grid-cols-2')}
                        >
                            {s.choices.map((c) => {
                                const on = chosen.includes(c.id);
                                return (
                                    <button
                                        key={c.id}
                                        type="button"
                                        role={s.multi ? 'checkbox' : 'radio'}
                                        aria-checked={on}
                                        onClick={() => pick(c.id)}
                                        className={cn(
                                            'min-h-11 rounded-xl border px-4 py-3 text-left transition-colors duration-[120ms] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring',
                                            on ? 'border-primary bg-primary-soft' : 'border-border bg-card hover:bg-muted/60'
                                        )}
                                    >
                                        <span className="block text-[15px] font-semibold text-foreground">{c.title}</span>
                                        <span className="mt-0.5 block text-[13px] text-muted-foreground">{c.note}</span>
                                    </button>
                                );
                            })}
                        </div>
                        <p className="mt-4 flex items-start gap-2 rounded-xl border border-border px-3.5 py-3 text-[13px] text-muted-foreground">
                            <FileSpreadsheet className="mt-0.5 size-4 shrink-0" strokeWidth={1.75} aria-hidden />
                            Every answer can be changed later in Settings, and is saved to your own Google Sheet.
                        </p>
                        <div className="mt-6 flex items-center justify-between gap-2">
                            <button type="button" className={cn(btn.secondary, 'h-10')} disabled={step === 0} onClick={() => go(step - 1)}>
                                Back
                            </button>
                            <div className="flex gap-2">
                                {step === 1 && (
                                    <button type="button" className={cn(btn.ghost, 'hidden sm:inline-flex')} onClick={() => go(step + 1)}>
                                        I&rsquo;ll decide later
                                    </button>
                                )}
                                <button
                                    type="button"
                                    className={cn(btn.primary, 'h-10 min-w-[120px]')}
                                    onClick={() => (step === STEPS.length - 1 ? (setFinished(true), requestAnimationFrame(() => headRef.current?.focus())) : go(step + 1))}
                                >
                                    {step === STEPS.length - 1 ? 'Finish' : 'Continue'}
                                </button>
                            </div>
                        </div>
                    </div>
                )}
            </div>
        </div>
    );
}
