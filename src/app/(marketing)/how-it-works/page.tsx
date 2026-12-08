import type { Metadata } from 'next';
import Link from 'next/link';
import { BRAND } from '@/lib/brand';
import { Eyebrow, btn } from '@/components/marketing/base';
import { SignInButton } from '@/components/marketing/SignInButton';
import { WealthChart } from '@/components/marketing/WealthChart';
import { OnboardingPreview } from '@/components/marketing/OnboardingPreview';

export const metadata: Metadata = {
    title: 'How it works',
    description: `How ${BRAND.name}, the Zakat calculator and tracker, works out your Zakat: what counts, what is exempt and why, for your madhab.`,
    alternates: { canonical: '/how-it-works' },
};

const STEPS: { n: string; h: string; p: string[] }[] = [
    {
        n: '1',
        h: 'Answer five questions',
        p: [
            'Where to keep your numbers, your madhab, your Zakat date, gold or silver nisab, and what you own. One decision per screen, and every answer can be changed later.',
        ],
    },
    {
        n: '2',
        h: 'Add what you own, and what you owe',
        p: [
            'Cash and bank balances, gold and silver by weight and karat, stocks and funds, retirement accounts and crypto. Then debts that are due.',
            'Each line says whether it counts and why. Long-term investments are worked out from each company’s or fund’s own figures; retirement accounts after estimated tax and any early-withdrawal penalty.',
        ],
    },
    {
        n: '3',
        h: 'See the working',
        p: [
            'Everything that counts is added up, debts are deducted the way your madhab deducts them, and the total is checked against nisab (87.48 g of gold or 612.36 g of silver at today’s price). If it is above nisab, Zakat is 2.5% on a Hijri year.',
        ],
    },
    {
        n: '4',
        h: 'Pay, and keep the record',
        p: [
            'Mark each payment as you make it and watch what remains. When you finish the year, it is saved to the History tab of your sheet, and next year starts from it.',
        ],
    },
];

export default function HowItWorksPage() {
    return (
        <div className="mx-auto max-w-[1200px] px-4 pb-24 pt-12 sm:px-6 sm:pt-16">
            <div className="max-w-[65ch]">
                <Eyebrow>How it works</Eyebrow>
                <h1 className="mt-3 font-display text-[2.75rem] leading-[1.05] text-foreground sm:text-[3.5rem]">
                    Know what you owe, <em className="text-primary">and why.</em>
                </h1>
                <p className="mt-5 text-[17px] leading-[1.65] text-muted-foreground">
                    {BRAND.name} weighs your wealth carefully, shows the working for your madhab, and keeps every year&rsquo;s record in a spreadsheet
                    you own.
                </p>
            </div>

            <ol className="mt-12 grid gap-8 md:grid-cols-2">
                {STEPS.map((s) => (
                    <li key={s.n} className="grid grid-cols-[48px_1fr] gap-4">
                        <span className="font-display text-[2.5rem] leading-none text-brass" aria-hidden>
                            {s.n}
                        </span>
                        <div>
                            <h2 className="text-h3 font-semibold text-foreground">{s.h}</h2>
                            {s.p.map((p) => (
                                <p key={p} className="mt-2 max-w-[60ch] text-[15.5px] leading-relaxed text-muted-foreground">
                                    {p}
                                </p>
                            ))}
                        </div>
                    </li>
                ))}
            </ol>

            <section aria-labelledby="hiw-setup" className="mt-16">
                <h2 id="hiw-setup" className="mb-6 font-display text-h2 text-foreground">
                    The five questions
                </h2>
                <OnboardingPreview />
            </section>

            <section aria-labelledby="hiw-chart" className="mt-16">
                <h2 id="hiw-chart" className="mb-6 font-display text-h2 text-foreground">
                    What you see at the end
                </h2>
                <WealthChart />
            </section>

            <div className="mt-16 flex flex-col gap-3 sm:flex-row">
                <SignInButton />
                <Link href="/try" className={btn.secondary}>
                    Try it without signing up
                </Link>
            </div>
        </div>
    );
}
