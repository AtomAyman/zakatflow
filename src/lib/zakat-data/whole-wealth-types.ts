/**
 * The backend's whole-wealth Zakat engine: input and result shapes.
 *
 * Mirrors zakatfolio-backend src/zakat/types.ts and src/fx/types.ts (the
 * contract). The engine itself is loaded at run time from the dataset site
 * (engine.mjs), so only the shapes live here. Keep in step with the backend;
 * the engine's input is validated strictly, so extra fields are rejected.
 */

export type WWMadhab = 'Hanafi' | 'Shafi' | 'Maliki' | 'Hanbali';
export type WWCalendar = 'Hijri' | 'Gregorian';

/** A rate fixed when the user entered the item (backend fx/convert LockedRate). */
export interface LockedRate {
    /** Units of `to` per one unit of the item's currency. */
    rate: number;
    /** The user's home currency when the rate was locked. */
    to: string;
    /** YYYY-MM-DD. */
    date: string;
    official: boolean;
    note?: string;
}

export interface Money {
    amount: number;
    currency: string;
    /** Used instead of the Zakat-date rate (backend default currencyValuation "locked"). */
    locked?: LockedRate;
}

export interface ZakatSettingsInput {
    baseCurrency: string;
    /** Zakat date, YYYY-MM-DD. */
    asOf: string;
    calendar: WWCalendar;
    nisabStandard: 'Gold' | 'Silver';
    madhab: WWMadhab;
    metalPrices?: { goldPerGram?: number; silverPerGram?: number };
    /** Base-currency value of one unit; wins over published rates. */
    userRates?: Record<string, number>;
}

export type AssetKind =
    | 'Cash'
    | 'Bank'
    | 'Gold'
    | 'Silver'
    | 'Crypto'
    | 'Merchandise'
    | 'Debt_Receivable'
    | 'Stock'
    | 'Fund'
    | 'Account'
    | 'Other';

export interface ShareOfValue {
    percent: number;
    basis: 'Calculated' | 'Estimated' | 'Your figure';
    verified?: boolean;
    range?: { low: number; high: number };
    source?: string;
}

export interface ZakatAssetInput {
    id: string;
    name: string;
    kind: AssetKind;
    value?: Money;
    weight?: { amount: number; unit: 'grams' | 'troy_oz' | 'tola'; karat?: number; fineness?: number };
    jewelry?: boolean;
    cryptoIntent?: 'Currency' | 'Resale' | 'Platform_Token';
    debtStrength?: 'Strong' | 'Intermediate' | 'Weak';
    holding?: 'Trading' | 'Long_Term';
    share?: ShareOfValue;
    account?: { zakatable: Money; due: boolean; approximate: boolean; lockedReason?: string };
    mandatoryRetirement?: boolean;
}

export interface ZakatLiabilityInput {
    id: string;
    name: string;
    kind?: string;
    total: Money;
    dueNow: boolean;
    monthlyPayment?: number;
    /** Interest part of monthlyPayment: not deducted. */
    monthlyInterest?: number;
}

export interface ZakatInput {
    settings: ZakatSettingsInput;
    assets: ZakatAssetInput[];
    liabilities?: ZakatLiabilityInput[];
}

export type LineStatus = 'calculated' | 'estimated' | 'your_figure' | 'not_zakatable' | 'not_calculated';

export interface FxUsed {
    rate: number;
    official: boolean;
    note: string;
    /** True when the rate locked at entry was used. */
    locked?: boolean;
}

export interface AssetLine {
    id: string;
    name: string;
    kind: AssetKind;
    status: LineStatus;
    value: number | null;
    zakatable: number | null;
    bounds: { low: number; high: number | null };
    percent: number | null;
    fx?: FxUsed;
    steps: string[];
    reason?: string;
}

export interface LiabilityLine {
    id: string;
    name: string;
    status: 'calculated' | 'estimated' | 'not_deducted' | 'not_calculated';
    owed: number | null;
    deducted: number | null;
    bounds: { low: number; high: number | null };
    fx?: FxUsed;
    steps: string[];
    reason?: string;
}

export type OutcomeStatus = 'due' | 'below_nisab' | 'incomplete';

export interface ZakatResult {
    asOf: string;
    baseCurrency: string;
    calendar: WWCalendar;
    rate: number;
    nisab: {
        standard: 'Gold' | 'Silver';
        grams: number;
        pricePerGram: number | null;
        threshold: number | null;
        priceSource: string | null;
        priceDate: string | null;
    };
    assets: AssetLine[];
    liabilities: LiabilityLine[];
    totals: {
        value: number;
        zakatable: number;
        deducted: number;
        net: number;
        netBounds: { low: number; high: number | null };
    };
    outcome: {
        status: OutcomeStatus;
        /** Null when incomplete: show `bounds` and `needsInput` instead. */
        zakatDue: number | null;
        bounds: { low: number; high: number | null };
        includesEstimates: boolean;
        summary: string;
    };
    needsInput: { id: string; name: string; reason: string }[];
    warnings: string[];
    ratesDate: string | null;
}

// ── Exchange rates (dataset/fx/history.json) ──

export interface FxSnapshot {
    date: string;
    usdPerUnit: Record<string, number>;
    sources: Record<string, string>;
    rateDates?: Record<string, string>;
    metals?: { goldUsdPerGram: number; silverUsdPerGram: number; source: string; date: string };
    warnings?: string[];
}

export interface FxHistory {
    version: number;
    generatedAt: string;
    days: Record<string, FxSnapshot>;
}
