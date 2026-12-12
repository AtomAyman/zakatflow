'use client';

import { signIn, useSession } from 'next-auth/react';
import { useRouter, useSearchParams } from 'next/navigation';
import { useEffect, type ReactNode } from 'react';
import { ArrowRight } from 'lucide-react';
import { btn } from './ui';
import { cn } from '@/lib/utils';

/** Starts Google sign-in and lands on the dashboard (same as before the redesign). */
export function SignInButton({
    children = 'Calculate my Zakat',
    className,
    variant = 'primary',
    arrow = true,
}: {
    children?: ReactNode;
    className?: string;
    variant?: keyof typeof btn;
    arrow?: boolean;
}) {
    return (
        <button type="button" onClick={() => signIn('google', { callbackUrl: '/dashboard' })} className={cn(btn[variant], className)}>
            {children}
            {arrow && <ArrowRight className="size-4" strokeWidth={1.75} aria-hidden />}
        </button>
    );
}

/** Signed-in visitors go straight to their dashboard. */
export function SignedInRedirect() {
    const { data: session } = useSession();
    const router = useRouter();
    useEffect(() => {
        if (session) router.replace('/dashboard');
    }, [session, router]);
    return null;
}

/**
 * After a failed Google sign-in, NextAuth sends people back here with
 * ?error=… (pages.signIn is "/"). Without this the page looked unchanged and
 * sign-in seemed broken. Most often Google returned access_denied: the
 * person pressed Cancel or "Back to safety" on Google's screen.
 */
const SIGN_IN_ERRORS: Record<string, string> = {
    Callback:
        'Google didn’t let the sign-in finish. If you pressed Cancel or “Back to safety”, try again and choose Continue. Zakatfolio only asks to see the one spreadsheet it creates for you.',
    OAuthCallback:
        'Google didn’t let the sign-in finish. If you pressed Cancel or “Back to safety”, try again and choose Continue. Zakatfolio only asks to see the one spreadsheet it creates for you.',
    AccessDenied: 'Google said this account can’t sign in to Zakatfolio. Try another Google account, or contact us.',
    OAuthSignin: 'We couldn’t reach Google to start signing in. Please try again in a moment.',
    Configuration: 'Sign-in isn’t working on our side right now. Please try again later; we’ve been notified.',
};

export function SignInError() {
    const params = useSearchParams();
    const code = params.get('error');
    if (!code) return null;
    const message = SIGN_IN_ERRORS[code] ?? 'Sign-in didn’t work. Please try again.';
    return (
        <div role="alert" className="mx-auto mt-4 max-w-3xl rounded-xl border border-destructive/30 bg-destructive/10 px-4 py-3 text-sm text-foreground">
            <p className="font-medium">Sign-in didn’t finish</p>
            <p className="mt-1 text-muted-foreground">{message}</p>
            <SignInButton variant="primary" className="mt-3" arrow={false}>
                Try again
            </SignInButton>
        </div>
    );
}
