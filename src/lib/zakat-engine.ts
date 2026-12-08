import {
    type Settings,
    type Asset,
    type Liability,
    type DashboardSummary,
    type PriceData,
    type AssetType,
    type CalcBasis,
    type Madhab,
    type NisabStandard,
    type JointOwnership,
    type DebtRule,
    type JewelryRule,
    type RetirementApproach,
    type RetirementBasis,
    type OnBehalfLine,
    type CoOwnerZakatStatus,
    DEFAULT_JOINT_SHARE,
} from './types';
import { convertToBaseCurrency } from './price-service';
import { calculateRetirementNetAccessible } from './tax-data';

// ─── Constants ────────────────────────────────────────────

const NISAB_GOLD_GRAMS = 87.48;
const NISAB_SILVER_GRAMS = 612.36;

const ASSET_COLORS: Record<AssetType, string> = {
    Cash: '#10b981',
    Bank: '#3b82f6',
    Stock: '#8b5cf6',
    Crypto: '#f59e0b',
    Retirement: '#ef4444',
    Gold: '#eab308',
    Silver: '#94a3b8',
    Merchandise: '#ec4899',
    Debt_Receivable: '#06b6d4',
    Real_Estate: '#f97316',
};

// ─── Joint ownership ──────────────────────────────────────
// Zakat follows ownership: only your share of a joint asset or debt counts
// toward your Zakat and your Nisab. Unknown split → 50/50 (the Guide).

export function ownershipFraction(item: JointOwnership): number {
    if (item.ownership !== 'Joint') return 1;
    const share = Number(item.ownershipShare ?? DEFAULT_JOINT_SHARE);
    if (!Number.isFinite(share)) return DEFAULT_JOINT_SHARE / 100;
    return Math.min(100, Math.max(0, share)) / 100;
}

// ─── Calculation rules ────────────────────────────────────

export interface ResolvedRules {
    retirementApproach: RetirementApproach;
    retirementBasis: RetirementBasis;
    jewelryRule: JewelryRule;
    debtRule: DebtRule;
}

/** The rule for each setting, filling unset ones from the madhab or the Guide. */
export function resolveRules(settings: Pick<Settings, 'madhab' | 'retirementApproach' | 'retirementBasis' | 'jewelryRule' | 'debtRule'>): ResolvedRules {
    const hanafi = settings.madhab === 'Hanafi';
    return {
        retirementApproach: settings.retirementApproach ?? 'Yearly',
        retirementBasis: settings.retirementBasis ?? 'Holdings',
        jewelryRule: settings.jewelryRule ?? (hanafi ? 'Zakatable' : 'Exempt'),
        debtRule: settings.debtRule ?? (hanafi ? 'Twelve_Months' : 'Due_Now'),
    };
}

const debtRuleFor = (ruleOrMadhab: DebtRule | Madhab): DebtRule =>
    ruleOrMadhab === 'Twelve_Months' || ruleOrMadhab === 'Due_Now'
        ? ruleOrMadhab
        : resolveRules({ madhab: ruleOrMadhab }).debtRule;

// ─── Zakat Rate ───────────────────────────────────────────

export function getZakatRate(calcBasis: CalcBasis): number {
    return calcBasis === 'Hijri' ? 0.025 : 0.02577;
}

// ─── Nisab Threshold ──────────────────────────────────────
// Returns nisab in base currency

export function calculateNisab(
    nisabStandard: NisabStandard,
    prices: PriceData,
    baseCurrency: string
): number {
    // Gold/silver prices are in USD — convert to base currency
    const usdToBase = 1 / (prices.exchangeRates[baseCurrency] ?? 1);

    if (nisabStandard === 'Gold') {
        return NISAB_GOLD_GRAMS * prices.goldPerGram * usdToBase;
    }
    return NISAB_SILVER_GRAMS * prices.silverPerGram * usdToBase;
}

// ─── Liability Deduction (Fiqh-Based) ─────────────────────
// Per the Guide:
// Hanafi: Deduct one year worth of the following from assets:
//   - Outstanding utility/medical bills
//   - One year of mortgage/rent
//   - Credit balances (goods received, not paid)
//   - Outstanding salaries/service fees
//   - Dowry (if intending to pay this year)
//   - Personal loans due within a year
//   - One year of commercial loan payments

export function calculateLiabilityDeduction(
    liabilities: Liability[],
    rule: DebtRule | Madhab,
    baseCurrency: string,
    exchangeRates: Record<string, number>
): number {
    if (debtRuleFor(rule) === 'Twelve_Months') {
        // Hanafi: deduct 12 months of payments for long-term debts,
        // or total amount for short-term/immediate debts
        return liabilities.reduce((sum, l) => {
            const converted = convertToBaseCurrency(
                l.isImmediate ? l.totalAmount : l.monthlyPayment * 12,
                l.currency,
                baseCurrency,
                exchangeRates
            );
            return sum + converted * ownershipFraction(l);
        }, 0);
    }

    // Shafi/Maliki/Hanbali: only immediate debts
    return liabilities.reduce((sum, l) => {
        if (l.isImmediate) {
            return sum + convertToBaseCurrency(l.totalAmount, l.currency, baseCurrency, exchangeRates) * ownershipFraction(l);
        }
        return sum;
    }, 0);
}

// ─── Per-Asset Net Zakatable Value ────────────────────────
// Returns values ALREADY converted to base currency

export function calculateAssetNetValue(
    asset: Asset,
    settings: Settings,
    exchangeRates: Record<string, number>,
    prices?: PriceData
): { deductible: number; netZakatable: number; computedGrossInBase: number; deferredZakatable?: number } {
    const rules = resolveRules(settings);
    // ── Gold/Silver with weight → auto-calculate value from live price ──
    let grossInBase: number;

    if ((asset.type === 'Gold' || asset.type === 'Silver') && !asset.isETF && asset.weightGrams && prices) {
        // Calculate value from weight × live price
        const pricePerGram = asset.type === 'Gold' ? prices.goldPerGram : prices.silverPerGram;
        const purityMultiplier = asset.goldPurity ? asset.goldPurity / 24 : 1; // e.g. 18K = 0.75
        const valueInUSD = asset.weightGrams * pricePerGram * purityMultiplier;
        // Convert USD to base currency
        const usdToBase = 1 / (exchangeRates[settings.baseCurrency] ?? 1);
        grossInBase = valueInUSD * usdToBase;
    } else {
        // Convert gross value to base currency
        grossInBase = convertToBaseCurrency(
            asset.grossValue,
            asset.currency,
            settings.baseCurrency,
            exchangeRates
        );
    }

    // ── Retirement accounts (per Guide) ──
    if (asset.type === 'Retirement') {
        if (asset.retirementType === 'Mandatory') {
            // Mandatory retirement (pension, cash balance): NOT zakatable until received
            return { deductible: grossInBase, netZakatable: 0, computedGrossInBase: grossInBase };
        }
        // Voluntary (401k, IRA, RRSP, Roth, TFSA, Brokerage)
        const underAge = settings.isUnderRetirementAge !== false;

        // Approach C: not due while a withdrawal penalty would apply.
        if (rules.retirementApproach === 'Penalty_Free' && underAge) {
            return { deductible: grossInBase, netZakatable: 0, computedGrossInBase: grossInBase };
        }

        const zakatablePercent = asset.zakatableAssetPercent ?? 40;
        let effectiveGross = grossInBase;

        // For taxable accounts, deduct early withdrawal penalty + marginal tax
        if (asset.retirementAccountType?.startsWith('Taxable')) {
            const result = calculateRetirementNetAccessible(
                grossInBase,
                settings.incomeLevel ?? 75000,
                settings.stateProvince,
                underAge,
                asset.retirementAccountType
            );
            effectiveGross = result.netAccessible;
        }
        // Non-taxable accounts: full value, no deductions

        // Holdings (the Guide): the Zakatable part of what's inside, after the
        // cost of withdrawing. Accessible: all of what you could withdraw.
        const netZakatable = rules.retirementBasis === 'Accessible'
            ? effectiveGross
            : effectiveGross * (zakatablePercent / 100);

        // Approach B: worked out now, paid when you get access.
        if (rules.retirementApproach === 'Deferred') {
            return { deductible: grossInBase, netZakatable: 0, computedGrossInBase: grossInBase, deferredZakatable: netZakatable };
        }
        return { deductible: grossInBase - netZakatable, netZakatable, computedGrossInBase: grossInBase };
    }

    // ── Stocks (per Zoya Methodology) ──
    if (asset.type === 'Stock') {
        if (asset.stockHoldingType === 'Long_Term') {
            // Passive holdings: calculate based on method
            let zakatablePercent: number;

            if (asset.zakatMethod === 'Passive_Proxy') {
                // Scholar-approved 30% proxy
                zakatablePercent = 30;
            } else if (asset.zakatMethod === 'Filings') {
                // From the company's own SEC filings (lib/stock-zakat), already
                // expressed as % of market value. Proxy if not yet fetched.
                zakatablePercent = asset.zakatableAssetPercent ?? 30;
            } else if (asset.zakatMethod === 'Commodity_ETF') {
                // Commodity ETFs: 100% of market value
                zakatablePercent = 100;
            } else {
                // Manual: use the specified current assets percentage
                zakatablePercent = asset.zakatableAssetPercent ?? 40;
            }

            const netZakatable = grossInBase * (zakatablePercent / 100);
            return { deductible: grossInBase - netZakatable, netZakatable, computedGrossInBase: grossInBase };
        }
        // Active holdings (Short_Term): 100% market value, treated like cash
        return { deductible: 0, netZakatable: grossInBase, computedGrossInBase: grossInBase };
    }

    // ── Crypto (per Guide) ──
    if (asset.type === 'Crypto') {
        if (asset.cryptoIntent === 'Platform_Token') {
            // Platform tokens used within platform: NOT zakatable
            return { deductible: grossInBase, netZakatable: 0, computedGrossInBase: grossInBase };
        }
        // Currency (Bitcoin etc.) or Resale intent → 100% zakatable
        return { deductible: 0, netZakatable: grossInBase, computedGrossInBase: grossInBase };
    }

    // ── Real estate ──
    // Held to sell: Zakatable at market value, like trade goods. Your home or
    // a rental: the property itself isn't Zakatable; rent you've saved is
    // counted in your cash and bank balances.
    if (asset.type === 'Real_Estate') {
        if (asset.isForSale) {
            return { deductible: 0, netZakatable: grossInBase, computedGrossInBase: grossInBase };
        }
        return { deductible: grossInBase, netZakatable: 0, computedGrossInBase: grossInBase };
    }

    // ── Debt Receivable (per Guide) ──
    if (asset.type === 'Debt_Receivable') {
        if (asset.debtStrength === 'Strong') {
            // Strong debt: zakatable regardless of possession
            return { deductible: 0, netZakatable: grossInBase, computedGrossInBase: grossInBase };
        }
        // Weak or Intermediate: not zakatable until received
        return { deductible: grossInBase, netZakatable: 0, computedGrossInBase: grossInBase };
    }

    // ── Gold/Silver Jewelry exemption ──
    if ((asset.type === 'Gold' || asset.type === 'Silver') && asset.isJewelry) {
        if (rules.jewelryRule === 'Exempt') {
            // Worn jewelry exempt (Shafi'i, Maliki, Hanbali)
            return { deductible: grossInBase, netZakatable: 0, computedGrossInBase: grossInBase };
        }
        // Hanafi: jewelry IS zakatable
    }

    // ── Default: apply valuation percent ──
    const valuationMultiplier = asset.valuationPercent / 100;
    const netZakatable = grossInBase * valuationMultiplier;

    return { deductible: grossInBase - netZakatable, netZakatable: Math.max(0, netZakatable), computedGrossInBase: grossInBase };
}

// ─── Full Dashboard Calculation Pipeline ──────────────────

export function calculateDashboard(
    assets: Asset[],
    liabilities: Liability[],
    settings: Settings,
    prices: PriceData
): DashboardSummary {
    const zakatRate = getZakatRate(settings.calculationBasis);
    const nisabThreshold = calculateNisab(settings.nisabStandard, prices, settings.baseCurrency);

    // Calculate each asset's net value (converted to base currency)
    let totalGrossAssets = 0;
    let totalDeductions = 0;
    let totalNetZakatableAssets = 0;

    const assetBreakdownMap: Record<AssetType, number> = {
        Cash: 0, Bank: 0, Stock: 0, Crypto: 0, Retirement: 0,
        Gold: 0, Silver: 0, Merchandise: 0, Debt_Receivable: 0, Real_Estate: 0,
    };

    let totalDeferred = 0;

    // Co-owners' shares you pay for, grouped by co-owner and status.
    const onBehalfMap = new Map<string, { coOwnerName: string; status: CoOwnerZakatStatus; zakatableValue: number }>();

    for (const asset of assets) {
        const { deductible, netZakatable, computedGrossInBase, deferredZakatable } = calculateAssetNetValue(
            asset, settings, prices.exchangeRates, prices
        );
        // Only your share of a joint asset is yours.
        const mine = ownershipFraction(asset);
        totalDeferred += (deferredZakatable ?? 0) * mine;

        totalGrossAssets += computedGrossInBase * mine;
        totalDeductions += deductible * mine;
        totalNetZakatableAssets += netZakatable * mine;
        assetBreakdownMap[asset.type] += netZakatable * mine;

        if (asset.ownership === 'Joint' && asset.payForCoOwner && mine < 1 && netZakatable > 0) {
            const coOwnerName = asset.coOwnerName?.trim() || 'Co-owner';
            const status: CoOwnerZakatStatus = asset.coOwnerZakatStatus ?? 'Unsure';
            const key = `${coOwnerName.toLowerCase()}|${status}`;
            const line = onBehalfMap.get(key) ?? { coOwnerName, status, zakatableValue: 0 };
            line.zakatableValue += netZakatable * (1 - mine);
            onBehalfMap.set(key, line);
        }
    }

    // A co-owner's share is never counted toward your Nisab. Whether Zakat is
    // due on it depends on their own wealth, which you confirm per asset; if
    // not confirmed, it's shown as optional giving.
    const onBehalf: OnBehalfLine[] = [...onBehalfMap.values()].map((l) => ({
        ...l,
        amount: l.zakatableValue * zakatRate,
    }));
    const onBehalfZakatDue = onBehalf.filter((l) => l.status === 'Due').reduce((s, l) => s + l.amount, 0);
    const onBehalfOptional = onBehalf.filter((l) => l.status !== 'Due').reduce((s, l) => s + l.amount, 0);

    // Liability deduction (converted to base currency, your share only)
    const totalLiabilities = liabilities.reduce((s, l) =>
        s + convertToBaseCurrency(l.totalAmount, l.currency, settings.baseCurrency, prices.exchangeRates) * ownershipFraction(l), 0
    );
    const liabilityDeduction = calculateLiabilityDeduction(
        liabilities, resolveRules(settings).debtRule, settings.baseCurrency, prices.exchangeRates
    );

    // Net zakatable wealth
    const netZakatableWealth = Math.max(0, totalNetZakatableAssets - liabilityDeduction);
    const isAboveNisab = netZakatableWealth >= nisabThreshold;
    const zakatDue = isAboveNisab ? netZakatableWealth * zakatRate : 0;

    // Asset breakdown for charts
    const assetBreakdown = Object.entries(assetBreakdownMap)
        .filter(([, value]) => value > 0)
        .map(([type, value]) => ({
            type: type as AssetType,
            value,
            color: ASSET_COLORS[type as AssetType],
        }));

    return {
        totalGrossAssets,
        totalDeductions,
        totalNetZakatableAssets,
        totalLiabilities,
        liabilityDeduction,
        netZakatableWealth,
        nisabThreshold,
        isAboveNisab,
        zakatRate,
        zakatDue,
        // Noted, not owed this year: shown so it can be paid on access.
        deferredZakat: totalDeferred * zakatRate,
        onBehalf,
        onBehalfZakatDue,
        onBehalfOptional,
        assetBreakdown,
    };
}

