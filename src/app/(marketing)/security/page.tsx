import type { Metadata } from 'next';
import Link from 'next/link';
import { BRAND } from '@/lib/brand';
import { A, Bullets, DocPage, type DocSection } from '@/components/marketing/DocPage';
import { SITE, mailto } from '@/components/marketing/site';
import { breadcrumbLd, graph, ldJson } from '@/lib/seo';

/**
 * Describe only protections that are in place today. When the platform
 * hardening work lands (security headers, rate limiting, monitoring), add it
 * here in the same plain words.
 */

export const metadata: Metadata = {
    title: 'Security',
    description: `How ${BRAND.name} protects your Zakat records: no bank linking, no database of your finances, access limited to one spreadsheet in your Google Drive, and how to report a vulnerability.`,
    alternates: { canonical: '/security' },
};

const L = ({ href, children }: { href: string; children: React.ReactNode }) => (
    <Link href={href} className="font-semibold text-primary underline-offset-4 hover:underline">
        {children}
    </Link>
);

const SECTIONS: DocSection[] = [
    {
        h: 'The short version',
        body: (
            <Bullets
                items={[
                    'We never connect to your bank, brokerage or retirement accounts, and never ask for their passwords.',
                    'Your figures are saved to one spreadsheet in your own Google Drive. We keep no database of your finances, so there is none to leak.',
                    'The app can open only the spreadsheet it creates for you (and files you choose to open with it).',
                    'Every connection uses HTTPS.',
                ]}
            />
        ),
    },
    {
        h: 'Signing in',
        body: (
            <>
                <p>
                    You sign in with Google, so {BRAND.name} never sees or stores a password. Google gives the app a token that lets it reach your
                    spreadsheet. That token, and your signed-in session, are kept in an encrypted, HTTP-only cookie in your browser, which page
                    scripts cannot read.
                </p>
                <p>
                    You can remove {BRAND.name}&rsquo;s access at any time in your Google account under Security, then Third-party apps with account
                    access.
                </p>
            </>
        ),
    },
    {
        h: 'Access to your Google Drive',
        body: (
            <p>
                {BRAND.name} asks Google for the <code className="rounded bg-muted px-1 py-0.5 text-[0.9em]">drive.file</code> permission. It lets the
                app create and use its own spreadsheet, and open a file only when you pick it yourself. It does not let us see, list or open anything
                else in your Drive.
            </p>
        ),
    },
    {
        h: 'Your figures',
        body: (
            <>
                <p>
                    When you save, your figures travel over HTTPS from your browser, through our server, to Google Sheets. Our server passes them on
                    and does not keep them. In the app they are held in the page&rsquo;s memory, not saved in your browser.
                </p>
                <p>
                    The <L href="/try">try-it calculator</L> runs entirely in your browser and sends no figures anywhere. Brokerage files you import are
                    read in your browser too.
                </p>
            </>
        ),
    },
    {
        h: 'Logs',
        body: (
            <p>
                Like any website, our hosting provider keeps short-lived request logs (IP address, browser type, the page requested) to keep the
                service running and secure. They never contain your figures. See the <L href="/privacy">privacy policy</L> for details.
            </p>
        ),
    },
    {
        h: 'Reporting a vulnerability',
        body: (
            <>
                <p>
                    If you think you&rsquo;ve found a security problem, please email <A href={mailto('Security report')}>{SITE.email}</A> with the
                    subject &ldquo;Security report&rdquo;. Tell us what you found and how to reproduce it. We will reply, keep you updated, and credit you
                    if you wish once it is fixed.
                </p>
                <p>While you test, please:</p>
                <Bullets
                    items={[
                        'use only your own account and data;',
                        'not access, change or delete anyone else’s data;',
                        'not run denial-of-service, spam or social-engineering tests; and',
                        'give us reasonable time to fix the problem before telling others.',
                    ]}
                />
                <p>
                    We won&rsquo;t take legal action against research done in good faith within these rules. Our contact details are also published
                    at <A href="/.well-known/security.txt">/.well-known/security.txt</A>.
                </p>
            </>
        ),
    },
];

const jsonLd = ldJson(graph(breadcrumbLd([{ name: 'Security', path: '/security' }])));

export default function SecurityPage() {
    return (
        <>
            <DocPage
                eyebrow="Security"
                title={
                    <>
                        Safe by <em className="text-primary">design.</em>
                    </>
                }
                lead={`The safest data is data we never hold. ${BRAND.name} is built so your financial figures stay with you.`}
                sections={SECTIONS}
            />
            <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLd }} />
        </>
    );
}
