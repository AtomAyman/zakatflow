// Tax and penalty if a retirement account were cashed out on the Zakat date.
//
// The real estimate comes from the backend engine published with the dataset
// (zakatfolio-backend src/accounts: 2026 IRS Rev. Proc. 2025-32 brackets, the
// Tax Foundation 2026 state table, CRA 2026, withdrawals stacked across
// accounts). The store registers it once the engine has loaded. Until then, or
// if it can't load, a rough fallback is used and every figure is marked
// approximate — never silently presented as exact.

import type { Asset, Settings } from './types';
import { calculateRetirementNetAccessible } from './tax-data';
import { ALL_STATES_PROVINCES } from './tax-data';

/** Subset of the backend's AccountInput / TaxProfile / WithdrawalEstimate the app uses. */
export interface EngineAccountInput {
    type: 'US_401K' | 'CA_RRSP';
    balance: number;
}
export interface EngineTaxProfile {
    residence: { country: 'US' | 'CA' | 'UK'; region?: string };
    usPerson: boolean;
    age: number;
    annualIncome: number;
}
export interface EngineWithdrawalEstimate {
    currency: string;
    balance: number;
    net: number;
    netFraction: number;
    locked: boolean;
    approximate: boolean;
    lines: { key: string; label: string; amount: number }[];
}
export interface EngineTaxTable {
    id: string;
    label: string;
    taxYear: number;
    source: string;
    estimate: boolean;
}
export type PortfolioEstimator = (
    accounts: EngineAccountInput[],
    profile: EngineTaxProfile,
    rates: Record<string, number>,
    asOf?: string,
) => EngineWithdrawalEstimate[];

export interface PublishedTaxEstimator {
    estimate: PortfolioEstimator;
    tables: EngineTaxTable[];
}

let published: PublishedTaxEstimator | null = null;

export function setPublishedTaxEstimator(e: PublishedTaxEstimator | null): void {
    published = e;
}

export interface RetirementNet {
    /** What you'd have in hand, in the base currency. */
    netInBase: number;
    /** Tax and penalty lines in the base currency, for showing the working. */
    lines: { label: string; amount: number }[];
    /** False only when the published 2026 tables were used and the source isn't itself an estimate. */
    approximate: boolean;
    /** Where the tax figures come from, in plain words. */
    source: string;
}

/** Accounts the estimator covers: tax-deferred accounts taxed on withdrawal. */
export function isTaxedOnWithdrawal(a: Asset): boolean {
    return a.type === 'Retirement' && a.retirementType !== 'Mandatory' && !!a.retirementAccountType?.startsWith('Taxable');
}

function residenceOf(settings: Settings): EngineTaxProfile['residence'] | null {
    const region = settings.stateProvince;
    const fromRegion = region ? ALL_STATES_PROVINCES.find((s) => s.code === region)?.country : undefined;
    const country = settings.country && settings.country !== 'Other' ? settings.country : fromRegion;
    if (country !== 'US' && country !== 'CA' && country !== 'UK') return null;
    return { country, ...(region && country !== 'UK' ? { region } : {}) };
}

/**
 * Net in-hand value for every taxed-on-withdrawal account, stacked as if all
 * were cashed out together on the Zakat date. Keyed by asset id.
 * `grossInBase` gives each account's value in the base currency.
 */
export function estimateRetirementNets(
    assets: Asset[],
    settings: Settings,
    rates: Record<string, number>,
    grossInBase: (a: Asset) => number,
    asOf: string = new Date().toISOString().slice(0, 10),
): Map<string, RetirementNet> {
    const out = new Map<string, RetirementNet>();
    const taxed = assets.filter(isTaxedOnWithdrawal);
    if (taxed.length === 0) return out;

    const base = settings.baseCurrency || 'USD';
    const under = settings.isUnderRetirementAge !== false;
    const residence = residenceOf(settings);

    if (published && residence) {
        try {
            const accounts: EngineAccountInput[] = taxed.map((a) => {
                const type = a.retirementAccountType === 'Taxable_RRSP' ? 'CA_RRSP' : 'US_401K';
                const accountCurrency = type === 'CA_RRSP' ? 'CAD' : 'USD';
                // The estimator works in the account's own currency.
                const toAccount = (rates[base] ?? 1) / (rates[accountCurrency] ?? 1);
                return { type, balance: Math.max(0, grossInBase(a) * toAccount) };
            });
            const profile: EngineTaxProfile = {
                residence,
                usPerson: residence.country === 'US',
                // Only the penalty cut-off matters here: under or over 59½ / 71.
                age: under ? 40 : 72,
                annualIncome: settings.incomeLevel ?? 75000,
            };
            const results = published.estimate(accounts, profile, rates, asOf);
            // e.g. US_FEDERAL + US_STATES, or CA + CA_PROVINCES.
            const tables = published.tables.filter((t) => t.id === residence.country || t.id.startsWith(`${residence.country}_`));
            const source = tables.length
                ? tables.map((t) => `${t.label} ${t.taxYear} (${t.source})`).join('; ')
                : 'Published tax tables';
            results.forEach((r, i) => {
                const fraction = Number.isFinite(r.netFraction) ? Math.max(0, Math.min(1, r.netFraction)) : 0;
                // Lines come in the account's currency.
                const toBase = (rates[r.currency] ?? 1) / (rates[base] ?? 1);
                out.set(taxed[i].id, {
                    netInBase: grossInBase(taxed[i]) * fraction,
                    lines: r.lines.map((l) => ({ label: l.label, amount: l.amount * toBase })),
                    // The engine marks a result approximate when an estimated table actually
                    // applied (e.g. a state's income tax), not for a state with none.
                    approximate: r.approximate,
                    source,
                });
            });
            return out;
        } catch (e) {
            console.error('Published tax estimate failed; using the rough fallback:', e);
            out.clear();
        }
    }

    for (const a of taxed) {
        const gross = grossInBase(a);
        const r = calculateRetirementNetAccessible(gross, settings.incomeLevel ?? 75000, settings.stateProvince, under, a.retirementAccountType!);
        out.set(a.id, {
            netInBase: r.netAccessible,
            lines: [
                ...(r.penalty ? [{ label: 'Early withdrawal penalty (rough)', amount: gross * r.penalty }] : []),
                { label: 'Income tax (rough, one marginal rate)', amount: gross * r.taxRate },
            ],
            approximate: true,
            source: residence
                ? 'Rough estimate: the 2026 tax tables haven’t loaded'
                : 'Rough estimate: set your country and state or province in Settings for 2026 tax tables',
        });
    }
    return out;
}
