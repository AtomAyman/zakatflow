import Script from 'next/script';
import { resolveAppEnv } from '@/lib/infra/app-env';

/**
 * Cloudflare Web Analytics: page views and Core Web Vitals, with no cookies
 * and no personal data, so no consent banner is needed. Production only, and
 * only once NEXT_PUBLIC_CF_ANALYTICS_TOKEN is set.
 */
export default function Analytics() {
    const token = process.env.NEXT_PUBLIC_CF_ANALYTICS_TOKEN;
    if (!token || resolveAppEnv(process.env) !== 'production') return null;
    return (
        <Script
            src="https://static.cloudflareinsights.com/beacon.min.js"
            data-cf-beacon={JSON.stringify({ token })}
            strategy="afterInteractive"
        />
    );
}
