'use client';

import * as Sentry from '@sentry/nextjs';
import { useEffect } from 'react';

/** Last-resort error page for crashes in the root layout; reports to Sentry. */
export default function GlobalError({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
    useEffect(() => {
        Sentry.captureException(error);
    }, [error]);

    return (
        <html lang="en">
            <body style={{ margin: 0, background: '#F4F7F7', color: '#10292B', fontFamily: 'system-ui, sans-serif' }}>
                <main style={{ maxWidth: 480, margin: '96px auto', padding: 32, background: '#fff', borderRadius: 16, border: '1px solid #D5E1E1' }}>
                    <h1 style={{ fontFamily: 'Georgia, serif', fontWeight: 400, fontSize: 28, margin: '0 0 12px' }}>Something went wrong.</h1>
                    <p style={{ color: '#4A6466', lineHeight: 1.6, margin: '0 0 20px' }}>
                        We&apos;ve been told about it. Your numbers are safe in your own sheet.
                    </p>
                    <button
                        onClick={reset}
                        style={{ background: '#0E6A66', color: '#fff', border: 0, borderRadius: 10, padding: '11px 20px', fontSize: 15, fontWeight: 600, cursor: 'pointer' }}
                    >
                        Try again
                    </button>
                </main>
            </body>
        </html>
    );
}
