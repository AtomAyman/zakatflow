'use client';

import Link from 'next/link';
import { useEffect, useState, useSyncExternalStore } from 'react';
import { useTheme } from 'next-themes';
import { signIn } from 'next-auth/react';
import { Menu, Moon, Sun, X } from 'lucide-react';
import Logo from '@/components/Logo';
import { btn, useMounted } from './ui';
import { cn } from '@/lib/utils';

const NAV = [
    { href: '/#demo', label: 'See it work' },
    { href: '/how-it-works', label: 'How it works' },
    { href: '/#madhabs', label: 'Madhabs' },
    { href: '/privacy', label: 'Privacy' },
    { href: '/#faq', label: 'FAQ' },
];

export function ThemeToggle({ className }: { className?: string }) {
    const { resolvedTheme, setTheme } = useTheme();
    const mounted = useMounted();
    const dark = mounted && resolvedTheme === 'dark';
    return (
        <button
            type="button"
            onClick={() => setTheme(dark ? 'light' : 'dark')}
            aria-label={dark ? 'Use light theme' : 'Use dark theme'}
            className={cn(
                'inline-flex size-10 items-center justify-center rounded-[10px] text-muted-foreground hover:bg-muted hover:text-foreground transition-colors duration-[120ms] focus-visible:outline-2 focus-visible:outline-ring',
                className
            )}
        >
            {mounted ? dark ? <Sun className="size-[18px]" strokeWidth={1.75} /> : <Moon className="size-[18px]" strokeWidth={1.75} /> : <span className="size-[18px]" />}
        </button>
    );
}

export function SiteHeader() {
    const [open, setOpen] = useState(false);
    const scrolled = useSyncExternalStore(
        (cb) => {
            window.addEventListener('scroll', cb, { passive: true });
            return () => window.removeEventListener('scroll', cb);
        },
        () => window.scrollY > 8,
        () => false
    );
    useEffect(() => {
        if (!open) return;
        const onKey = (e: KeyboardEvent) => e.key === 'Escape' && setOpen(false);
        window.addEventListener('keydown', onKey);
        return () => window.removeEventListener('keydown', onKey);
    }, [open]);

    return (
        <header
            className={cn(
                'mk-site sticky top-0 z-40 border-b transition-colors duration-200',
                scrolled || open ? 'border-border bg-background/90 backdrop-blur-md' : 'border-transparent bg-transparent'
            )}
        >
            <a
                href="#main"
                className="sr-only focus:not-sr-only focus:absolute focus:left-4 focus:top-3 focus:z-50 focus:rounded-md focus:bg-card focus:px-3 focus:py-2 focus:text-sm"
            >
                Skip to content
            </a>
            <div className="mx-auto flex h-16 max-w-[1200px] items-center justify-between gap-4 px-4 sm:px-6">
                <Link href="/" className="rounded-md focus-visible:outline-2 focus-visible:outline-ring" aria-label="Zakatfolio home">
                    <Logo variant="lockup" size={28} />
                </Link>
                <nav aria-label="Main" className="hidden lg:block">
                    <ul className="flex items-center gap-1">
                        {NAV.map((n) => (
                            <li key={n.href}>
                                <Link
                                    href={n.href}
                                    className="rounded-md px-3 py-2 text-sm font-medium text-muted-foreground hover:text-foreground transition-colors duration-[120ms] focus-visible:outline-2 focus-visible:outline-ring"
                                >
                                    {n.label}
                                </Link>
                            </li>
                        ))}
                    </ul>
                </nav>
                <div className="flex items-center gap-1">
                    <ThemeToggle />
                    <button
                        type="button"
                        onClick={() => signIn('google', { callbackUrl: '/dashboard' })}
                        className={cn(btn.secondary, 'hidden h-9 px-4 text-sm sm:inline-flex')}
                    >
                        Sign in
                    </button>
                    <button
                        type="button"
                        className="inline-flex size-10 items-center justify-center rounded-[10px] text-foreground hover:bg-muted lg:hidden focus-visible:outline-2 focus-visible:outline-ring"
                        aria-expanded={open}
                        aria-controls="mk-mobile-nav"
                        aria-label={open ? 'Close menu' : 'Open menu'}
                        onClick={() => setOpen((o) => !o)}
                    >
                        {open ? <X className="size-5" strokeWidth={1.75} /> : <Menu className="size-5" strokeWidth={1.75} />}
                    </button>
                </div>
            </div>
            {open && (
                <nav id="mk-mobile-nav" aria-label="Main" className="border-t border-border bg-background lg:hidden">
                    <ul className="mx-auto max-w-[1200px] px-4 py-3">
                        {NAV.map((n) => (
                            <li key={n.href}>
                                <Link
                                    href={n.href}
                                    onClick={() => setOpen(false)}
                                    className="flex min-h-11 items-center rounded-md px-2 text-[15px] font-medium text-foreground hover:bg-muted"
                                >
                                    {n.label}
                                </Link>
                            </li>
                        ))}
                        <li className="pt-2">
                            <button
                                type="button"
                                onClick={() => signIn('google', { callbackUrl: '/dashboard' })}
                                className={cn(btn.primary, 'w-full')}
                            >
                                Sign in with Google
                            </button>
                        </li>
                    </ul>
                </nav>
            )}
        </header>
    );
}
