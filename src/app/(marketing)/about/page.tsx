import type { Metadata } from 'next';
import Link from 'next/link';
import { BookOpen, CalendarDays, FolderLock } from 'lucide-react';
import { BRAND } from '@/lib/brand';
import { Eyebrow, btn } from '@/components/marketing/base';
import { SignInButton } from '@/components/marketing/SignInButton';
import { AskAI } from '@/components/marketing/AskAI';
import { breadcrumbLd, graph, ldJson } from '@/lib/seo';

const jsonLd = ldJson(graph(breadcrumbLd([{ name: 'About', path: '/about' }]), { '@type': 'AboutPage', name: 'About Zakatfolio' }));

export const metadata: Metadata = {
    title: 'About',
    description: `Why ${BRAND.name} exists: a Zakat calculator and tracker that shows its working, follows your madhab, and keeps your numbers in your own spreadsheet.`,
    alternates: { canonical: '/about' },
};

const PILLARS = [
    {
        icon: BookOpen,
        title: 'Clarity',
        body: 'Plain answers to “does this count, and why?” for each line, across the four Sunni madhabs, with the working shown and sources cited.',
    },
    {
        icon: FolderLock,
        title: 'Custody',
        body: 'Your data lives in your own Google Sheet. We don’t store your finances, and we don’t link to banks.',
    },
    {
        icon: CalendarDays,
        title: 'Continuity',
        body: 'Your Zakat date on the Hijri calendar, a countdown to it, and a folio for every year, ready to update the next.',
    },
];

const PRINCIPLES = [
    { h: 'Show the working', p: 'Every figure can be traced back to what you entered and the rule that was applied. Nothing is a black box.' },
    { h: 'Name differences of opinion', p: 'Where scholars differ, we say so, follow the choice you make, and cite our sources. We never overclaim.' },
    { h: 'Be literally true about privacy', p: 'Each privacy claim on this site describes what the code does today. If that changes, the words change first.' },
    { h: 'Remind, don’t nag', p: 'Opt-in emails 30 days before, 7 days before and on your Zakat date: calm, with no streaks, no pressure, and never your figures in an email.' },
    { h: 'Free where it counts', p: 'Everything needed to work out your Zakat correctly is free, and always will be.' },
];

export default function AboutPage() {
    return (
        <div className="mx-auto max-w-[1200px] px-4 pb-24 pt-12 sm:px-6 sm:pt-16">
            <div className="max-w-[65ch]">
                <Eyebrow>About</Eyebrow>
                <h1 className="mt-3 font-display text-[2.75rem] leading-[1.05] text-foreground sm:text-[3.5rem]">
                    A clear record, <em className="text-primary">kept in your hands.</em>
                </h1>
                <p className="mt-5 text-[17px] leading-[1.7] text-muted-foreground">
                    Zakat is an act of worship, and getting it right matters. Yet working it out is often a scramble: a spreadsheet from years ago, a
                    calculator that won&rsquo;t say why, rules that change from one source to the next. {BRAND.name} exists to make it calm and exact.
                </p>
                <p className="mt-4 text-[17px] leading-[1.7] text-muted-foreground">
                    A <em>folio</em> is a page of a ledger, where an honest account is written down. {BRAND.name} is that page for your Zakat. It weighs
                    your wealth carefully, shows the working for your madhab, and keeps every year&rsquo;s record in a spreadsheet you own.
                </p>
            </div>

            <ul className="mt-12 grid gap-4 md:grid-cols-3">
                {PILLARS.map((p) => (
                    <li key={p.title} className="rounded-2xl border border-border bg-card p-6">
                        <span className="inline-flex size-10 items-center justify-center rounded-xl bg-primary-soft text-primary">
                            <p.icon className="size-5" strokeWidth={1.75} aria-hidden />
                        </span>
                        <h2 className="mt-4 font-display text-[1.75rem] leading-tight text-foreground">{p.title}</h2>
                        <p className="mt-2 text-[15px] leading-relaxed text-muted-foreground">{p.body}</p>
                    </li>
                ))}
            </ul>

            <section aria-labelledby="principles" className="mt-20 grid gap-8 lg:grid-cols-[minmax(0,4fr)_minmax(0,8fr)] lg:gap-14">
                <div>
                    <Eyebrow>How we work</Eyebrow>
                    <h2 id="principles" className="mt-3 font-display text-h1 leading-[1.1] text-foreground">
                        Five promises.
                    </h2>
                </div>
                <ol className="divide-y divide-border border-y border-border">
                    {PRINCIPLES.map((p, i) => (
                        <li key={p.h} className="grid grid-cols-[40px_1fr] gap-3 py-5">
                            <span className="font-display text-[1.75rem] leading-none text-brass" aria-hidden>
                                {i + 1}
                            </span>
                            <div>
                                <h3 className="text-[17px] font-semibold text-foreground">{p.h}</h3>
                                <p className="mt-1 text-[15px] leading-relaxed text-muted-foreground">{p.p}</p>
                            </div>
                        </li>
                    ))}
                </ol>
            </section>

            <section aria-labelledby="not" className="mt-20 max-w-[65ch]">
                <h2 id="not" className="font-display text-h2 text-foreground">
                    What {BRAND.name} isn&rsquo;t
                </h2>
                <p className="mt-3 text-[16px] leading-[1.7] text-muted-foreground">
                    We don&rsquo;t collect or distribute Zakat, and we don&rsquo;t take a cut of anything you give. We aren&rsquo;t a bank and never hold
                    your money. And we don&rsquo;t issue rulings: {BRAND.name} applies published scholarship and shows its working, so you and a scholar
                    you trust can check it.
                </p>
            </section>

            <div className="mt-14 flex flex-col gap-3 sm:flex-row">
                <SignInButton />
                <Link href="/contact" className={btn.secondary}>
                    Get in touch
                </Link>
            </div>

            <AskAI className="mt-14 max-w-[65ch]" />
            <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLd }} />
        </div>
    );
}
