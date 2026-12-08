import type { ReactNode } from 'react';
import { FileWarning } from 'lucide-react';
import { Eyebrow } from './base';
import { cn } from '@/lib/utils';

export interface DocSection {
    h: string;
    body: ReactNode;
}

export const slug = (h: string) =>
    h
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/(^-|-$)/g, '');

/** A long document (legal pages, guides): readable column, sections and an "On this page" list. */
export function DocPage({
    eyebrow,
    title,
    lead,
    updated,
    draft,
    intro,
    sections,
}: {
    eyebrow: string;
    title: ReactNode;
    lead?: ReactNode;
    updated?: string;
    draft?: boolean;
    intro?: ReactNode;
    sections: DocSection[];
}) {
    return (
        <article className="mx-auto grid max-w-[1200px] gap-12 px-4 pb-24 pt-12 sm:px-6 sm:pt-16 lg:grid-cols-[minmax(0,65ch)_1fr]">
            <div className="min-w-0 max-w-[65ch]">
                <Eyebrow>{eyebrow}</Eyebrow>
                <h1 className="mt-3 font-display text-[2.75rem] leading-[1.05] text-foreground sm:text-[3.5rem] text-balance">{title}</h1>
                {lead && <p className="mt-5 text-[17px] leading-[1.65] text-muted-foreground">{lead}</p>}
                {updated && <p className="mt-3 text-[14px] text-muted-foreground">Last updated {updated}</p>}
                {draft && (
                    <div role="note" className="mt-8 flex gap-3 rounded-xl border border-warning bg-brass-soft px-4 py-3 text-[14.5px] text-foreground">
                        <FileWarning className="mt-0.5 size-5 shrink-0 text-warning" strokeWidth={1.75} aria-hidden />
                        <p>
                            <span className="font-semibold">Draft for legal review.</span> This describes how Zakatfolio works today. It has not yet
                            been reviewed by a lawyer, and items marked &ldquo;to be confirmed&rdquo; will be filled in before launch.
                        </p>
                    </div>
                )}
                {intro}
                {sections.map((s) => (
                    <section key={s.h} id={slug(s.h)} className="mt-10 scroll-mt-24">
                        <h2 className="font-display text-h2 text-foreground">{s.h}</h2>
                        <div className="doc-body mt-3 grid gap-3 text-[16px] leading-[1.7] text-muted-foreground">{s.body}</div>
                    </section>
                ))}
            </div>
            <aside className="hidden lg:block">
                <nav aria-label="On this page" className="sticky top-28 ml-auto max-h-[calc(100vh-8rem)] w-64 overflow-y-auto rounded-2xl border border-border bg-card p-5">
                    <p className="text-label font-semibold uppercase text-muted-foreground">On this page</p>
                    <ul className="mt-3 grid gap-1">
                        {sections.map((s) => (
                            <li key={s.h}>
                                <a
                                    href={`#${slug(s.h)}`}
                                    className="block rounded-md py-1 text-[14.5px] text-foreground hover:text-primary focus-visible:outline-2 focus-visible:outline-ring"
                                >
                                    {s.h}
                                </a>
                            </li>
                        ))}
                    </ul>
                </nav>
            </aside>
        </article>
    );
}

/** A bulleted list in document style. */
export function Bullets({ items, className }: { items: ReactNode[]; className?: string }) {
    return (
        <ul className={cn('grid gap-2', className)}>
            {items.map((it, i) => (
                <li key={i} className="flex gap-3">
                    <span className="mt-[0.7em] size-1.5 shrink-0 rounded-full bg-brass" aria-hidden />
                    <span>{it}</span>
                </li>
            ))}
        </ul>
    );
}

/** A value that must be filled in before launch. */
export function ToBeConfirmed({ what }: { what: string }) {
    return (
        <span className="rounded bg-brass-soft px-1.5 py-0.5 text-[0.92em] font-medium text-brass-ink">
            {what}: to be confirmed
        </span>
    );
}

export const A = ({ href, children }: { href: string; children: ReactNode }) => (
    <a href={href} className="font-semibold text-primary underline-offset-4 hover:underline">
        {children}
    </a>
);
