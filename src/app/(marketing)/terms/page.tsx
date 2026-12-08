import type { Metadata } from 'next';
import Link from 'next/link';
import { BRAND } from '@/lib/brand';
import { A, Bullets, DocPage, ToBeConfirmed, type DocSection } from '@/components/marketing/DocPage';
import { LEGAL, SITE, mailto } from '@/components/marketing/site';

export const metadata: Metadata = {
    title: 'Terms of service',
    description: `The terms for using ${BRAND.name}, the Zakat calculator and tracker.`,
    alternates: { canonical: '/terms' },
};

const L = ({ href, children }: { href: string; children: React.ReactNode }) => (
    <Link href={href} className="font-semibold text-primary underline-offset-4 hover:underline">
        {children}
    </Link>
);

const SECTIONS: DocSection[] = [
    {
        h: 'Agreeing to these terms',
        body: (
            <>
                <p>
                    These terms are an agreement between you and {LEGAL.entity ?? <ToBeConfirmed what="Legal entity" />} (&ldquo;we&rdquo;) about
                    your use of {BRAND.name}: the website, the try-it calculator and the app. By using {BRAND.name} you agree to them. If you don&rsquo;t
                    agree, please don&rsquo;t use it.
                </p>
                <p>
                    Our <L href="/privacy">privacy policy</L> and <L href="/cookies">cookie policy</L> explain how we handle your information, and form
                    part of these terms.
                </p>
            </>
        ),
    },
    {
        h: 'What Zakatfolio does',
        body: (
            <p>
                {BRAND.name} helps you work out, track and record your Zakat. You enter your own figures; the app applies the rules of the madhab and
                settings you choose, shows its working, and saves everything to a spreadsheet in your own Google Drive.
            </p>
        ),
    },
    {
        h: 'Guidance, not a religious ruling or financial advice',
        body: (
            <>
                <p>
                    {BRAND.name} is a calculator. It is not a fatwa, and it is not financial, tax, legal or investment advice. Scholars differ on some
                    questions, and your situation may have details the app doesn&rsquo;t ask about.
                </p>
                <p>
                    You are responsible for your Zakat. For anything unusual, or if you are unsure, ask a scholar you trust and, where relevant, a
                    qualified accountant or tax adviser.
                </p>
            </>
        ),
    },
    {
        h: 'Figures, prices and estimates',
        body: (
            <>
                <p>
                    Results depend on the figures you enter. Gold, silver, exchange-rate and investment data come from third-party sources and may be
                    delayed or wrong. Some values are estimates, such as the tax and early-withdrawal penalty on retirement accounts, and the zakatable
                    share of long-term investments.
                </p>
                <p>Please check your figures before you pay. We work hard to get the calculations right, but we can&rsquo;t promise they are free of errors.</p>
            </>
        ),
    },
    {
        h: 'Your account and Google',
        body: (
            <p>
                You sign in with your Google account and need to keep it secure. You must be at least 13, and old enough to agree to these terms where
                you live. Your use of Google Drive and Sheets is also covered by Google&rsquo;s own terms.
            </p>
        ),
    },
    {
        h: 'Your data stays yours',
        body: (
            <p>
                You own the figures you enter and the spreadsheet the app creates. You give us only the permission needed to read and write that
                spreadsheet when you use the app. You can download it, share it or delete it whenever you like, and you can remove the app&rsquo;s
                access in your Google account at any time.
            </p>
        ),
    },
    {
        h: 'Fair use',
        body: (
            <>
                <p>Please don&rsquo;t:</p>
                <Bullets
                    items={[
                        'break the law, or use the service to harm others;',
                        'try to get into accounts, files or systems that aren’t yours;',
                        'overload, disrupt or attack the service, or scrape it in bulk; or',
                        'copy or resell the service, or present it as your own.',
                    ]}
                />
            </>
        ),
    },
    {
        h: 'Price and changes to the service',
        body: (
            <p>
                Everything you need to work out your Zakat correctly is free. We may later offer optional paid features that save time; we will tell you
                the price before you pay, and they will never be needed for a correct Zakat figure. We may change, add or remove features. If we ever
                stop running {BRAND.name}, your spreadsheet stays in your Drive.
            </p>
        ),
    },
    {
        h: 'Our name and software',
        body: (
            <p>
                The {BRAND.name} name, logo, design and software belong to us or our licensors. These terms don&rsquo;t give you any right to use them,
                except to use the service as intended. Logos for press use are available in the <L href="/newsroom">newsroom</L>.
            </p>
        ),
    },
    {
        h: 'Disclaimers',
        body: (
            <p>
                {BRAND.name} is provided &ldquo;as is&rdquo; and &ldquo;as available&rdquo;. To the extent the law allows, we make no promises about
                it beyond those in these terms, including that it will always be available, error-free or fit for a particular purpose.
            </p>
        ),
    },
    {
        h: 'Limits on our liability',
        body: (
            <>
                <p>
                    To the extent the law allows, we are not liable for indirect or consequential losses, or for loss of data, profits or opportunity,
                    arising from your use of {BRAND.name}. Because the service is free, our total liability to you for any claim is limited to 100 US
                    dollars.
                </p>
                <p>Nothing in these terms limits rights you have under consumer law that can&rsquo;t be limited by agreement.</p>
            </>
        ),
    },
    {
        h: 'Ending your use',
        body: (
            <p>
                You can stop using {BRAND.name} at any time by removing its access in your Google account. We may suspend access if you break these
                terms or put the service or others at risk. Sections that by their nature should continue (such as disclaimers and limits on
                liability) survive.
            </p>
        ),
    },
    {
        h: 'Governing law',
        body: (
            <p>
                These terms are governed by {LEGAL.governingLaw ?? <ToBeConfirmed what="Governing law and courts" />}, without affecting any
                mandatory consumer protections where you live.
            </p>
        ),
    },
    {
        h: 'Changes to these terms',
        body: (
            <p>
                We may update these terms. We will change the date at the top, and tell you in the app before a significant change takes effect. If you
                keep using {BRAND.name} after that, you accept the new terms.
            </p>
        ),
    },
    {
        h: 'Contact',
        body: (
            <p>
                Questions about these terms: <A href={mailto('Terms question')}>{SITE.email}</A>.
            </p>
        ),
    },
];

export default function TermsPage() {
    return (
        <DocPage
            eyebrow="Terms of service"
            title="The terms, in plain language."
            lead={`What you can expect from ${BRAND.name}, and what we ask of you.`}
            updated={SITE.legalUpdated}
            draft
            sections={SECTIONS}
        />
    );
}
