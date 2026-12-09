import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { ArrowLeft, ArrowRight } from 'lucide-react';
import { BRAND } from '@/lib/brand';
import { Eyebrow } from '@/components/marketing/base';
import { HELP_TOPICS, type HelpArticle, type HelpTopic } from '@/components/marketing/help-articles';
import { AskAI } from '@/components/marketing/AskAI';
import { abs, breadcrumbLd, graph, ldJson } from '@/lib/seo';

/**
 * One help answer per page, so search engines and AI assistants can link to
 * and quote a single answer. The text comes from help-articles.ts.
 */

type Params = { article: string };

function find(id: string): { topic: HelpTopic; article: HelpArticle } | null {
    for (const topic of HELP_TOPICS) {
        const article = topic.articles.find((a) => a.id === id);
        if (article) return { topic, article };
    }
    return null;
}

export const dynamicParams = false;

export function generateStaticParams(): Params[] {
    return HELP_TOPICS.flatMap((t) => t.articles.map((a) => ({ article: a.id })));
}

const clip = (s: string, n = 158) => (s.length <= n ? s : `${s.slice(0, s.lastIndexOf(' ', n - 1))}…`);

export async function generateMetadata({ params }: { params: Promise<Params> }): Promise<Metadata> {
    const found = find((await params).article);
    if (!found) return {};
    const { article } = found;
    const path = `/help/${article.id}`;
    return {
        title: article.q.replace(/[“”]/g, ''),
        description: clip(article.a.join(' ')),
        alternates: { canonical: path },
        openGraph: { title: `${article.q} · ${BRAND.name} Help`, description: clip(article.a[0]), url: path, type: 'article' },
    };
}

export default async function HelpArticlePage({ params }: { params: Promise<Params> }) {
    const found = find((await params).article);
    if (!found) notFound();
    const { topic, article } = found;
    const path = `/help/${article.id}`;
    const related = topic.articles.filter((a) => a.id !== article.id);

    const jsonLd = ldJson(
        graph(breadcrumbLd([{ name: 'Help', path: '/help' }, { name: topic.title, path: `/help#${topic.id}` }, { name: article.q, path }]), {
            '@type': 'FAQPage',
            url: abs(path),
            isPartOf: { '@id': `${abs('/')}/#website` },
            mainEntity: [{ '@type': 'Question', name: article.q, acceptedAnswer: { '@type': 'Answer', text: article.a.join(' ') } }],
        }),
    );

    return (
        <article className="mx-auto max-w-[1200px] px-4 pb-24 pt-12 sm:px-6 sm:pt-16">
            <nav aria-label="Breadcrumb" className="text-[14px] text-muted-foreground">
                <ol className="flex flex-wrap items-center gap-1.5">
                    <li>
                        <Link href="/help" className="hover:text-primary">
                            Help
                        </Link>
                    </li>
                    <li aria-hidden>/</li>
                    <li>
                        <Link href={`/help#${topic.id}`} className="hover:text-primary">
                            {topic.title}
                        </Link>
                    </li>
                </ol>
            </nav>
            <div className="mt-6 max-w-[65ch]">
                <Eyebrow>{topic.title}</Eyebrow>
                <h1 className="mt-3 font-display text-[2.5rem] leading-[1.08] text-foreground sm:text-[3rem] text-balance">{article.q}</h1>
                <div className="mt-6 grid gap-4 text-[17px] leading-[1.7] text-muted-foreground">
                    {article.a.map((p) => (
                        <p key={p}>{p}</p>
                    ))}
                </div>
                {article.links && (
                    <div className="mt-6 flex flex-wrap gap-4">
                        {article.links.map((l) => (
                            <Link key={l.href} href={l.href} className="inline-flex items-center gap-1.5 font-semibold text-primary hover:underline underline-offset-4">
                                {l.label} <ArrowRight className="size-4" strokeWidth={1.75} aria-hidden />
                            </Link>
                        ))}
                    </div>
                )}
                <p className="mt-10 rounded-xl border border-border bg-card px-4 py-3 text-[14.5px] text-muted-foreground">
                    Guidance, not a fatwa. For anything unusual in your situation, ask a scholar you trust.
                </p>
            </div>

            {related.length > 0 && (
                <section aria-labelledby="related-h" className="mt-14 max-w-[65ch]">
                    <h2 id="related-h" className="font-display text-h2 text-foreground">
                        More in “{topic.title}”
                    </h2>
                    <ul className="mt-4 divide-y divide-border border-y border-border">
                        {related.map((a) => (
                            <li key={a.id}>
                                <Link href={`/help/${a.id}`} className="flex min-h-12 items-center justify-between gap-4 py-3 text-[16px] font-semibold text-foreground hover:text-primary">
                                    {a.q}
                                    <ArrowRight className="size-4 shrink-0 text-muted-foreground" strokeWidth={1.75} aria-hidden />
                                </Link>
                            </li>
                        ))}
                    </ul>
                </section>
            )}

            <div className="mt-14 max-w-[65ch]">
                <AskAI
                    heading="Ask an AI assistant about this answer"
                    prompt={`Read ${abs(path)} from Zakatfolio's help centre and explain it to me in plain words. Then tell me what I should check for my own situation.`}
                />
            </div>

            <Link href="/help" className="mt-12 inline-flex items-center gap-1.5 font-semibold text-primary hover:underline underline-offset-4">
                <ArrowLeft className="size-4" strokeWidth={1.75} aria-hidden /> All help topics
            </Link>
            <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLd }} />
        </article>
    );
}
