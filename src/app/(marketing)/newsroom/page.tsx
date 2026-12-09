import type { Metadata } from 'next';
import { Download } from 'lucide-react';
import Logo from '@/components/Logo';
import { BRAND } from '@/lib/brand';
import { Eyebrow } from '@/components/marketing/base';
import { SITE, mailto } from '@/components/marketing/site';

export const metadata: Metadata = {
    title: 'Newsroom',
    description: `News, facts and a press kit for ${BRAND.name}, the Zakat calculator and tracker.`,
    alternates: { canonical: '/newsroom' },
};

const NEWS = [
    {
        date: 'December 2026',
        title: 'ZakatFlow is now Zakatfolio',
        body: 'A new name and identity for the same promise: Zakat worked out clearly, with your numbers kept in your own spreadsheet. A folio is a page of a ledger, where an honest account is written down.',
    },
];

const FACTS: [string, string][] = [
    ['Name', `${BRAND.name} (one word, capital Z only)`],
    ['Say it', 'zuh-KAAT-foh-lee-oh'],
    ['What it is', BRAND.descriptor],
    ['Tagline', BRAND.tagline],
    ['Promise', BRAND.promise],
    ['Madhabs', 'Hanafi, Shafi’i, Maliki and Hanbali'],
    ['Price', 'Free to work out your Zakat'],
    ['Website', SITE.url.replace(/^https?:\/\//, '')],
];

/** Fixed brand surfaces, so each logo is previewed on the background it was made for in either theme. */
const SURFACE = { light: '#F4F7F7', dark: '#0B1718', teal: '#0E6A66' } as const;

type Asset = {
    label: string;
    note: string;
    surface: keyof typeof SURFACE;
    preview: string;
    /** Each download: format label, file path and size note. PNGs have transparent backgrounds. */
    files: { kind: 'SVG' | 'PNG'; href: string; size?: string }[];
};

const ASSETS: Asset[] = [
    {
        label: 'Logo, for light backgrounds',
        note: 'Full colour',
        surface: 'light',
        preview: '/brand/zakatfolio-lockup.svg',
        files: [
            { kind: 'SVG', href: '/brand/zakatfolio-lockup.svg' },
            { kind: 'PNG', href: '/brand/zakatfolio-lockup.png', size: '2400 px wide' },
        ],
    },
    {
        label: 'Logo, for dark backgrounds',
        note: 'Full colour, light text',
        surface: 'dark',
        preview: '/brand/zakatfolio-lockup-reverse.svg',
        files: [
            { kind: 'SVG', href: '/brand/zakatfolio-lockup-reverse.svg' },
            { kind: 'PNG', href: '/brand/zakatfolio-lockup-reverse.png', size: '2400 px wide' },
        ],
    },
    {
        label: 'Logo, white',
        note: 'For photos and coloured backgrounds',
        surface: 'teal',
        preview: '/brand/zakatfolio-lockup-white.svg',
        files: [
            { kind: 'SVG', href: '/brand/zakatfolio-lockup-white.svg' },
            { kind: 'PNG', href: '/brand/zakatfolio-lockup-white.png', size: '2400 px wide' },
        ],
    },
    {
        label: 'Logo, one colour',
        note: 'Ink, for single-colour print',
        surface: 'light',
        preview: '/brand/zakatfolio-lockup-mono.svg',
        files: [
            { kind: 'SVG', href: '/brand/zakatfolio-lockup-mono.svg' },
            { kind: 'PNG', href: '/brand/zakatfolio-lockup-mono.png', size: '2400 px wide' },
        ],
    },
    {
        label: 'The Z tile on its own',
        note: 'Full colour',
        surface: 'light',
        preview: '/brand/zakatfolio-mark.svg',
        files: [
            { kind: 'SVG', href: '/brand/zakatfolio-mark.svg' },
            { kind: 'PNG', href: '/brand/zakatfolio-mark.png', size: '1024 px' },
        ],
    },
    {
        label: 'The Z tile, white',
        note: 'For photos and coloured backgrounds',
        surface: 'teal',
        preview: '/brand/zakatfolio-mark-white.svg',
        files: [
            { kind: 'SVG', href: '/brand/zakatfolio-mark-white.svg' },
            { kind: 'PNG', href: '/brand/zakatfolio-mark-white.png', size: '1024 px' },
        ],
    },
    {
        label: 'App icon',
        note: 'Square; app stores round the corners',
        surface: 'light',
        preview: '/brand/zakatfolio-app-icon-512.png',
        files: [
            { kind: 'SVG', href: '/brand/zakatfolio-app-icon.svg' },
            { kind: 'PNG', href: '/brand/zakatfolio-app-icon-1024.png', size: '1024 px' },
        ],
    },
    {
        label: 'Social image',
        note: 'For link previews and articles',
        surface: 'light',
        preview: '/opengraph-image.png',
        files: [{ kind: 'PNG', href: '/opengraph-image.png', size: '1200 × 630' }],
    },
];

const BOILERPLATE = `${BRAND.name} is a Zakat calculator and tracker. It works out what a person owes across cash, gold and silver, investments, retirement accounts and crypto, following the madhab they choose, and shows its working line by line. Users' figures are kept in a spreadsheet in their own Google Drive: ${BRAND.name} doesn't link to bank accounts and keeps no database of users' finances.`;

export default function NewsroomPage() {
    return (
        <div className="mx-auto max-w-[1200px] px-4 pb-24 pt-12 sm:px-6 sm:pt-16">
            <div className="max-w-[65ch]">
                <Eyebrow>Newsroom</Eyebrow>
                <h1 className="mt-3 font-display text-[2.75rem] leading-[1.05] text-foreground sm:text-[3.5rem]">
                    News and <em className="text-primary">press kit.</em>
                </h1>
                <p className="mt-5 text-[17px] leading-[1.65] text-muted-foreground">
                    For press enquiries, email{' '}
                    <a href={mailto('Press enquiry')} className="font-semibold text-primary underline-offset-4 hover:underline">
                        {SITE.email}
                    </a>
                    .
                </p>
            </div>

            <section aria-labelledby="news" className="mt-14">
                <h2 id="news" className="font-display text-h2 text-foreground">
                    Announcements
                </h2>
                <ul className="mt-5 grid gap-4">
                    {NEWS.map((n) => (
                        <li key={n.title} className="rounded-2xl border border-border bg-card p-6">
                            <p className="text-label font-semibold uppercase text-brass-ink">{n.date}</p>
                            <h3 className="mt-2 font-display text-[1.75rem] leading-tight text-foreground">{n.title}</h3>
                            <p className="mt-2 max-w-[65ch] text-[15.5px] leading-relaxed text-muted-foreground">{n.body}</p>
                        </li>
                    ))}
                </ul>
            </section>

            <section aria-labelledby="facts" className="mt-16 grid gap-8 lg:grid-cols-2 lg:gap-14">
                <div>
                    <h2 id="facts" className="font-display text-h2 text-foreground">
                        Quick facts
                    </h2>
                    <dl className="mt-5 divide-y divide-border border-y border-border">
                        {FACTS.map(([k, v]) => (
                            <div key={k} className="grid grid-cols-[120px_1fr] gap-4 py-3 text-[15px]">
                                <dt className="text-muted-foreground">{k}</dt>
                                <dd className="text-foreground">{v}</dd>
                            </div>
                        ))}
                    </dl>
                </div>
                <div>
                    <h2 className="font-display text-h2 text-foreground">About {BRAND.name}</h2>
                    <p className="mt-2 text-[14px] text-muted-foreground">A short description you are welcome to use.</p>
                    <blockquote className="mt-5 rounded-2xl border border-border bg-card p-6 text-[15.5px] leading-relaxed text-foreground">{BOILERPLATE}</blockquote>
                </div>
            </section>

            <section aria-labelledby="kit" className="mt-16">
                <h2 id="kit" className="font-display text-h2 text-foreground">
                    Logos and images
                </h2>
                <p className="mt-2 max-w-[65ch] text-[15px] text-muted-foreground">
                    Please don&rsquo;t recolour, stretch, rotate or redraw the logo, or add effects to it. Leave space around it of at least a quarter
                    of the tile&rsquo;s height. Use SVG wherever you can; the PNGs have transparent backgrounds and are large enough for print.
                </p>
                <ul className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                    {ASSETS.map((a) => (
                        <li key={a.label} className="flex flex-col overflow-hidden rounded-2xl border border-border bg-card">
                            <div className="flex h-36 items-center justify-center p-6" style={{ background: SURFACE[a.surface] }}>
                                {/* eslint-disable-next-line @next/next/no-img-element */}
                                <img src={a.preview} alt="" className="max-h-full max-w-full object-contain" />
                            </div>
                            <div className="flex flex-1 flex-col gap-3 border-t border-border px-4 py-3">
                                <div>
                                    <p className="text-[14.5px] font-medium text-foreground">{a.label}</p>
                                    <p className="text-[12.5px] text-muted-foreground">{a.note}</p>
                                </div>
                                <div className="mt-auto flex flex-wrap gap-2">
                                    {a.files.map((f) => (
                                        <a
                                            key={f.href}
                                            href={f.href}
                                            download
                                            className="inline-flex h-9 items-center gap-1.5 rounded-[10px] border border-border px-3 text-[13px] font-semibold text-foreground hover:bg-muted"
                                            aria-label={`Download ${a.label} as ${f.kind}${f.size ? `, ${f.size}` : ''}`}
                                        >
                                            <Download className="size-4" strokeWidth={1.75} aria-hidden />
                                            {f.kind}
                                            {f.size && <span className="font-normal text-muted-foreground">{f.size}</span>}
                                        </a>
                                    ))}
                                </div>
                            </div>
                        </li>
                    ))}
                </ul>
                <div className="mt-8 flex flex-wrap items-center gap-6 text-[14px] text-muted-foreground">
                    <span className="inline-flex items-center gap-2">
                        <span className="size-5 rounded-md" style={{ background: '#0E6A66' }} aria-hidden /> Lagoon #0E6A66
                    </span>
                    <span className="inline-flex items-center gap-2">
                        <span className="size-5 rounded-md" style={{ background: '#D8B166' }} aria-hidden /> Brass #D8B166
                    </span>
                    <span className="inline-flex items-center gap-2">
                        <span className="size-5 rounded-md border border-border" style={{ background: '#F4F7F7' }} aria-hidden /> Mist #F4F7F7
                    </span>
                    <span className="inline-flex items-center gap-2">
                        <span className="size-5 rounded-md" style={{ background: '#10292B' }} aria-hidden /> Ink #10292B
                    </span>
                    <Logo size={20} className="ml-auto hidden sm:inline-flex" />
                </div>
            </section>
        </div>
    );
}
