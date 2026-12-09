import Link from 'next/link';
import Logo from '@/components/Logo';
import { BRAND } from '@/lib/brand';
import { AskAI } from './AskAI';

const COLS = [
    {
        title: 'Product',
        links: [
            { href: '/try', label: 'Try it without signing up' },
            { href: '/#demo', label: 'See it work' },
            { href: '/how-it-works', label: 'How it works' },
            { href: '/help', label: 'Help' },
        ],
    },
    {
        title: 'Zakat',
        links: [
            { href: '/#madhabs', label: 'Madhabs and sources' },
            { href: '/#hawl', label: 'Your Zakat date' },
            { href: '/#faq', label: 'Questions' },
        ],
    },
    {
        title: 'Company',
        links: [
            { href: '/about', label: 'About' },
            { href: '/newsroom', label: 'Newsroom' },
            { href: '/security', label: 'Security' },
            { href: '/contact', label: 'Contact' },
        ],
    },
    {
        title: 'Legal',
        links: [
            { href: '/privacy', label: 'Privacy policy' },
            { href: '/terms', label: 'Terms of service' },
            { href: '/cookies', label: 'Cookie policy' },
        ],
    },
];

export function SiteFooter() {
    return (
        <footer className="mk-site border-t border-border bg-card">
            <div className="mx-auto grid max-w-[1200px] gap-10 px-4 py-14 sm:px-6 lg:grid-cols-[1fr_2fr]">
                <div>
                    <Logo variant="lockup" size={32} />
                    <p className="mt-5 font-display text-[1.75rem] leading-tight text-foreground">
                        Zakat, made <em className="text-primary">clear.</em>
                    </p>
                    <p className="mt-2 max-w-[38ch] text-[15px] text-muted-foreground">{BRAND.promise}</p>
                    <AskAI compact className="mt-8" />
                </div>
                <div className="grid grid-cols-2 gap-8 sm:grid-cols-4">
                    {COLS.map((c) => (
                        <div key={c.title}>
                            <p className="text-label font-semibold uppercase text-muted-foreground">{c.title}</p>
                            <ul className="mt-3 space-y-1">
                                {c.links.map((l) => (
                                    <li key={l.href}>
                                        <Link
                                            href={l.href}
                                            className="inline-flex min-h-9 items-center rounded-sm text-[15px] text-foreground hover:text-primary transition-colors duration-[120ms] focus-visible:outline-2 focus-visible:outline-ring"
                                        >
                                            {l.label}
                                        </Link>
                                    </li>
                                ))}
                            </ul>
                        </div>
                    ))}
                </div>
            </div>
            <div className="border-t border-border">
                <div className="mx-auto flex max-w-[1200px] flex-col gap-2 px-4 py-6 text-[13px] text-muted-foreground sm:flex-row sm:items-center sm:justify-between sm:px-6">
                    <p>
                        © {new Date().getFullYear()} {BRAND.name} · {BRAND.descriptor}
                    </p>
                    <p>Guidance, not a fatwa. For your own situation, ask a scholar you trust.</p>
                </div>
            </div>
        </footer>
    );
}
