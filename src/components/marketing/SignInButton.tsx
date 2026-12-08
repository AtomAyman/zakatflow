'use client';

import { signIn, useSession } from 'next-auth/react';
import { useRouter } from 'next/navigation';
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
