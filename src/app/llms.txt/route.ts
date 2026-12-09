import { llmsTxt } from '@/lib/llms';

export const dynamic = 'force-static';

/** Plain-text briefing for AI assistants (https://llmstxt.org). */
export function GET() {
    return new Response(llmsTxt(), {
        headers: { 'Content-Type': 'text/plain; charset=utf-8', 'Cache-Control': 'public, max-age=3600, s-maxage=86400' },
    });
}
