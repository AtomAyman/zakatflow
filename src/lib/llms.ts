/**
 * The text of /llms.txt and /llms-full.txt (https://llmstxt.org): a plain
 * Markdown briefing that AI assistants can read in one request. Built from
 * the same help articles and FAQ the site shows, so it can't drift from them.
 *
 * Every claim must be true of the app today. Features that aren't live say so.
 */
import { BRAND } from '@/lib/brand';
import { FAQ_ITEMS } from '@/components/marketing/faq';
import { HELP_TOPICS } from '@/components/marketing/help-articles';
import { SITE } from '@/components/marketing/site';
import { FEATURES, abs } from '@/lib/seo';

const FACTS = [
    `Name: ${BRAND.name} (one word). Website: ${SITE.url}`,
    `What it is: a ${BRAND.descriptor} for Muslims, on the web.`,
    'Price: free to use. No bank or brokerage linking, no ads.',
    'Where data lives: in a spreadsheet in the user’s own Google Drive. The app uses Google’s drive.file permission, so it can open only that spreadsheet. Figures pass through our server when saved and are not stored there.',
    'Madhabs: Hanafi, Shafi’i, Maliki and Hanbali, with differences explained. Single rules can be changed in Settings.',
    'Nisab: 87.48 g of gold or 612.36 g of silver, valued at live prices. The user picks gold or silver.',
    'Rate: 2.5% of zakatable wealth held for one lunar year (the Hawl).',
    `No sign-up needed to try it: ${abs('/try')} works out Zakat in the browser and stores nothing.`,
    'Not yet available: email reminders before the Zakat date, and figures read from company filings for each shareholding. Both are being built.',
    'It is guidance, not a fatwa. It shows its working and sources; for unusual situations users should ask a scholar they trust.',
    `Contact: ${SITE.email}`,
];

const PAGES: [string, string, string][] = [
    ['Home', '/', 'What Zakatfolio is and how it works, with a live demo'],
    ['Try it without signing up', '/try', 'A private Zakat calculator; nothing is stored'],
    ['How it works', '/how-it-works', 'The five setup questions and the yearly cycle'],
    ['Help centre', '/help', 'Every answer in one place'],
    ['About', '/about', 'Why Zakatfolio exists and its principles'],
    ['Security', '/security', 'How data is protected and how to report a vulnerability'],
    ['Privacy policy', '/privacy', 'What is collected and where it is kept'],
    ['Terms of service', '/terms', 'Terms of use'],
    ['Contact', '/contact', 'How to reach a person'],
    ['Newsroom', '/newsroom', 'Announcements, logos and press facts'],
];

const header = () =>
    [
        `# ${BRAND.name}`,
        '',
        `> ${BRAND.name} is a free web app that helps Muslims calculate, track and pay their Zakat. It follows the user’s madhab, uses live gold and silver prices for nisab, tracks the Zakat date on the Hijri calendar, and saves the user’s figures to a spreadsheet in their own Google Drive instead of a company database.`,
        '',
        '## Key facts',
        '',
        ...FACTS.map((f) => `- ${f}`),
        '',
        '## What it does',
        '',
        ...FEATURES.map((f) => `- ${f}`),
        '',
    ].join('\n');

export function llmsTxt(): string {
    return [
        header(),
        '## Pages',
        '',
        ...PAGES.map(([t, p, d]) => `- [${t}](${abs(p)}): ${d}`),
        '',
        '## Help answers',
        '',
        ...HELP_TOPICS.flatMap((t) => t.articles.map((a) => `- [${a.q}](${abs(`/help/${a.id}`)})`)),
        '',
        '## Optional',
        '',
        `- [Full text of the FAQ and help centre](${abs('/llms-full.txt')})`,
        '',
    ].join('\n');
}

export function llmsFullTxt(): string {
    return [
        header(),
        '## Frequently asked questions',
        '',
        ...FAQ_ITEMS.flatMap((f) => [`### ${f.q}`, '', f.a, '']),
        '## Help centre',
        '',
        ...HELP_TOPICS.flatMap((t) => [
            `### ${t.title}`,
            '',
            ...t.articles.flatMap((a) => [`#### ${a.q}`, '', ...a.a.flatMap((p) => [p, '']), `Source: ${abs(`/help/${a.id}`)}`, '']),
        ]),
    ].join('\n');
}
