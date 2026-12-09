import Link from 'next/link';
import {
    ArrowRight,
    BookOpen,
    CalendarDays,
    CalendarClock,
    FileSpreadsheet,
    FolderLock,
    History,
    Landmark,
    Plus,
    ScrollText,
    ServerOff,
    ShieldCheck,
    Unlink,
    Wallet,
    HandCoins,
} from 'lucide-react';
import { BRAND } from '@/lib/brand';
import { FolioPreview } from './FolioPreview';
import { WealthChart } from './WealthChart';
import { MadhabDemo } from './MadhabDemo';
import { CalculatorSheet } from './CalculatorSheet';
import { OnboardingPreview } from './OnboardingPreview';
import { HawlPanel } from './HawlPanel';
import { SignInButton } from './SignInButton';
import { Eyebrow, SampleTag, SectionHead, btn, usd } from './base';
import { HISTORY_TAB } from '@/lib/storage/schema';
import { FAQ } from './faq';

const Wrap = ({ children, className = '' }: { children: React.ReactNode; className?: string }) => (
    <div className={`mx-auto max-w-[1200px] px-4 sm:px-6 ${className}`}>{children}</div>
);

const TRUST = [
    { icon: FileSpreadsheet, label: 'Your sheet, your data' },
    { icon: Unlink, label: 'No bank linking' },
    { icon: BookOpen, label: 'All four madhabs' },
    { icon: CalendarDays, label: 'Hijri Zakat date' },
];

export function Hero() {
    return (
        <section aria-labelledby="hero-title" className="mk-hero-bg relative">
            <Wrap className="grid items-center gap-12 pb-12 pt-10 sm:pt-14 lg:grid-cols-[minmax(0,1fr)_minmax(0,560px)] lg:gap-14 lg:pb-16 lg:pt-20">
                <div className="max-w-[600px]">
                    <Eyebrow>{BRAND.descriptor}</Eyebrow>
                    <h1 id="hero-title" className="mt-4 font-display text-[3.25rem] leading-[1] tracking-[-0.01em] text-foreground sm:text-display lg:text-[5rem]">
                        Zakat, made <em className="text-primary">clear.</em>
                    </h1>
                    <p className="mt-5 font-display text-[1.6rem] leading-[1.25] text-foreground/90 sm:text-[1.9rem]">{BRAND.promise}</p>
                    <p className="mt-4 max-w-[52ch] text-[17px] leading-[1.65] text-muted-foreground">
                        Calculate, track and pay your Zakat with confidence. Know what you owe and why, with the working shown for your madhab.
                    </p>
                    <div className="mt-8 flex flex-col gap-3 sm:flex-row">
                        <SignInButton />
                        <Link href="/try" className={btn.secondary}>
                            Try it without signing up
                        </Link>
                    </div>
                    <ul className="mt-8 grid grid-cols-2 gap-x-5 gap-y-3 sm:flex sm:flex-wrap" aria-label="Why people trust Zakatfolio">
                        {TRUST.map(({ icon: Icon, label }) => (
                            <li key={label} className="flex items-center gap-2 text-sm text-muted-foreground">
                                <Icon className="size-4 shrink-0 text-primary" strokeWidth={1.75} aria-hidden />
                                {label}
                            </li>
                        ))}
                    </ul>
                </div>
                <div className="w-full">
                    <FolioPreview />
                    <p className="mt-3 text-center text-[12.5px] text-muted-foreground">Click around: it&rsquo;s the real dashboard, with sample figures.</p>
                </div>
            </Wrap>
        </section>
    );
}

export function DemoSection() {
    return (
        <section id="demo" aria-labelledby="demo-title" className="scroll-mt-20 py-20 sm:py-24">
            <Wrap>
                <SectionHead
                    id="demo-title"
                    eyebrow="See it work"
                    title={
                        <>
                            Every dollar, <em className="text-primary">accounted for.</em>
                        </>
                    }
                    lead="Your dashboard shows where each asset goes: what you keep, what is exempt and why, and the 2.5% that is Zakat. Switch views, hover a flow, or highlight the Zakat."
                />
                <div className="mt-10">
                    <WealthChart />
                </div>
            </Wrap>
        </section>
    );
}

export function SheetSection() {
    return (
        <section id="your-sheet" aria-labelledby="sheet-title" className="scroll-mt-20 border-y border-border bg-card/40 py-20 sm:py-24">
            <Wrap>
                <SectionHead
                    id="sheet-title"
                    eyebrow="Your data lives in your Google Sheet"
                    title={
                        <>
                            Work it out here. <em className="text-primary">Keep it there.</em>
                        </>
                    }
                    lead="Change a figure and the Zakat updates as you type, worked out by the same engine the app uses. Save, and it's written to a spreadsheet in your own Drive that you can open, print or copy any time. Try adding some stocks."
                />
                <div className="mt-10">
                    <CalculatorSheet />
                </div>
            </Wrap>
        </section>
    );
}

const STEPS = [
    {
        icon: FileSpreadsheet,
        title: 'Connect your sheet',
        body: 'Sign in with Google. Zakatfolio creates one spreadsheet in your Drive, and that is the only file it can open.',
    },
    {
        icon: Wallet,
        title: 'Add what you own',
        body: 'Cash, gold and silver, stocks and funds, retirement and crypto. We explain each line: does it count, and why.',
    },
    {
        icon: HandCoins,
        title: 'Pay, and keep the record',
        body: 'Mark payments as you make them. Finish the year and it is saved to your History, ready to update next year.',
    },
];

export function HowItWorks() {
    return (
        <section id="how" aria-labelledby="how-title" className="scroll-mt-20 py-20 sm:py-24">
            <Wrap>
                <SectionHead id="how-title" eyebrow="How it works" title="Three steps, once a year." />
                <ol className="mt-10 grid gap-4 md:grid-cols-3">
                    {STEPS.map((s, i) => (
                        <li key={s.title} className="relative rounded-2xl border border-border bg-card p-6">
                            <div className="flex items-center justify-between">
                                <span className="inline-flex size-10 items-center justify-center rounded-xl bg-primary-soft text-primary">
                                    <s.icon className="size-5" strokeWidth={1.75} aria-hidden />
                                </span>
                                <span className="font-display text-[2rem] leading-none text-brass" aria-hidden>
                                    {i + 1}
                                </span>
                            </div>
                            <h3 className="mt-5 text-h3 font-semibold text-foreground">{s.title}</h3>
                            <p className="mt-2 text-[15px] leading-relaxed text-muted-foreground">{s.body}</p>
                        </li>
                    ))}
                </ol>
                <div className="mt-14">
                    <div className="mb-6 max-w-[65ch]">
                        <h3 className="font-display text-h2 text-foreground">Set up in five questions</h3>
                        <p className="mt-2 text-[15px] text-muted-foreground">
                            One decision per screen. Click through the real questions; nothing here is saved.
                        </p>
                    </div>
                    <OnboardingPreview />
                </div>
                <p className="mt-8">
                    <Link href="/how-it-works" className="inline-flex items-center gap-1.5 text-[15px] font-semibold text-primary hover:underline underline-offset-4">
                        More on how it works <ArrowRight className="size-4" strokeWidth={1.75} aria-hidden />
                    </Link>
                </p>
            </Wrap>
        </section>
    );
}

const PRIVACY = [
    {
        icon: FolderLock,
        title: 'One file, in your Drive',
        body: 'We ask Google for the drive.file permission, which only covers files the app creates or you open with it. We can’t see the rest of your Drive.',
    },
    {
        icon: Landmark,
        title: 'No bank linking',
        body: 'You enter your own figures. We never connect to, or see, your bank, brokerage or retirement accounts.',
    },
    {
        icon: ServerOff,
        title: 'Nothing kept on our servers',
        body: 'When you save, your figures pass through our server on their way to your sheet and aren’t kept there. We have no database of your finances, and nothing to sell or share.',
    },
    {
        icon: ShieldCheck,
        title: 'Yours to leave with',
        body: 'It’s an ordinary spreadsheet. Download it, share it with your scholar or accountant, or delete it. No lock-in.',
    },
];

export function PrivacySection() {
    return (
        <section id="privacy" aria-labelledby="privacy-title" className="scroll-mt-20 bg-primary-soft/60 py-20 sm:py-24">
            <Wrap>
                <div className="grid gap-10 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] lg:gap-14">
                    <div>
                        <SectionHead
                            id="privacy-title"
                            eyebrow="Privacy and custody"
                            title={
                                <>
                                    Your numbers stay in <em className="text-primary">your own spreadsheet.</em>
                                </>
                            }
                            lead="We write to your Google Sheet, and that is where your figures live. We never connect to your bank, and we don't keep a copy of your numbers."
                        />
                        <Link href="/privacy" className="mt-6 inline-flex items-center gap-1.5 text-[15px] font-semibold text-primary hover:underline underline-offset-4">
                            Read the privacy summary <ArrowRight className="size-4" strokeWidth={1.75} aria-hidden />
                        </Link>
                    </div>
                    <ul className="grid gap-4 sm:grid-cols-2">
                        {PRIVACY.map((p) => (
                            <li key={p.title} className="rounded-2xl border border-border bg-card p-5">
                                <p.icon className="size-5 text-primary" strokeWidth={1.75} aria-hidden />
                                <h3 className="mt-3 text-[17px] font-semibold text-foreground">{p.title}</h3>
                                <p className="mt-1.5 text-[14.5px] leading-relaxed text-muted-foreground">{p.body}</p>
                            </li>
                        ))}
                    </ul>
                </div>
            </Wrap>
        </section>
    );
}

export function MadhabSection() {
    return (
        <section id="madhabs" aria-labelledby="madhab-title" className="scroll-mt-20 py-20 sm:py-24">
            <Wrap>
                <SectionHead
                    id="madhab-title"
                    eyebrow="Madhabs and sources"
                    title={
                        <>
                            Where scholars differ, <em className="text-primary">we say so.</em>
                        </>
                    }
                    lead="The four schools agree on most of Zakat. Where they differ, on worn jewellery and on which debts to deduct, we follow your choice and show the difference. Pick one below."
                />
                <div className="mt-10">
                    <MadhabDemo />
                </div>
                <div className="mt-10 grid gap-4 md:grid-cols-3">
                    {[
                        {
                            icon: ScrollText,
                            title: 'Rules with sources',
                            body: 'The rules follow a published guide to Zakat. If you follow AMJA or Sheikh Joe Bradford, we can apply their published position on retirement accounts and show where it comes from.',
                        },
                        {
                            icon: BookOpen,
                            title: 'Investments, properly',
                            body: 'For long-term shares and funds, Zakat depends on what the company holds. We ask for each holding’s Zakatable figure and show where it comes from; figures read from company filings are being added.',
                        },
                        {
                            icon: ShieldCheck,
                            title: 'Guidance, not a fatwa',
                            body: 'Zakatfolio shows its working so you can check it. For anything unusual, ask a scholar you trust; your sheet makes it easy to share.',
                        },
                    ].map((c) => (
                        <div key={c.title} className="rounded-2xl border border-border p-5">
                            <c.icon className="size-5 text-primary" strokeWidth={1.75} aria-hidden />
                            <h3 className="mt-3 text-[17px] font-semibold text-foreground">{c.title}</h3>
                            <p className="mt-1.5 text-[14.5px] leading-relaxed text-muted-foreground">{c.body}</p>
                        </div>
                    ))}
                </div>
            </Wrap>
        </section>
    );
}

export function HawlSection() {
    return (
        <section id="hawl" aria-labelledby="hawl-title" className="scroll-mt-20 border-y border-border bg-card/40 py-20 sm:py-24">
            <Wrap>
                <div className="grid items-center gap-10 lg:grid-cols-2 lg:gap-14">
                    <div>
                        <SectionHead
                            id="hawl-title"
                            eyebrow="Reminders and the Hawl date"
                            title={
                                <>
                                    Never miss <em className="text-primary">your Zakat date.</em>
                                </>
                            }
                            lead="Zakat falls due once a lunar year has passed on your wealth: your Hawl. Set it on the Hijri calendar and your dashboard counts down to it, with the Gregorian date beside it."
                        />
                        <ul className="mt-6 grid gap-3 text-[15px] text-foreground">
                            {[
                                { icon: CalendarDays, t: 'Pick your date on the Hijri calendar, or use 1 Ramadan each year.' },
                                { icon: CalendarClock, t: 'A countdown on your dashboard, so the date never sneaks up on you.' },
                                {
                                    icon: Plus,
                                    t: 'Email reminders are on the way. Opt in during setup and you’ll get them once they start. They never contain your figures.',
                                },
                            ].map(({ icon: Icon, t }) => (
                                <li key={t} className="flex gap-3">
                                    <Icon className="mt-0.5 size-[18px] shrink-0 text-primary" strokeWidth={1.75} aria-hidden />
                                    <span className="text-muted-foreground">{t}</span>
                                </li>
                            ))}
                        </ul>
                    </div>
                    <HawlPanel />
                </div>
            </Wrap>
        </section>
    );
}

export function BackupSection() {
    return (
        <section id="backup" aria-labelledby="backup-title" className="scroll-mt-20 py-20 sm:py-24">
            <Wrap>
                <div className="grid gap-10 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] lg:gap-14">
                    <SectionHead
                        id="backup-title"
                        eyebrow="A folio for every year"
                        title={
                            <>
                                Every year, <em className="text-primary">accounted for.</em>
                            </>
                        }
                        lead="When you finish a year, its totals and payments are saved to the History tab. Next year starts from last year's folio, ready to update."
                    />
                    <ul className="grid gap-4 sm:grid-cols-2">
                        <li className="rounded-2xl border border-border bg-card p-5">
                            <History className="size-5 text-primary" strokeWidth={1.75} aria-hidden />
                            <h3 className="mt-3 text-[17px] font-semibold text-foreground">Your history, in one place</h3>
                            <p className="mt-1.5 text-[14.5px] leading-relaxed text-muted-foreground">
                                Each finished year keeps its total assets, debts, nisab used, Zakat and who you paid.
                            </p>
                        </li>
                        <li className="rounded-2xl border border-border bg-card p-5">
                            <FolderLock className="size-5 text-primary" strokeWidth={1.75} aria-hidden />
                            <h3 className="mt-3 text-[17px] font-semibold text-foreground">An automatic backup copy</h3>
                            <p className="mt-1.5 text-[14.5px] leading-relaxed text-muted-foreground">
                                In any week you use the app, it saves a copy of your sheet in your Drive, replacing the previous copy, so a mistake is never final.
                            </p>
                        </li>
                    </ul>
                </div>
                <HistoryStrip />
            </Wrap>
        </section>
    );
}

const HISTORY_KEYS = ['year', 'dateFinalized', 'totalAssets', 'netZakatable', 'nisabThresholdUsed', 'zakatPaid'] as const;
const HISTORY_SAMPLE: Record<(typeof HISTORY_KEYS)[number], string>[] = [
    { year: '2024', dateFinalized: '2024-03-11', totalAssets: usd(402300, true), netZakatable: usd(348400, true), nisabThresholdUsed: usd(6510, true), zakatPaid: usd(8710, true) },
    { year: '2025', dateFinalized: '2025-03-01', totalAssets: usd(455800, true), netZakatable: usd(398400, true), nisabThresholdUsed: usd(7740, true), zakatPaid: usd(9960, true) },
    { year: '2026', dateFinalized: '2026-02-18', totalAssets: usd(481900, true), netZakatable: usd(419200, true), nisabThresholdUsed: usd(9420, true), zakatPaid: usd(10480, true) },
];

/** The History tab of the sheet, with headers from the real schema. */
function HistoryStrip() {
    const cols = HISTORY_KEYS.map((k) => HISTORY_TAB.columns.find((c) => c.key === k)!);
    return (
        <div className="mt-10 overflow-hidden rounded-2xl border border-border bg-card">
            <div className="flex items-center justify-between gap-3 border-b border-border px-4 py-3">
                <p className="text-sm font-semibold text-foreground">
                    Zakatfolio <span className="font-normal text-muted-foreground">· History tab</span>
                </p>
                <SampleTag />
            </div>
            <div className="overflow-x-auto" role="region" aria-label="Sample History tab" tabIndex={0}>
                <table className="w-full min-w-[640px] text-[13px]">
                    <thead>
                        <tr className="bg-muted/60">
                            {cols.map((c) => (
                                <th key={c.key} scope="col" className="whitespace-nowrap border-b border-r border-border px-3 py-2 text-left font-semibold text-foreground last:border-r-0">
                                    {c.header}
                                </th>
                            ))}
                        </tr>
                    </thead>
                    <tbody>
                        {HISTORY_SAMPLE.map((r) => (
                            <tr key={r.year}>
                                {HISTORY_KEYS.map((k, i) => (
                                    <td key={k} className={`whitespace-nowrap border-b border-r border-border px-3 py-2 text-foreground last:border-r-0 ${i > 1 ? 'text-right' : ''}`}>
                                        {r[k]}
                                    </td>
                                ))}
                            </tr>
                        ))}
                    </tbody>
                </table>
            </div>
        </div>
    );
}

export function FinalCTA() {
    return (
        <section aria-labelledby="cta-title" className="pb-24">
            <Wrap>
                <div className="[--mk-ring:var(--primary-foreground)] dark:[--mk-ring:var(--ring)] relative overflow-hidden rounded-3xl bg-primary px-6 py-14 text-center text-primary-foreground sm:px-12 sm:py-16 dark:border dark:border-border dark:bg-primary-soft dark:text-foreground">
                    <h2 id="cta-title" className="font-display text-[2.5rem] leading-[1.05] sm:text-h1">
                        Ready before Ramadan.
                    </h2>
                    <p className="mx-auto mt-4 max-w-[52ch] text-[17px] leading-relaxed opacity-90">
                        Set up in five questions. Your numbers stay in your own spreadsheet.
                    </p>
                    <div className="mt-8 flex flex-col items-center justify-center gap-3 sm:flex-row">
                        <SignInButton className="bg-card text-foreground hover:bg-card/90 dark:bg-primary dark:text-primary-foreground dark:hover:bg-primary-hover" />
                        <Link
                            href="/try"
                            className="inline-flex h-11 items-center justify-center rounded-[10px] border border-primary-foreground/40 px-5 text-[15px] font-semibold text-primary-foreground transition-colors duration-[120ms] hover:bg-primary-foreground/10 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary-foreground dark:border-border dark:bg-card dark:text-foreground dark:hover:bg-muted dark:focus-visible:outline-ring"
                        >
                            Try it without signing up
                        </Link>
                    </div>
                </div>
            </Wrap>
        </section>
    );
}

export function Landing() {
    return (
        <>
            <Hero />
            <DemoSection />
            <SheetSection />
            <HowItWorks />
            <PrivacySection />
            <MadhabSection />
            <HawlSection />
            <BackupSection />
            <FAQ />
            <FinalCTA />
        </>
    );
}
