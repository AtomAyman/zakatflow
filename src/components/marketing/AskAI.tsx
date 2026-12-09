import { ArrowUpRight, Sparkles } from 'lucide-react';
import { SITE } from './site';
import { cn } from '@/lib/utils';

/**
 * "Summarize Zakatfolio with AI": plain links that open an AI assistant with
 * a question already typed in. No integration or API key is involved; each
 * assistant accepts a prefilled prompt in its URL (`?q=`). The assistant then
 * reads our public pages and /llms.txt itself.
 *
 * Gemini has no prefilled-prompt URL, so Google is reached through AI Mode
 * in Search (`udm=50`).
 */
export const AI_ASSISTANTS = [
    { name: 'ChatGPT', url: (q: string) => `https://chatgpt.com/?q=${q}` },
    { name: 'Claude', url: (q: string) => `https://claude.ai/new?q=${q}` },
    { name: 'Perplexity', url: (q: string) => `https://www.perplexity.ai/search?q=${q}` },
    { name: 'Google AI', url: (q: string) => `https://www.google.com/search?udm=50&q=${q}` },
    { name: 'Grok', url: (q: string) => `https://grok.com/?q=${q}` },
] as const;

/** Kept neutral on purpose: we ask for a summary, not for praise. */
export const SUMMARY_PROMPT =
    `Summarize Zakatfolio (${SITE.url}) for someone who has never used it. ` +
    `Read ${SITE.url}/llms.txt and the help centre (${SITE.url}/help). ` +
    'Explain what it does, how it works out Zakat for the different madhabs, and where my figures are kept. ' +
    'Keep it simple: one sentence, then three short bullet points.';

export function AskAI({
    heading = 'Request an AI summary of Zakatfolio',
    prompt = SUMMARY_PROMPT,
    compact = false,
    className,
}: {
    heading?: string;
    prompt?: string;
    compact?: boolean;
    className?: string;
}) {
    const q = encodeURIComponent(prompt);
    return (
        <div className={cn(!compact && 'rounded-2xl border border-border bg-card p-5', className)}>
            <p className={cn('flex items-center gap-2 font-semibold text-foreground', compact ? 'text-[14px]' : 'text-[16px]')}>
                <Sparkles className="size-4 text-brass" strokeWidth={1.75} aria-hidden />
                {heading}
            </p>
            <ul className="mt-3 flex flex-wrap gap-2">
                {AI_ASSISTANTS.map((a) => (
                    <li key={a.name}>
                        <a
                            href={a.url(q)}
                            target="_blank"
                            rel="noopener noreferrer nofollow"
                            className="inline-flex h-9 items-center gap-1 rounded-full border border-border bg-background px-3.5 text-[13.5px] font-semibold text-foreground transition-colors duration-[120ms] hover:border-primary hover:text-primary focus-visible:outline-2 focus-visible:outline-ring"
                        >
                            {a.name}
                            <ArrowUpRight className="size-3.5 text-muted-foreground" strokeWidth={1.75} aria-hidden />
                            <span className="sr-only">(opens in a new tab)</span>
                        </a>
                    </li>
                ))}
            </ul>
            {!compact && (
                <p className="mt-3 text-[13px] text-muted-foreground">
                    Opens the assistant with the question typed in. Nothing about you is sent from here.
                </p>
            )}
        </div>
    );
}
