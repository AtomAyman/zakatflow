import type { Metadata } from 'next';
import Link from 'next/link';
import { FileWarning } from 'lucide-react';
import { BRAND } from '@/lib/brand';
import { Eyebrow } from '@/components/marketing/base';

export const metadata: Metadata = {
    title: 'Privacy',
    description: `How ${BRAND.name}, the Zakat calculator and tracker, handles your data: your figures live in your own Google Sheet, we never link to your bank, and we keep no copy of your finances.`,
    alternates: { canonical: '/privacy' },
};

const SUMMARY = [
    'Your figures are saved to one spreadsheet in your own Google Drive.',
    'The app can open only that spreadsheet (and files you choose to open with it), using Google’s drive.file permission.',
    'We never connect to your bank, brokerage or retirement accounts.',
    'We keep no database of your finances. Your figures pass through our server when you save and are not stored there.',
    'We don’t sell or share your data, and we don’t show ads.',
];

const SECTIONS: { h: string; body: React.ReactNode }[] = [
    {
        h: 'What we receive when you sign in',
        body: (
            <>
                <p>
                    You sign in with Google. Google tells us your name, email address and profile picture, and gives the app permission to create and
                    use its own spreadsheet in your Drive (the <code className="rounded bg-muted px-1 py-0.5 text-[0.9em]">drive.file</code> scope).
                    That permission does not let us see, list or open any other file in your Drive.
                </p>
                <p>
                    Your signed-in session is kept in an encrypted cookie in your browser. We don&rsquo;t keep a user database.
                </p>
            </>
        ),
    },
    {
        h: 'Your financial figures',
        body: (
            <>
                <p>
                    You type in your own figures. When you save, they are sent from your browser through our server to Google Sheets, and written to
                    your spreadsheet. Our server passes them on and does not store them.
                </p>
                <p>
                    Your spreadsheet belongs to you. You can open it in Google Sheets, download it, share it with your scholar or accountant, or delete
                    it at any time. Once a week the app saves one backup copy of it in your Drive, replacing the previous copy.
                </p>
            </>
        ),
    },
    {
        h: 'Trying it without signing up',
        body: (
            <p>
                The <Link href="/try" className="font-semibold text-primary underline-offset-4 hover:underline">try-it calculator</Link> works
                entirely in your browser. The figures you enter are not saved or sent anywhere. It only asks our server for today&rsquo;s gold,
                silver and exchange rates.
            </p>
        ),
    },
    {
        h: 'Prices and investment data',
        body: (
            <p>
                Gold, silver and exchange-rate prices come from public market data, fetched by our server. When you look up a long-term holding, the
                app downloads published company and fund figures from a public dataset. Neither request includes your amounts.
            </p>
        ),
    },
    {
        h: 'Email',
        body: (
            <p>
                If you opt in to reminders before your Zakat date, we will send them to the email address on your Google account through an email
                delivery provider. Reminders say what is coming up and link to the app; they never contain your financial figures. Email reminders
                are not switched on yet.
            </p>
        ),
    },
    {
        h: 'Leaving',
        body: (
            <p>
                To stop using {BRAND.name}, remove its access in your Google account&rsquo;s security settings (Third-party apps with account
                access). Your spreadsheet stays in your Drive until you delete it.
            </p>
        ),
    },
];

const slug = (h: string) => h.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '');

export default function PrivacyPage() {
    return (
        <article className="mx-auto grid max-w-[1200px] gap-12 px-4 pb-24 pt-12 sm:px-6 sm:pt-16 lg:grid-cols-[minmax(0,65ch)_1fr]">
            <div className="max-w-[65ch]">
                <Eyebrow>Privacy</Eyebrow>
                <h1 className="mt-3 font-display text-[2.75rem] leading-[1.05] text-foreground sm:text-[3.5rem]">
                    Your numbers stay in <em className="text-primary">your own spreadsheet.</em>
                </h1>
                <p className="mt-5 text-[17px] leading-[1.65] text-muted-foreground">
                    A plain-language summary of what {BRAND.name} sees, what it keeps, and what it doesn&rsquo;t.
                </p>

                <div role="note" className="mt-8 flex gap-3 rounded-xl border border-warning bg-brass-soft px-4 py-3 text-[14.5px] text-foreground">
                    <FileWarning className="mt-0.5 size-5 shrink-0 text-warning" strokeWidth={1.75} aria-hidden />
                    <p>
                        <span className="font-semibold">Draft for legal review.</span> This summary describes how the app works today. It is not yet our
                        formal privacy policy.
                    </p>
                </div>

                <section aria-labelledby="summary" className="mt-10 rounded-2xl border border-border bg-card p-6">
                    <h2 id="summary" className="text-h3 font-semibold text-foreground">
                        In short
                    </h2>
                    <ul className="mt-3 grid gap-2.5 text-[15.5px] leading-relaxed text-foreground">
                        {SUMMARY.map((s) => (
                            <li key={s} className="flex gap-3">
                                <span className="mt-[0.6em] size-1.5 shrink-0 rounded-full bg-brass" aria-hidden />
                                {s}
                            </li>
                        ))}
                    </ul>
                </section>

                {SECTIONS.map((s) => (
                    <section key={s.h} id={slug(s.h)} className="mt-10 scroll-mt-24">
                        <h2 className="font-display text-h2 text-foreground">{s.h}</h2>
                        <div className="mt-3 grid gap-3 text-[16px] leading-[1.7] text-muted-foreground">{s.body}</div>
                    </section>
                ))}
            </div>
            <aside className="hidden lg:block">
                <nav aria-label="On this page" className="sticky top-28 ml-auto w-64 rounded-2xl border border-border bg-card p-5">
                    <p className="text-label font-semibold uppercase text-muted-foreground">On this page</p>
                    <ul className="mt-3 grid gap-1">
                        {SECTIONS.map((s) => (
                            <li key={s.h}>
                                <a href={`#${slug(s.h)}`} className="block rounded-md py-1 text-[14.5px] text-foreground hover:text-primary focus-visible:outline-2 focus-visible:outline-ring">
                                    {s.h}
                                </a>
                            </li>
                        ))}
                    </ul>
                </nav>
            </aside>
        </article>
    );
}
