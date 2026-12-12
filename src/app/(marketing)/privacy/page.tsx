import type { Metadata } from 'next';
import Link from 'next/link';
import { BRAND } from '@/lib/brand';
import { A, Bullets, DocPage, ToBeConfirmed, type DocSection } from '@/components/marketing/DocPage';
import { LEGAL, SITE, mailto } from '@/components/marketing/site';

export const metadata: Metadata = {
    title: 'Privacy policy',
    description: `How ${BRAND.name}, the Zakat calculator and tracker, handles your data: your figures live in your own Google Sheet, we never link to your bank, and we keep no copy of your finances.`,
    alternates: { canonical: '/privacy' },
};

const SUMMARY = [
    'Your figures are saved to one spreadsheet in your own Google Drive.',
    'The app can open only that spreadsheet (and files you choose to open with it), using Google’s drive.file permission.',
    'We never connect to your bank, brokerage or retirement accounts.',
    'We keep no database of your finances. Your figures pass through our server when you save and are not stored there.',
    'We don’t sell or share your data, we don’t show ads, and we don’t use analytics or tracking cookies.',
];

const L = ({ href, children }: { href: string; children: React.ReactNode }) => (
    <Link href={href} className="font-semibold text-primary underline-offset-4 hover:underline">
        {children}
    </Link>
);

const SECTIONS: DocSection[] = [
    {
        h: 'Who we are',
        body: (
            <>
                <p>
                    {BRAND.name} is a Zakat calculator and tracker. In this policy, &ldquo;we&rdquo; means{' '}
                    {LEGAL.entity ?? <ToBeConfirmed what="Legal entity and address" />}, which runs {BRAND.name} and is responsible for the personal
                    information described here.
                </p>
                <p>
                    Questions about privacy go to <A href={mailto('Privacy question')}>{SITE.email}</A>.
                </p>
            </>
        ),
    },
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
                    Google also gives us a token that lets the app reach your spreadsheet. It is kept, encrypted, in a cookie in your browser. Your
                    signed-in session lives in that cookie; we don&rsquo;t keep a user database. The only thing we store about you is the email
                    address and Zakat date for reminders, and only if you opt in.
                </p>
            </>
        ),
    },
    {
        h: 'Your financial figures',
        body: (
            <>
                <p>
                    You type in your own figures. When you save, they are sent from your browser through our server to Google Sheets and written to
                    your spreadsheet. Our server passes them on and does not store them. While you use the app, your figures are held in the
                    page&rsquo;s memory; they are not saved in your browser, so closing the tab leaves no copy behind.
                </p>
                <p>
                    Your spreadsheet belongs to you. You can open it in Google Sheets, download it, share it, or delete it at any time. In any week you use
                    the app, it saves one backup copy of it in your Drive, replacing the previous copy.
                </p>
            </>
        ),
    },
    {
        h: 'Trying it without signing up',
        body: (
            <p>
                The <L href="/try">try-it calculator</L> works entirely in your browser. The figures you enter are not saved or sent anywhere. It only
                asks our server for today&rsquo;s gold, silver and exchange rates.
            </p>
        ),
    },
    {
        h: 'Other information',
        body: (
            <>
                <Bullets
                    items={[
                        <>
                            <strong className="text-foreground">Prices.</strong> Gold, silver and exchange-rate prices come from public market data,
                            fetched by our server. No personal information is sent.
                        </>,
                        <>
                            <strong className="text-foreground">Investment data.</strong> When you look up a long-term holding, your browser downloads
                            published company and fund figures from a public dataset hosted on GitHub Pages. GitHub can see your IP address, as with any
                            website; your amounts are never sent.
                        </>,
                        <>
                            <strong className="text-foreground">Server logs.</strong> Like most websites, our hosting provider keeps short-lived
                            request logs (such as IP address, browser type and the page requested) to keep the service secure and fix errors. They
                            never contain your figures.
                        </>,
                        <>
                            <strong className="text-foreground">Email.</strong> If you opt in to reminders before your Zakat date, we keep your Google
                            account email address and your Hijri Zakat date (month and day) on our server, and nothing else, so we can email you 30
                            days before, 7 days before and on the day through an email delivery provider. They never contain your financial
                            figures. Turning reminders off, in Settings or from the link in any reminder, deletes your email and date from our
                            server.
                        </>,
                        <>
                            <strong className="text-foreground">Messages to us.</strong> If you email us, we keep the conversation so we can help you.
                        </>,
                    ]}
                />
            </>
        ),
    },
    {
        h: 'How we use information',
        body: (
            <>
                <p>We use the information above only to:</p>
                <Bullets
                    items={[
                        'sign you in and keep you signed in;',
                        'read and write your Zakatfolio spreadsheet when you ask the app to;',
                        'send reminders you opted in to;',
                        'answer your messages; and',
                        'keep the service secure and working.',
                    ]}
                />
                <p>
                    We don&rsquo;t sell personal information, use it for advertising, or build profiles. We don&rsquo;t use it to train AI models.
                </p>
            </>
        ),
    },
    {
        h: 'Google user data',
        body: (
            <>
                <p>
                    {BRAND.name}&rsquo;s use and transfer of information received from Google APIs adheres to the{' '}
                    <A href="https://developers.google.com/terms/api-services-user-data-policy">Google API Services User Data Policy</A>, including
                    the Limited Use requirements.
                </p>
                <p>
                    In particular, Google user data is used only to provide the features you see in the app. It is not transferred to others except to
                    provide those features, to comply with the law, or as part of a merger or sale with notice to you; it is not used for advertising;
                    and no person reads it unless you ask us to (for example, to help with a problem), it is needed for security, or the law requires
                    it.
                </p>
            </>
        ),
    },
    {
        h: 'Legal bases',
        body: (
            <p>
                Where data-protection law such as the GDPR or UK GDPR applies, we rely on: <strong className="text-foreground">contract</strong>{' '}
                to provide the service you asked for; <strong className="text-foreground">legitimate interests</strong> to keep it secure and answer
                messages; and <strong className="text-foreground">consent</strong> for reminder emails, which you can withdraw at any time.
            </p>
        ),
    },
    {
        h: 'Service providers',
        body: (
            <>
                <p>A few companies help us run {BRAND.name}. Each one handles only what it needs:</p>
                <Bullets
                    items={[
                        'Google: sign-in, and your spreadsheet in Google Drive and Sheets.',
                        'Our hosting provider: runs the website and the server that passes your saves to Google.',
                        'A database provider: stores the email address and Zakat date of people who opted in to reminders.',
                        'An email delivery provider: sends reminder emails.',
                    ]}
                />
                <p>
                    These providers may process data outside your country, including in the United States. Where the law requires it, we rely on
                    safeguards such as standard contractual clauses.
                </p>
            </>
        ),
    },
    {
        h: 'Cookies and browser storage',
        body: (
            <p>
                We use only the cookies needed to sign you in, and a few small settings in your browser such as your light or dark theme. There are
                no analytics, advertising or tracking cookies. The <L href="/cookies">cookie policy</L> lists each one.
            </p>
        ),
    },
    {
        h: 'How long we keep information',
        body: (
            <Bullets
                items={[
                    'Your spreadsheet: in your Drive until you delete it. We don’t hold a copy.',
                    'Your signed-in session: in your browser until you sign out or it expires (30 days without use).',
                    'Reminder email and Zakat date: until you turn reminders off, which deletes them.',
                    'Server logs: kept for a short period by our hosting provider, then deleted.',
                    'Emails with us: for as long as needed to help you, then deleted.',
                ]}
            />
        ),
    },
    {
        h: 'Your rights and choices',
        body: (
            <>
                <p>
                    Most of your information is already in your hands: it is your spreadsheet. You can view, correct, export or delete it in Google
                    Drive at any time.
                </p>
                <p>
                    Depending on where you live, you may also have the right to ask what personal information we hold about you, to have it corrected
                    or deleted, to object to or restrict its use, and to complain to your data-protection authority. To ask, email{' '}
                    <A href={mailto('Privacy request')}>{SITE.email}</A>. We will reply within 30 days.
                </p>
                <p>
                    To stop using {BRAND.name}, remove its access in your Google account (Security, then Third-party apps with account access). Your
                    spreadsheet stays in your Drive until you delete it.
                </p>
            </>
        ),
    },
    {
        h: 'Security',
        body: (
            <p>
                Connections to {BRAND.name} use HTTPS. Your session is kept in an encrypted, HTTP-only cookie, and the app&rsquo;s access to Google is
                limited to its own file. Because we don&rsquo;t keep your figures, there is no database of them to leak. Found a security problem?
                Email <A href={mailto('Security report')}>{SITE.email}</A>.
            </p>
        ),
    },
    {
        h: 'Children',
        body: (
            <p>
                {BRAND.name} is not meant for children under 13, and needs a Google account, which has its own age rules. We don&rsquo;t knowingly
                collect information from children.
            </p>
        ),
    },
    {
        h: 'Changes to this policy',
        body: (
            <p>
                If we change how we handle your information, we will update this page and the date at the top. If the change is significant, for
                example if your figures would be stored somewhere new, we will tell you in the app before it takes effect.
            </p>
        ),
    },
];

export default function PrivacyPage() {
    return (
        <DocPage
            eyebrow="Privacy policy"
            title={
                <>
                    Your numbers stay in <em className="text-primary">your own spreadsheet.</em>
                </>
            }
            lead={`What ${BRAND.name} sees, what it keeps, and what it doesn't, in plain language.`}
            updated={SITE.legalUpdated}
            draft
            intro={
                <section aria-labelledby="summary" className="mt-10 rounded-2xl border border-border bg-card p-6">
                    <h2 id="summary" className="text-h3 font-semibold text-foreground">
                        In short
                    </h2>
                    <Bullets items={SUMMARY} className="mt-3 text-[15.5px] leading-relaxed text-foreground" />
                </section>
            }
            sections={SECTIONS}
        />
    );
}
