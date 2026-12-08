import type { Metadata } from 'next';
import { BRAND } from '@/lib/brand';
import { SiteHeader } from '@/components/marketing/SiteHeader';
import { SiteFooter } from '@/components/marketing/SiteFooter';
import { CookieNotice } from '@/components/marketing/CookieNotice';
import { SignedInRedirect, SignInError } from '@/components/marketing/SignInButton';
import { Suspense } from 'react';
import { Landing } from '@/components/marketing/Landing';
import { FAQ_ITEMS } from '@/components/marketing/faq';

export const metadata: Metadata = {
    title: { absolute: `${BRAND.name}: ${BRAND.descriptor}` },
    description: `${BRAND.tagline} ${BRAND.positioning} All four madhabs, your Hijri Zakat date, and no bank linking.`,
    alternates: { canonical: '/' },
    openGraph: {
        title: `${BRAND.name}: ${BRAND.tagline}`,
        description: BRAND.positioning,
        type: 'website',
        siteName: BRAND.name,
    },
};

const jsonLd = {
    '@context': 'https://schema.org',
    '@graph': [
        {
            '@type': 'SoftwareApplication',
            name: BRAND.name,
            applicationCategory: 'FinanceApplication',
            operatingSystem: 'Web',
            description: BRAND.positioning,
            offers: { '@type': 'Offer', price: '0', priceCurrency: 'USD' },
        },
        {
            '@type': 'FAQPage',
            mainEntity: FAQ_ITEMS.map((f) => ({ '@type': 'Question', name: f.q, acceptedAnswer: { '@type': 'Answer', text: f.a } })),
        },
    ],
};

/** The public landing page. Signed-in visitors are sent to their dashboard. */
export default function LandingPage() {
    return (
        <>
            <SignedInRedirect />
            <SiteHeader />
            <Suspense fallback={null}>
                <SignInError />
            </Suspense>
            <main id="main" tabIndex={-1} className="mk-site outline-none">
                <Landing />
            </main>
            <SiteFooter />
            <CookieNotice />
            <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />
        </>
    );
}
