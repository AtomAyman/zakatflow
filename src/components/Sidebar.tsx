'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useSession, signOut } from 'next-auth/react';
import {
    LayoutDashboard,
    Wallet,
    Settings,
    History,
    HandCoins,
    LogOut,
    Moon,
    Sun,
    Upload,
    Percent,
    ListChecks,
    MoreHorizontal,
    X,
} from 'lucide-react';
import { useState, useSyncExternalStore } from 'react';
import Logo from '@/components/Logo';
import { useTheme } from 'next-themes';
import { withModuleNavItems, type NavItem } from '@/lib/modules/registry';
import SyncStatus from '@/components/SyncStatus';
import PersonSwitcher from '@/components/PersonSwitcher';
import { useZakatStore } from '@/lib/store';
import { BRAND } from '@/lib/brand';
import { cn } from '@/lib/utils';

/**
 * Task-based navigation (Phase 2):
 *   Overview · This Year's Zakat · Payments · History, then tools and Settings.
 * "What I own" and "What I owe" (the Assets and Liabilities pages) are steps of
 * This Year's Zakat, so they highlight it rather than having items of their own.
 */
interface Item extends NavItem {
    /** Other paths that belong to this item. */
    also?: string[];
    /** Shorter label for the phone tab bar. */
    short?: string;
}

const mainItems: Item[] = [
    { href: '/dashboard', label: 'Overview', icon: LayoutDashboard },
    {
        href: '/dashboard/zakat',
        label: "This Year's Zakat",
        short: 'Zakat',
        icon: ListChecks,
        also: ['/dashboard/assets', '/dashboard/liabilities'],
    },
    { href: '/dashboard/donations', label: 'Payments', icon: HandCoins },
    { href: '/dashboard/history', label: 'History', icon: History },
];

const toolItems: Item[] = [
    { href: '/dashboard/interest', label: 'Interest', icon: Percent },
    { href: '/dashboard/import', label: 'Import', icon: Upload },
];

/** Phone tab bar (brand §12): Overview · Assets · Payments · History · More. */
const tabItems: Item[] = [
    mainItems[0],
    { href: '/dashboard/assets', label: 'Assets', icon: Wallet, also: ['/dashboard/liabilities'] },
    mainItems[2],
    mainItems[3],
];

// Companion apps (Wasiyyah, V2) appear just above Settings when their flag is on.
const bottomItems: Item[] = withModuleNavItems([{ href: '/dashboard/settings', label: 'Settings', icon: Settings }]);

const noopSubscribe = () => () => {};

function isActive(pathname: string | null, item: Item): boolean {
    if (!pathname) return false;
    if (item.href === '/dashboard') return pathname === '/dashboard';
    return [item.href, ...(item.also ?? [])].some((h) => pathname === h || pathname.startsWith(`${h}/`));
}

function NavLink({ item, pathname, onClick }: { item: Item; pathname: string | null; onClick?: () => void }) {
    const active = isActive(pathname, item);
    const Icon = item.icon;
    return (
        <Link
            href={item.href}
            {...(item.external ? { target: '_blank', rel: 'noopener noreferrer' } : {})}
            onClick={onClick}
            aria-current={active ? 'page' : undefined}
            className={cn(
                'flex h-10 items-center gap-3 px-3 rounded-[10px] text-sm font-medium transition-colors duration-[var(--duration-fast)]',
                active ? 'bg-sidebar-accent text-sidebar-accent-foreground font-semibold' : 'text-muted-foreground hover:bg-accent hover:text-foreground'
            )}
        >
            <Icon size={18} strokeWidth={1.75} className={active ? 'text-primary' : 'text-muted-foreground'} />
            {item.label}
        </Link>
    );
}

export default function Sidebar() {
    const pathname = usePathname();
    const { data: session } = useSession();
    const [moreOpen, setMoreOpen] = useState(false);
    // True only in the browser, so the theme button doesn't flash a wrong icon on the server render.
    const mounted = useSyncExternalStore(noopSubscribe, () => true, () => false);
    const { theme, setTheme } = useTheme();

    const close = () => setMoreOpen(false);

    const panel = (
        <div className="flex flex-col h-full">
            <div className="px-5 py-5 border-b border-sidebar-border">
                <div className="flex items-center justify-between gap-2">
                    <Link href="/dashboard" className="min-w-0" aria-label={`${BRAND.name} home`}>
                        <Logo size={26} variant="lockup" />
                    </Link>
                    {mounted && (
                        <button
                            onClick={() => setTheme(theme === 'dark' ? 'light' : 'dark')}
                            className="p-2 rounded-lg text-muted-foreground hover:bg-secondary hover:text-foreground transition-colors shrink-0"
                            title={`Switch to ${theme === 'dark' ? 'light' : 'dark'} mode`}
                        >
                            {theme === 'dark' ? <Sun size={18} /> : <Moon size={18} />}
                        </button>
                    )}
                </div>
            </div>

            <PersonSwitcher />

            <nav className="flex-1 px-3 py-5 overflow-y-auto" aria-label="Main menu">
                <div className="space-y-1">
                    {mainItems.map((item) => (
                        <NavLink key={item.href} item={item} pathname={pathname} onClick={close} />
                    ))}
                </div>
                <p className="px-3 mt-6 mb-2 text-[11px] font-semibold uppercase tracking-wider text-muted-foreground/70">
                    Tools
                </p>
                <div className="space-y-1">
                    {toolItems.map((item) => (
                        <NavLink key={item.href} item={item} pathname={pathname} onClick={close} />
                    ))}
                </div>
                <div className="mt-6 pt-4 border-t border-border/50 space-y-1">
                    {bottomItems.map((item) => (
                        <NavLink key={item.href} item={item} pathname={pathname} onClick={close} />
                    ))}
                </div>
            </nav>

            <SyncStatus />

            <div className="p-3 mx-3 mb-3 rounded-xl bg-muted/60 border border-border">
                <div className="flex items-center gap-3">
                    {session?.user?.image ? (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img src={session.user.image} alt="" className="w-9 h-9 rounded-full ring-2 ring-background" />
                    ) : (
                        <div className="w-9 h-9 rounded-full bg-primary/20 text-primary flex items-center justify-center font-bold text-sm">
                            {session?.user?.name?.charAt(0) || 'U'}
                        </div>
                    )}
                    <div className="flex-1 min-w-0">
                        <p className="text-sm font-medium text-foreground truncate">{session?.user?.name || 'User'}</p>
                        <p className="text-xs text-muted-foreground truncate">{session?.user?.email}</p>
                    </div>
                    <button
                        onClick={() => {
                            // Clear in-memory data before leaving.
                            useZakatStore.getState().reset();
                            signOut({ callbackUrl: '/' });
                        }}
                        className="p-2 rounded-lg hover:bg-destructive/10 text-muted-foreground hover:text-destructive transition-colors shrink-0"
                        title="Sign out"
                    >
                        <LogOut size={16} />
                    </button>
                </div>
            </div>
        </div>
    );

    return (
        <>
            {/* Desktop: fixed side panel */}
            <aside className="hidden lg:block fixed left-0 top-0 h-full w-60 bg-sidebar border-r border-sidebar-border z-40">
                {panel}
            </aside>

            {/* Phone: the same panel as a sheet, opened from "More" */}
            {moreOpen && (
                <div className="lg:hidden fixed inset-0 z-50" role="dialog" aria-modal="true" aria-label="Menu">
                    <div className="absolute inset-0 bg-background/80 backdrop-blur-sm" onClick={close} />
                    <aside className="absolute left-0 top-0 h-full w-[85%] max-w-80 bg-sidebar border-r border-border shadow-overlay">
                        <button
                            onClick={close}
                            className="absolute top-4 right-4 z-10 p-2 rounded-lg text-muted-foreground hover:bg-secondary"
                            aria-label="Close menu"
                        >
                            <X size={18} />
                        </button>
                        {panel}
                    </aside>
                </div>
            )}

            {/* Phone: bottom tabs for the four main places, plus More */}
            <nav
                aria-label="Main tabs"
                className="lg:hidden fixed bottom-0 inset-x-0 z-40 border-t border-border bg-card/95 backdrop-blur pb-[env(safe-area-inset-bottom)]"
            >
                <div className="grid grid-cols-5">
                    {tabItems.map((item) => {
                        const active = isActive(pathname, item);
                        const Icon = item.icon;
                        return (
                            <Link
                                key={item.href}
                                href={item.href}
                                aria-current={active ? 'page' : undefined}
                                className={cn(
                                    'flex min-h-14 flex-col items-center justify-center gap-1 py-2 text-[11px] font-semibold transition-colors duration-[var(--duration-fast)]',
                                    active ? 'text-primary' : 'text-muted-foreground'
                                )}
                            >
                                <Icon size={20} strokeWidth={1.75} />
                                <span className="truncate max-w-full px-1">{item.short ?? item.label}</span>
                            </Link>
                        );
                    })}
                    <button
                        onClick={() => setMoreOpen(true)}
                        aria-haspopup="dialog"
                        aria-expanded={moreOpen}
                        className={cn(
                            'flex min-h-14 flex-col items-center justify-center gap-1 py-2 text-[11px] font-semibold',
                            !tabItems.some((t) => isActive(pathname, t)) ? 'text-primary' : 'text-muted-foreground'
                        )}
                    >
                        <MoreHorizontal size={20} strokeWidth={1.75} />
                        More
                    </button>
                </div>
            </nav>
        </>
    );
}
