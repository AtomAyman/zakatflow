'use client';

import Link from 'next/link';
import { Cookie } from 'lucide-react';
import { COOKIE_NOTICE_KEY } from './site';
import { btn, useMounted, useStoredString } from './ui';
import { cn } from '@/lib/utils';

/**
 * A small notice, not a consent wall: Zakatfolio sets only essential cookies
 * (sign-in) and keeps a few settings in the browser, so there is nothing to
 * opt in to. It says so plainly once, and remembers that it was seen.
 */
export function CookieNotice() {
    const mounted = useMounted();
    const [seen, setSeen] = useStoredString(COOKIE_NOTICE_KEY);
    if (!mounted || seen) return null;
    return (
        <div
            role="region"
            aria-label="Cookie notice"
            className="mk-site mk-fade fixed inset-x-3 bottom-3 z-50 sm:inset-x-auto sm:bottom-5 sm:left-5 sm:max-w-[400px]"
        >
            <div className="rounded-2xl border border-border bg-popover p-4 text-popover-foreground shadow-overlay sm:p-5">
                <div className="flex gap-3">
                    <Cookie className="mt-0.5 size-5 shrink-0 text-primary" strokeWidth={1.75} aria-hidden />
                    <div>
                        <p className="text-[15px] font-semibold text-foreground">Only essential cookies</p>
                        <p className="mt-1 text-[14px] leading-relaxed text-muted-foreground">
                            We use cookies only to keep you signed in, and your browser remembers settings like your theme. No analytics, no ads, no
                            tracking.
                        </p>
                    </div>
                </div>
                <div className="mt-4 flex items-center justify-end gap-2">
                    <Link href="/cookies" className={cn(btn.ghost, 'h-9 text-[14px]')}>
                        Cookie policy
                    </Link>
                    <button type="button" className={cn(btn.primary, 'h-9 px-4 text-[14px]')} onClick={() => setSeen(new Date().toISOString().slice(0, 10))}>
                        OK
                    </button>
                </div>
            </div>
        </div>
    );
}
