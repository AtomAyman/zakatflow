import type { Metadata } from 'next';
import Link from 'next/link';
import { Mail } from 'lucide-react';
import { BRAND } from '@/lib/brand';
import { Eyebrow } from '@/components/marketing/base';
import { HelpCenter } from '@/components/marketing/HelpCenter';
import { HELP_TOPICS } from '@/components/marketing/help-articles';
import { SITE, mailto } from '@/components/marketing/site';
import { abs, breadcrumbLd, graph, ldJson } from '@/lib/seo';

export const metadata: Metadata = {
    title: 'Help',
    description: `Answers about ${BRAND.name}: setting up, your Google Sheet, nisab and madhabs, retirement and investments, payments and your Zakat date.`,
    alternates: { canonical: '/help' },
};

const jsonLd = ldJson(
    graph(breadcrumbLd([{ name: 'Help', path: '/help' }]), {
        '@type': 'FAQPage',
        url: abs('/help'),
        mainEntity: HELP_TOPICS.flatMap((t) => t.articles).map((a) => ({
            '@type': 'Question',
            name: a.q,
            url: abs(`/help/${a.id}`),
            acceptedAnswer: { '@type': 'Answer', text: a.a.join(' ') },
        })),
    }),
);

export default function HelpPage() {
    return (
        <div className="mx-auto max-w-[1200px] px-4 pb-24 pt-12 sm:px-6 sm:pt-16">
            <div className="max-w-[65ch]">
                <Eyebrow>Help</Eyebrow>
                <h1 className="mt-3 font-display text-[2.75rem] leading-[1.05] text-foreground sm:text-[3.5rem]">
                    How can we <em className="text-primary">help?</em>
                </h1>
                <p className="mt-4 text-[17px] leading-[1.65] text-muted-foreground">
                    Plain answers about using {BRAND.name} and how your Zakat is worked out.
                </p>
            </div>
            <div className="mt-8">
                <HelpCenter topics={HELP_TOPICS} />
            </div>
            <div className="mt-16 flex flex-col gap-4 rounded-2xl border border-border bg-card p-6 sm:flex-row sm:items-center sm:justify-between">
                <div className="flex gap-3">
                    <Mail className="mt-0.5 size-5 shrink-0 text-primary" strokeWidth={1.75} aria-hidden />
                    <div>
                        <p className="text-[17px] font-semibold text-foreground">Still stuck?</p>
                        <p className="mt-1 text-[14.5px] text-muted-foreground">
                            Email us and a person will reply. Please don&rsquo;t send account statements or passwords.
                        </p>
                    </div>
                </div>
                <div className="flex shrink-0 flex-wrap gap-2">
                    <a href={mailto('Help with Zakatfolio')} className="inline-flex h-10 items-center rounded-[10px] bg-primary px-4 text-[14px] font-semibold text-primary-foreground hover:bg-primary-hover">
                        Email {SITE.email}
                    </a>
                    <Link href="/contact" className="inline-flex h-10 items-center rounded-[10px] border border-border bg-card px-4 text-[14px] font-semibold text-foreground hover:bg-muted">
                        Other ways to reach us
                    </Link>
                </div>
            </div>
            <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLd }} />
        </div>
    );
}
