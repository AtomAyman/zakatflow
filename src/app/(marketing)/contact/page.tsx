import type { Metadata } from 'next';
import Link from 'next/link';
import { ArrowRight, BookOpen, LifeBuoy, Newspaper, ShieldCheck, UserLock } from 'lucide-react';
import { BRAND } from '@/lib/brand';
import { Eyebrow } from '@/components/marketing/base';
import { SITE, mailto } from '@/components/marketing/site';

export const metadata: Metadata = {
    title: 'Contact',
    description: `How to reach the ${BRAND.name} team: help with the app, privacy requests, scholarly feedback, press and security reports.`,
    alternates: { canonical: '/contact' },
};

const WAYS = [
    {
        icon: LifeBuoy,
        title: 'Help with the app',
        body: 'Most questions are answered in the help centre. If yours isn’t, email us and say which page you were on.',
        subject: 'Help with Zakatfolio',
        extra: { href: '/help', label: 'Browse help' },
    },
    {
        icon: BookOpen,
        title: 'A ruling or calculation',
        body: 'Think we have a rule wrong, or a scholar you follow isn’t covered? Tell us, with a source if you can.',
        subject: 'Feedback on a ruling',
    },
    {
        icon: UserLock,
        title: 'Privacy requests',
        body: 'Ask what we hold about you, or have it corrected or deleted. We reply within 30 days.',
        subject: 'Privacy request',
        extra: { href: '/privacy', label: 'Privacy policy' },
    },
    {
        icon: Newspaper,
        title: 'Press',
        body: 'Writing about Zakat or personal finance? Logos, facts and a short description are in the newsroom.',
        subject: 'Press enquiry',
        extra: { href: '/newsroom', label: 'Newsroom' },
    },
    {
        icon: ShieldCheck,
        title: 'Report a security issue',
        body: 'Found a vulnerability? Please email us privately before sharing it, and we will work with you on a fix.',
        subject: 'Security report',
    },
];

export default function ContactPage() {
    return (
        <div className="mx-auto max-w-[1200px] px-4 pb-24 pt-12 sm:px-6 sm:pt-16">
            <div className="max-w-[65ch]">
                <Eyebrow>Contact</Eyebrow>
                <h1 className="mt-3 font-display text-[2.75rem] leading-[1.05] text-foreground sm:text-[3.5rem]">
                    Talk to a <em className="text-primary">person.</em>
                </h1>
                <p className="mt-5 text-[17px] leading-[1.65] text-muted-foreground">
                    Email <a href={mailto('Hello')} className="font-semibold text-primary underline-offset-4 hover:underline">{SITE.email}</a>.
                    We usually reply within two working days.
                </p>
                <p className="mt-3 rounded-xl bg-primary-soft px-4 py-3 text-[14.5px] text-foreground">
                    Please don&rsquo;t email account statements, balances or passwords. We never need them to help you, and we will never ask for them.
                </p>
            </div>

            <ul className="mt-10 grid gap-4 md:grid-cols-2 lg:grid-cols-3">
                {WAYS.map((w) => (
                    <li key={w.title} className="flex flex-col rounded-2xl border border-border bg-card p-6">
                        <w.icon className="size-5 text-primary" strokeWidth={1.75} aria-hidden />
                        <h2 className="mt-3 text-[17px] font-semibold text-foreground">{w.title}</h2>
                        <p className="mt-1.5 flex-1 text-[14.5px] leading-relaxed text-muted-foreground">{w.body}</p>
                        <div className="mt-4 flex flex-wrap gap-x-5 gap-y-2 text-[14.5px] font-semibold">
                            <a href={mailto(w.subject)} className="inline-flex items-center gap-1.5 text-primary hover:underline underline-offset-4">
                                Email us <ArrowRight className="size-4" strokeWidth={1.75} aria-hidden />
                            </a>
                            {w.extra && (
                                <Link href={w.extra.href} className="text-foreground hover:text-primary">
                                    {w.extra.label}
                                </Link>
                            )}
                        </div>
                    </li>
                ))}
            </ul>
        </div>
    );
}
