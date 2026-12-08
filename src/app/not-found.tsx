import type { Metadata } from 'next';
import Link from 'next/link';
import { SiteHeader } from '@/components/marketing/SiteHeader';
import { SiteFooter } from '@/components/marketing/SiteFooter';
import { CookieNotice } from '@/components/marketing/CookieNotice';
import { Eyebrow, btn } from '@/components/marketing/base';

export const metadata: Metadata = { title: 'Page not found', robots: { index: false } };

export default function NotFound() {
    return (
        <>
            <SiteHeader />
            <main id="main" tabIndex={-1} className="mk-site outline-none">
                <div className="mx-auto max-w-[1200px] px-4 pb-28 pt-20 sm:px-6 sm:pt-28">
                    <div className="max-w-[60ch]">
                        <Eyebrow>404</Eyebrow>
                        <h1 className="mt-3 font-display text-[2.75rem] leading-[1.05] text-foreground sm:text-[3.5rem]">
                            This page isn&rsquo;t in <em className="text-primary">the folio.</em>
                        </h1>
                        <p className="mt-5 text-[17px] leading-[1.65] text-muted-foreground">
                            The link may be old, or the address mistyped. Your figures are safe in your own spreadsheet either way.
                        </p>
                        <div className="mt-8 flex flex-col gap-3 sm:flex-row">
                            <Link href="/" className={btn.primary}>
                                Go to the home page
                            </Link>
                            <Link href="/help" className={btn.secondary}>
                                Find help
                            </Link>
                        </div>
                    </div>
                </div>
            </main>
            <SiteFooter />
            <CookieNotice />
        </>
    );
}
