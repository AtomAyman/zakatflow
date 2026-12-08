import { Plus } from 'lucide-react';
import { SectionHead } from './base';

export const FAQ_ITEMS: { q: string; a: string }[] = [
    {
        q: 'Is Zakatfolio free?',
        a: 'Everything you need to work out your Zakat correctly is free: every asset type, every madhab setting, live nisab prices and your yearly history.',
    },
    {
        q: 'Can you see my money?',
        a: 'No. We never link to your bank or brokerage. You type in your own figures and they are saved to a spreadsheet in your Google Drive. They pass through our server on the way and are not kept there.',
    },
    {
        q: 'What can the app open in my Google Drive?',
        a: 'Only the spreadsheet it creates for you (and any file you choose to open with it). We use Google’s drive.file permission, which does not give access to the rest of your Drive.',
    },
    {
        q: 'Which madhab does it follow?',
        a: 'Yours. Choose Hanafi, Shafi’i, Maliki or Hanbali, and where the schools differ we explain the difference. You can also change single rules in Settings if you follow a particular scholar.',
    },
    {
        q: 'Gold or silver nisab?',
        a: 'You choose. Nisab is the minimum wealth before Zakat is due: 87.48 g of gold or 612.36 g of silver, valued at today’s prices. Silver gives a lower threshold.',
    },
    {
        q: 'How are retirement accounts handled?',
        a: 'By default, the zakatable part of what’s in the account counts, after the estimated tax and any early-withdrawal penalty you would pay to take it out. The difference shows as “Exempt”, and Settings offers the other approaches scholars take.',
    },
    {
        q: 'Can I use it without signing in?',
        a: 'Yes. “Try it without signing up” works out your Zakat in the browser and stores nothing. Sign in when you want to keep a record.',
    },
    {
        q: 'Is this a fatwa?',
        a: 'No. Zakatfolio shows its working and its sources so you can check them. For anything unusual in your situation, ask a scholar you trust.',
    },
];

export function FAQ() {
    return (
        <section id="faq" aria-labelledby="faq-title" className="scroll-mt-20 py-20 sm:py-24">
            <div className="mx-auto grid max-w-[1200px] gap-10 px-4 sm:px-6 lg:grid-cols-[minmax(0,4fr)_minmax(0,8fr)] lg:gap-14">
                <SectionHead id="faq-title" eyebrow="Questions" title="Asked, and answered plainly." />
                <div className="divide-y divide-border border-y border-border">
                    {FAQ_ITEMS.map((f) => (
                        <details key={f.q} className="mk-faq group">
                            <summary className="flex min-h-14 cursor-pointer items-center justify-between gap-4 py-4 text-left text-[17px] font-semibold text-foreground rounded-sm focus-visible:outline-2 focus-visible:outline-ring">
                                {f.q}
                                <Plus className="mk-faq-icon size-5 shrink-0 text-muted-foreground transition-transform duration-200" strokeWidth={1.75} aria-hidden />
                            </summary>
                            <p className="max-w-[65ch] pb-5 text-[15.5px] leading-relaxed text-muted-foreground">{f.a}</p>
                        </details>
                    ))}
                </div>
            </div>
        </section>
    );
}
