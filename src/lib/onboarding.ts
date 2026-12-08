/**
 * Setup wizard: the steps, their answers and how they become Settings.
 *
 * Pure logic only (no React), so it is tested and the screens stay thin.
 * Every step can be changed later in Settings.
 */

import type { AssetType, CalcBasis, Country, Madhab, NisabStandard, Settings } from './types';

export type SetupStepId = 'welcome' | 'location' | 'madhab' | 'rules' | 'nisab' | 'date' | 'reminders' | 'owned' | 'done';

export const SETUP_STEPS: { id: SetupStepId; title: string }[] = [
    { id: 'welcome', title: 'Welcome' },
    { id: 'location', title: 'Where you live' },
    { id: 'madhab', title: 'Your madhab' },
    { id: 'rules', title: 'Scholar and rules' },
    { id: 'nisab', title: 'Nisab' },
    { id: 'date', title: 'Your Zakat date' },
    { id: 'reminders', title: 'Reminders' },
    { id: 'owned', title: 'What you own' },
    { id: 'done', title: 'All set' },
];

// ─── "What do you own?" ──────────────────────────────────

export type OwnedCategory =
    | 'cash'
    | 'gold_silver'
    | 'investments'
    | 'retirement'
    | 'crypto'
    | 'business'
    | 'money_owed';

export interface OwnedCategoryDef {
    id: OwnedCategory;
    label: string;
    hint: string;
    /** Asset types this category adds on the "What I own" step. */
    assetTypes: AssetType[];
}

export const OWNED_CATEGORIES: OwnedCategoryDef[] = [
    { id: 'cash', label: 'Cash and bank accounts', hint: 'Cash at home, chequing, savings, money in apps', assetTypes: ['Cash', 'Bank'] },
    { id: 'gold_silver', label: 'Gold and silver', hint: 'Jewellery, coins, bars, or gold and silver ETFs', assetTypes: ['Gold', 'Silver'] },
    { id: 'investments', label: 'Stocks and funds', hint: 'Shares, ETFs, mutual funds in a regular account', assetTypes: ['Stock'] },
    { id: 'retirement', label: 'Retirement accounts', hint: '401(k), IRA, RRSP, TFSA, ISA, pensions', assetTypes: ['Retirement'] },
    { id: 'crypto', label: 'Crypto', hint: 'Bitcoin, Ethereum and other coins', assetTypes: ['Crypto'] },
    { id: 'business', label: 'Business stock', hint: 'Goods you hold to sell', assetTypes: ['Merchandise'] },
    { id: 'money_owed', label: 'Money owed to you', hint: 'Loans you gave that you expect back', assetTypes: ['Debt_Receivable'] },
];

export function parseOwned(value: string | undefined): OwnedCategory[] {
    if (!value) return [];
    const valid = new Set(OWNED_CATEGORIES.map((c) => c.id));
    return value
        .split(',')
        .map((s) => s.trim())
        .filter((s): s is OwnedCategory => valid.has(s as OwnedCategory));
}

export function serializeOwned(cats: OwnedCategory[]): string {
    // Keep the checklist's order so the sheet reads the same way every time.
    const set = new Set(cats);
    return OWNED_CATEGORIES.filter((c) => set.has(c.id))
        .map((c) => c.id)
        .join(',');
}

// ─── Answers → Settings ──────────────────────────────────

export interface SetupAnswers {
    country: Country;
    baseCurrency: string;
    madhab: Madhab;
    nisabStandard: NisabStandard;
    calculationBasis: CalcBasis;
    /** Hijri month (1–12) and day (1–30) of the Zakat date. Required for the Hijri year, optional otherwise. */
    hijriMonth?: number;
    hijriDay?: number;
    stateProvince?: string;
    remindersOptIn: boolean;
    owned: OwnedCategory[];
    /** The scholar they follow and any rule they set themselves; unset = defaults (the Guide + madhab). */
    rules: RuleAnswers;
}

/** Settings the "Scholar and rules" step sets (see presets.ts and resolveRules). */
export type RuleAnswers = Pick<Settings, 'preset' | 'retirementApproach' | 'retirementBasis' | 'jewelryRule' | 'debtRule'>;

export function pickRules(s: Partial<Settings>): RuleAnswers {
    return {
        preset: s.preset,
        retirementApproach: s.retirementApproach,
        retirementBasis: s.retirementBasis,
        jewelryRule: s.jewelryRule,
        debtRule: s.debtRule,
    };
}

export const COUNTRY_OPTIONS: { value: Country; label: string; currency: string }[] = [
    { value: 'CA', label: 'Canada', currency: 'CAD' },
    { value: 'US', label: 'United States', currency: 'USD' },
    { value: 'UK', label: 'United Kingdom', currency: 'GBP' },
    { value: 'Other', label: 'Somewhere else', currency: 'USD' },
];

export function currencyForCountry(country: Country): string {
    return COUNTRY_OPTIONS.find((c) => c.value === country)?.currency ?? 'USD';
}

/** Start the wizard from what's already saved, so re-running it changes nothing by accident. */
export function answersFromSettings(s: Settings): SetupAnswers {
    const [m, d] = (s.anniversaryHijri ?? '').split('-').map((x) => Number(x));
    return {
        country: s.country ?? 'CA',
        baseCurrency: s.baseCurrency || 'USD',
        madhab: s.madhab,
        nisabStandard: s.nisabStandard,
        calculationBasis: s.calculationBasis,
        hijriMonth: m >= 1 && m <= 12 ? m : undefined,
        hijriDay: d >= 1 && d <= 30 ? d : undefined,
        stateProvince: s.stateProvince,
        remindersOptIn: s.remindersOptIn ?? false,
        owned: parseOwned(s.ownedCategories),
        rules: pickRules(s),
    };
}

export function applyAnswers(s: Settings, a: SetupAnswers, today: string): Settings {
    return {
        ...s,
        country: a.country,
        baseCurrency: a.baseCurrency,
        madhab: a.madhab,
        nisabStandard: a.nisabStandard,
        calculationBasis: a.calculationBasis,
        // The Hawl tracker counts down to this date whichever year length is used.
        anniversaryHijri: a.hijriMonth && a.hijriDay ? `${a.hijriMonth}-${a.hijriDay}` : s.anniversaryHijri,
        stateProvince: a.stateProvince ?? s.stateProvince,
        remindersOptIn: a.remindersOptIn,
        ownedCategories: serializeOwned(a.owned),
        setupCompletedAt: today,
        // Unset rules follow the defaults, so "I'll choose" with nothing changed clears them.
        ...pickRules(a.rules),
    };
}

/** What's missing before a step can move on. Empty = fine. */
export function stepProblems(step: SetupStepId, a: SetupAnswers): string[] {
    switch (step) {
        case 'location':
            return a.baseCurrency ? [] : ['Pick the currency you want to see totals in.'];
        case 'date':
            if (a.calculationBasis === 'Hijri' && !(a.hijriMonth && a.hijriDay)) {
                return ['Pick the Hijri month and day your Zakat year ends.'];
            }
            if (a.hijriDay && (a.hijriDay < 1 || a.hijriDay > 30)) return ['A Hijri month has 29 or 30 days.'];
            return [];
        default:
            return [];
    }
}

/**
 * Whether to send someone to the wizard when they open the app.
 * New users go there first. People who already have data are never forced
 * through it: they see a "finish setup" prompt instead.
 */
export function setupRoute(s: Settings, hasAnyData: boolean): 'wizard' | 'prompt' | 'none' {
    if (s.setupCompletedAt) return 'none';
    return hasAnyData ? 'prompt' : 'wizard';
}

/** Asset types to suggest first on "What I own", from the checklist. */
export function suggestedAssetTypes(owned: OwnedCategory[]): AssetType[] {
    const types: AssetType[] = [];
    for (const c of OWNED_CATEGORIES) if (owned.includes(c.id)) types.push(...c.assetTypes);
    return types;
}

// ─── Plain-language explanations ─────────────────────────

export const EXPLAIN = {
    rules:
        'Most people can keep the defaults. If you follow a particular scholar or body, pick them and the rules they have ruled on are set for you. You can also set each rule yourself; every choice says who holds it, and you can change it later in Settings.',
    madhab:
        'Schools of Islamic law differ on a few Zakat rules, mainly whether jewellery you wear counts and how debts are deducted. Pick the one you follow; if you are unsure, ask your local scholar.',
    nisab:
        'Nisab is the minimum wealth before Zakat is due. It is measured against the value of 87.48 g of gold or 612.36 g of silver. The silver measure is lower, so more people pass it.',
    hijri:
        'Zakat is due once a full lunar year has passed on your wealth. Most people use the Islamic (Hijri) date they first had Nisab, or a date they chose, like 1 Ramadan.',
    gregorian:
        'If you use a solar (Gregorian) year, it is 11 days longer than the lunar year, so the rate becomes 2.577% instead of 2.5%.',
    reminders:
        'We only keep your email address and your Zakat date for this, never your figures. You can turn it off any time in Settings.',
    storage:
        'Your figures are saved in a spreadsheet in your own Google Drive. We don’t keep a copy on our servers.',
} as const;
