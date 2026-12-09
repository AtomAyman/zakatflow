/**
 * Help centre articles. Plain data (no JSX) so the searchable list can run in
 * the browser. Keep every answer true to how the app works today.
 */
export interface HelpArticle {
    id: string;
    q: string;
    a: string[];
    links?: { href: string; label: string }[];
}

export interface HelpTopic {
    id: string;
    title: string;
    blurb: string;
    articles: HelpArticle[];
}

export const HELP_TOPICS: HelpTopic[] = [
    {
        id: 'getting-started',
        title: 'Getting started',
        blurb: 'Signing in, setting up and your first year.',
        articles: [
            {
                id: 'what-do-i-need',
                q: 'What do I need to start?',
                a: [
                    'A Google account, and the figures for what you own and owe: bank balances, gold and silver, investments, retirement accounts, crypto and any debts that are due.',
                    'You don’t need to link a bank. You type the figures in yourself, so you can start with rough numbers and refine them later.',
                ],
            },
            {
                id: 'setup-questions',
                q: 'What are the five setup questions?',
                a: [
                    'Where to keep your numbers, which madhab you follow, when your Zakat date is, whether to use gold or silver for nisab, and what kinds of things you own.',
                    'Every answer can be changed later in Settings.',
                ],
                links: [{ href: '/how-it-works', label: 'See how it works' }],
            },
            {
                id: 'try-first',
                q: 'Can I try it without signing in?',
                a: [
                    'Yes. The try-it calculator works out your Zakat in your browser and stores nothing. Sign in when you want to keep a record and track payments.',
                ],
                links: [{ href: '/try', label: 'Try it without signing up' }],
            },
            {
                id: 'import',
                q: 'Can I import my holdings instead of typing them?',
                a: [
                    'Yes. On the Import page you can load holdings from a CSV export from your brokerage. The file is read in your browser, and you review the rows before anything is saved to your sheet.',
                ],
            },
        ],
    },
    {
        id: 'your-sheet',
        title: 'Your sheet and your data',
        blurb: 'Where your figures live, and who can see them.',
        articles: [
            {
                id: 'where-saved',
                q: 'Where are my figures saved?',
                a: [
                    'In one Google spreadsheet called Zakatfolio, in your own Google Drive. It has tabs for Summary, Assets, Liabilities, Donations, History and Settings.',
                    'When you save, your figures pass through our server on their way to your sheet and are not stored there.',
                ],
                links: [{ href: '/privacy', label: 'Read the privacy policy' }],
            },
            {
                id: 'edit-sheet',
                q: 'Can I edit the spreadsheet directly?',
                a: [
                    'You can open, read, print and copy it any time. Make changes in the app, though: editing the data tabs by hand can confuse the calculations. The Summary tab says so at the top.',
                ],
            },
            {
                id: 'drive-access',
                q: 'Can Zakatfolio see the rest of my Google Drive?',
                a: [
                    'No. The app uses Google’s drive.file permission, which only covers files the app creates or that you choose to open with it.',
                ],
            },
            {
                id: 'backup',
                q: 'Is there a backup?',
                a: [
                    'Yes. In any week you use the app, it saves a copy of your sheet in your Drive, replacing the previous copy. Google Sheets also keeps its own version history (File, then Version history).',
                ],
            },
            {
                id: 'delete',
                q: 'How do I delete my data or leave?',
                a: [
                    'Delete the Zakatfolio spreadsheet (and its backup copy) from your Google Drive. Then remove the app’s access in your Google account: Security, then Third-party apps with account access.',
                    'We hold no other copy of your figures.',
                ],
            },
        ],
    },
    {
        id: 'calculations',
        title: 'How Zakat is worked out',
        blurb: 'Nisab, madhabs, jewellery, debts, investments and retirement.',
        articles: [
            {
                id: 'nisab',
                q: 'What is nisab, and should I use gold or silver?',
                a: [
                    'Nisab is the minimum wealth before Zakat is due: 87.48 g of gold or 612.36 g of silver, valued at today’s price.',
                    'Silver gives a lower threshold, so more people pay; many scholars recommend it for that reason. Gold is also widely used. Choose in setup or Settings.',
                ],
            },
            {
                id: 'rate',
                q: 'Why 2.5%?',
                a: [
                    'Zakat is 2.5% of zakatable wealth for a full lunar (Hijri) year. If you choose to use the Gregorian calendar instead, the app uses 2.577% to make up for the longer solar year.',
                ],
            },
            {
                id: 'madhab',
                q: 'What changes when I pick a madhab?',
                a: [
                    'The main differences are worn jewellery (Hanafi counts gold and silver you wear; the other three schools exempt jewellery worn regularly) and which debts are deducted (Hanafi deducts a year of payments on long-term debts; the others deduct only debts due now).',
                    'You can also set each rule on its own in Settings, or apply the published position of AMJA or Sheikh Joe Bradford on retirement accounts.',
                ],
                links: [{ href: '/#madhabs', label: 'See the madhab example' }],
            },
            {
                id: 'stocks',
                q: 'How are shares and funds counted?',
                a: [
                    'Shares you plan to sell within the year are counted in full, like cash. For long-term holdings, Zakat is due on the company’s zakatable assets, so each holding needs its Zakatable figure. Look-ups from company filings are being added; until a figure is available, the holding is listed so you can enter it.',
                ],
            },
            {
                id: 'retirement',
                q: 'How are retirement accounts counted?',
                a: [
                    'By default, the zakatable part of what is in the account, after the estimated tax and any early-withdrawal penalty you would pay to take it out. That difference is shown as “Exempt”.',
                    'Scholars differ here, so Settings also offers paying on the value you could withdraw, noting it yearly and paying when you get access, or waiting until there is no penalty.',
                ],
            },
            {
                id: 'joint',
                q: 'What about joint accounts?',
                a: [
                    'Zakat follows ownership, so only your share counts toward your Zakat and your nisab. If you don’t know the split, the app uses 50/50. You can also choose to pay a co-owner’s Zakat for them.',
                ],
            },
            {
                id: 'interest',
                q: 'I have interest in my bank account. What do I do?',
                a: [
                    'Interest isn’t yours to keep: it should be given away in full, and it is not Zakat. Record it on the Interest page. It is deducted from your wealth before the nisab test, and payments of it are tracked separately from Zakat.',
                ],
            },
        ],
    },
    {
        id: 'paying',
        title: 'Paying and your Zakat date',
        blurb: 'Payments, your Hawl and finishing the year.',
        articles: [
            {
                id: 'hawl',
                q: 'What is my Zakat date (Hawl)?',
                a: [
                    'It is the day each lunar year when your Zakat falls due: one Hijri year after your wealth first reached nisab. If you don’t know it, many people use 1 Ramadan each year. Your dashboard counts down to it.',
                ],
            },
            {
                id: 'payments',
                q: 'How do I record a payment?',
                a: [
                    'Go to Payments and add each one: the date, the amount and who you paid. You can split one payment across several recipients, or set up a plan to pay in instalments. Your dashboard shows what is left.',
                ],
            },
            {
                id: 'finish-year',
                q: 'What happens when I finish the year?',
                a: [
                    'On the History page, finish the year to save its totals, nisab and payments to the History tab of your sheet. Next year starts from that record, ready to update.',
                ],
            },
            {
                id: 'reminders',
                q: 'Will you remind me before my Zakat date?',
                a: [
                    'Yes, if you opt in, during setup or in Settings. We email you 30 days before, 7 days before and on your Zakat date. To do that we keep only your email address and your Hijri Zakat date, never your figures, and every email has a link to turn reminders off.',
                ],
            },
        ],
    },
    {
        id: 'trouble',
        title: 'Troubleshooting',
        blurb: 'When something doesn’t look right.',
        articles: [
            {
                id: 'cant-reach-sheets',
                q: '“Couldn’t reach Google Sheets”',
                a: [
                    'Your changes are kept on the page and the app tries again shortly. Check your connection, then use Retry. If it keeps happening, sign out and back in to refresh the connection to Google.',
                ],
            },
            {
                id: 'wrong-figure',
                q: 'A figure looks wrong',
                a: [
                    'Check the line on the Assets or Liabilities page, then the madhab and rules in Settings, and that each amount is in the right currency.',
                    'Still wrong? Email us with which line it is, but please don’t send your account statements.',
                ],
                links: [{ href: '/contact', label: 'Contact us' }],
            },
            {
                id: 'shared-sheet',
                q: 'Someone shared their Zakatfolio sheet with me',
                a: [
                    'In the app you can open a sheet someone shared with you, using Google’s file picker. Because the app can only open files you choose, it will ask you to pick it.',
                ],
            },
        ],
    },
];
