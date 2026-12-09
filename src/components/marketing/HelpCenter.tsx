'use client';

import Link from 'next/link';
import { useId, useMemo, useState } from 'react';
import { ArrowRight, Plus, Search } from 'lucide-react';
import type { HelpTopic } from './help-articles';

/** Help topics with a search box that filters questions and answers as you type. */
export function HelpCenter({ topics }: { topics: HelpTopic[] }) {
    const id = useId();
    const [q, setQ] = useState('');
    const words = q.trim().toLowerCase().split(/\s+/).filter(Boolean);

    const filtered = useMemo(
        () =>
            topics
                .map((t) => ({
                    ...t,
                    articles: t.articles.filter((a) => {
                        if (!words.length) return true;
                        const text = `${a.q} ${a.a.join(' ')} ${t.title}`.toLowerCase();
                        return words.every((w) => text.includes(w));
                    }),
                }))
                .filter((t) => t.articles.length),
        // eslint-disable-next-line react-hooks/exhaustive-deps
        [topics, q]
    );
    const count = filtered.reduce((n, t) => n + t.articles.length, 0);

    return (
        <div>
            <div className="relative max-w-[560px]">
                <label htmlFor={`${id}-q`} className="sr-only">
                    Search help
                </label>
                <Search className="pointer-events-none absolute left-4 top-1/2 size-5 -translate-y-1/2 text-muted-foreground" strokeWidth={1.75} aria-hidden />
                <input
                    id={`${id}-q`}
                    type="search"
                    value={q}
                    onChange={(e) => setQ(e.target.value)}
                    placeholder="Search, e.g. jewellery, nisab, delete"
                    className="h-12 w-full rounded-xl border border-input bg-card pl-12 pr-4 text-[16px] text-foreground placeholder:text-muted-foreground focus:border-primary focus:outline-none focus:ring-[3px] focus:ring-primary/20"
                    aria-describedby={`${id}-count`}
                />
            </div>
            <p id={`${id}-count`} className="mt-2 text-[13px] text-muted-foreground" aria-live="polite">
                {words.length ? `${count} ${count === 1 ? 'answer' : 'answers'} found` : ' '}
            </p>

            {!words.length && (
                <ul className="mt-6 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                    {topics.map((t) => (
                        <li key={t.id}>
                            <a
                                href={`#${t.id}`}
                                className="group flex h-full flex-col rounded-2xl border border-border bg-card p-5 transition-colors duration-[120ms] hover:border-primary focus-visible:outline-2 focus-visible:outline-ring"
                            >
                                <span className="text-[17px] font-semibold text-foreground">{t.title}</span>
                                <span className="mt-1 text-[14px] text-muted-foreground">{t.blurb}</span>
                                <span className="mt-3 text-[13px] font-medium text-primary">
                                    {t.articles.length} articles
                                </span>
                            </a>
                        </li>
                    ))}
                </ul>
            )}

            {count === 0 && (
                <div className="mt-6 rounded-2xl border border-dashed border-input p-8 text-center">
                    <p className="text-[16px] font-semibold text-foreground">No answers match &ldquo;{q.trim()}&rdquo;</p>
                    <p className="mt-1 text-[14px] text-muted-foreground">Try a shorter word, or ask us directly.</p>
                    <Link href="/contact" className="mt-4 inline-flex items-center gap-1.5 text-[15px] font-semibold text-primary hover:underline underline-offset-4">
                        Contact us <ArrowRight className="size-4" strokeWidth={1.75} aria-hidden />
                    </Link>
                </div>
            )}

            <div className="mt-12 grid gap-12">
                {filtered.map((t) => (
                    <section key={t.id} id={t.id} aria-labelledby={`${t.id}-h`} className="scroll-mt-24">
                        <h2 id={`${t.id}-h`} className="font-display text-h2 text-foreground">
                            {t.title}
                        </h2>
                        <div className="mt-4 divide-y divide-border border-y border-border">
                            {t.articles.map((a) => (
                                <details key={a.id} id={a.id} className="mk-faq group scroll-mt-24" open={words.length > 0}>
                                    <summary className="flex min-h-14 cursor-pointer items-center justify-between gap-4 rounded-sm py-4 text-left text-[17px] font-semibold text-foreground">
                                        {a.q}
                                        <Plus className="mk-faq-icon size-5 shrink-0 text-muted-foreground transition-transform duration-200" strokeWidth={1.75} aria-hidden />
                                    </summary>
                                    <div className="grid max-w-[65ch] gap-3 pb-5 text-[15.5px] leading-relaxed text-muted-foreground">
                                        {a.a.map((p) => (
                                            <p key={p}>{p}</p>
                                        ))}
                                        <Link href={`/help/${a.id}`} className="w-fit text-[14px] text-muted-foreground underline underline-offset-4 hover:text-primary">
                                            Open this answer on its own page
                                        </Link>
                                        {a.links?.map((l) => (
                                            <Link key={l.href} href={l.href} className="inline-flex w-fit items-center gap-1.5 font-semibold text-primary hover:underline underline-offset-4">
                                                {l.label} <ArrowRight className="size-4" strokeWidth={1.75} aria-hidden />
                                            </Link>
                                        ))}
                                    </div>
                                </details>
                            ))}
                        </div>
                    </section>
                ))}
            </div>
        </div>
    );
}
