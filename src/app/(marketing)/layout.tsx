import { SiteHeader } from '@/components/marketing/SiteHeader';
import { SiteFooter } from '@/components/marketing/SiteFooter';
import { CookieNotice } from '@/components/marketing/CookieNotice';

/** Public marketing pages share the site header and footer. */
export default function MarketingLayout({ children }: { children: React.ReactNode }) {
    return (
        <>
            <SiteHeader />
            <main id="main" tabIndex={-1} className="mk-site outline-none">
                {children}
            </main>
            <SiteFooter />
            <CookieNotice />
        </>
    );
}
