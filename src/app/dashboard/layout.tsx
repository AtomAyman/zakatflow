'use client';

import { signIn, useSession } from 'next-auth/react';
import { usePathname, useRouter } from 'next/navigation';
import { useEffect } from 'react';
import Sidebar from '@/components/Sidebar';
import Logo from '@/components/Logo';
import SyncBanner from '@/components/SyncBanner';
import SetupPrompt from '@/components/flow/SetupPrompt';
import { useZakatStore } from '@/lib/store';
import { SETUP_DEFERRED_KEY, setupRoute } from '@/lib/onboarding';

export default function DashboardLayout({
    children,
}: {
    children: React.ReactNode;
}) {
    const { data: session, status } = useSession();
    const router = useRouter();
    const loadStatus = useZakatStore((s) => s.loadStatus);
    const loadError = useZakatStore((s) => s.loadError);
    const syncStatus = useZakatStore((s) => s.syncStatus);
    const loadData = useZakatStore((s) => s.loadData);
    const pathname = usePathname();
    // New users go through setup first; people with data are never forced through it.
    const route = useZakatStore((s) =>
        s.loadStatus === 'ready'
            ? setupRoute(
                  s.settings,
                  s.assets.length + s.liabilities.length + s.donations.length + s.history.length > 0
              )
            : 'none'
    );
    const onSetup = pathname === '/dashboard/setup';

    useEffect(() => {
        if (route !== 'wizard' || onSetup) return;
        // "Save and finish later" lets a new user look around for the rest of this visit.
        let deferred = false;
        try {
            deferred = window.sessionStorage.getItem(SETUP_DEFERRED_KEY) === '1';
        } catch {}
        if (!deferred) router.replace('/dashboard/setup');
    }, [route, onSetup, router]);
    const activeFileId = useZakatStore((s) => s.activeFileId);
    const person = useZakatStore((s) => s.person);
    const switchPerson = useZakatStore((s) => s.switchPerson);

    useEffect(() => {
        if (status === 'unauthenticated') {
            router.push('/');
        }
    }, [status, router]);

    // Load the user's spreadsheet once per visit.
    useEffect(() => {
        if (status === 'authenticated' && loadStatus === 'idle') {
            loadData();
        }
    }, [status, loadStatus, loadData]);

    // A Google refresh failure is reported on the session itself.
    useEffect(() => {
        if (session?.error === 'RefreshAccessTokenError') {
            useZakatStore.setState({
                syncStatus: 'reauth',
                syncError: 'Your Google connection has expired. Please reconnect.',
            });
        }
    }, [session?.error]);

    // Warn before closing the tab while changes are still being saved.
    useEffect(() => {
        const handler = (e: BeforeUnloadEvent) => {
            const { pendingChanges, syncStatus: s } = useZakatStore.getState();
            if (pendingChanges > 0 || s === 'saving') {
                e.preventDefault();
            }
        };
        window.addEventListener('beforeunload', handler);
        return () => window.removeEventListener('beforeunload', handler);
    }, []);

    if (status === 'loading' || loadStatus === 'idle' || loadStatus === 'loading') {
        return (
            <div className="min-h-screen flex items-center justify-center bg-background">
                <div className="text-center">
                    <div className="animate-pulse flex justify-center mb-4">
                        <Logo size={56} />
                    </div>
                    <p className="text-sm font-medium text-muted-foreground">
                        {loadStatus === 'loading' ? (activeFileId ? 'Opening their spreadsheet…' : 'Opening your spreadsheet…') : 'Loading…'}
                    </p>
                </div>
            </div>
        );
    }

    if (loadStatus === 'error') {
        const reauth = syncStatus === 'reauth';
        return (
            <div className="min-h-screen flex items-center justify-center bg-background p-6">
                <div className="max-w-sm text-center space-y-4">
                    <div className="flex justify-center">
                        <Logo size={48} />
                    </div>
                    <h1 className="text-lg font-semibold text-foreground">
                        {reauth ? 'Reconnect your Google account' : "We couldn't open your spreadsheet"}
                    </h1>
                    <p className="text-sm text-muted-foreground">{loadError}</p>
                    <button
                        onClick={() => (reauth ? signIn('google', { callbackUrl: '/dashboard' }) : loadData())}
                        className="px-5 py-2.5 rounded-xl font-semibold text-sm bg-primary hover:bg-primary/90 text-primary-foreground"
                    >
                        {reauth ? 'Reconnect Google' : 'Try again'}
                    </button>
                    {activeFileId && !reauth && (
                        <button onClick={() => switchPerson(null)} className="block mx-auto text-sm text-primary hover:underline">
                            Back to my Zakat
                        </button>
                    )}
                </div>
            </div>
        );
    }

    // The setup wizard is full screen, without the menu.
    if (onSetup) {
        return (
            <div className="min-h-screen bg-surface">
                <SyncBanner />
                {children}
            </div>
        );
    }

    return (
        <div className="min-h-screen bg-surface">
            <Sidebar />
            <main className="lg:ml-60 min-h-screen">
                <SyncBanner />
                {activeFileId && person && (
                    <div className="mx-4 sm:mx-6 lg:mx-8 mt-4 lg:mt-6 rounded-xl border border-primary/30 bg-primary/10 px-4 py-2.5 text-sm text-foreground flex items-center justify-between gap-3 flex-wrap">
                        <span>
                            Viewing <strong>{person.name}</strong>&rsquo;s Zakat
                            {person.canEdit ? '. Changes save to their sheet.' : ' (view only: changes aren’t saved).'}
                        </span>
                        <button onClick={() => switchPerson(null)} className="text-xs font-semibold underline">Back to my Zakat</button>
                    </div>
                )}
                {/* Bottom padding leaves room for the phone tab bar. */}
                <div className="p-4 sm:p-6 lg:p-8 pb-28 lg:pb-8">
                    {(route === 'prompt' || route === 'wizard') && !onSetup && <SetupPrompt />}
                    {children}
                </div>
            </main>
        </div>
    );
}
