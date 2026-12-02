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
} from './types';
import { convertToBaseCurrency } from './price-service';
import { calculateRetirementNetAccessible } from './tax-data';
import { checkRates, effectiveRates } from './zakat-data/currency';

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
};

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
    madhab: Madhab,
    baseCurrency: string,
    exchangeRates: Record<string, number>
): number {
    if (madhab === 'Hanafi') {
        // Hanafi: deduct 12 months of payments for long-term debts,
        // or total amount for short-term/immediate debts
        return liabilities.reduce((sum, l) => {
            const converted = convertToBaseCurrency(
                l.isImmediate ? l.totalAmount : l.monthlyPayment * 12,
                l.currency,
                baseCurrency,
                exchangeRates
            );
            return sum + converted;
        }, 0);
    }

    // Shafi/Maliki/Hanbali: only immediate debts
    return liabilities.reduce((sum, l) => {
        if (l.isImmediate) {
            return sum + convertToBaseCurrency(l.totalAmount, l.currency, baseCurrency, exchangeRates);
        }
        return sum;
    }, 0);
}

// ─── Per-Asset Net Zakatable Value ────────────────────────
// Returns values ALREADY converted to base currency

export interface AssetNetValue {
    deductible: number;
    netZakatable: number;
    computedGrossInBase: number;
    /**
     * The Zakatable share of this holding isn't known yet (a long-term stock or
     * fund whose figure hasn't been looked up or entered). It counts as 0 until
     * the user resolves it; the dashboard lists it so it can't be missed.
     */
    pending?: boolean;
}

/** A long-term holding set to use filings whose figure hasn't been found or entered. */
export function isPendingHolding(asset: Asset): boolean {
    return (
        asset.type === 'Stock' &&
        asset.stockHoldingType === 'Long_Term' &&
        asset.zakatMethod === 'Filings' &&
        (asset.zakatableAssetPercent === undefined || asset.zakatableAssetPercent === null || Number.isNaN(asset.zakatableAssetPercent))
    );
}

export function calculateAssetNetValue(
    asset: Asset,
    settings: Settings,
    exchangeRates: Record<string, number>,
    prices?: PriceData
): AssetNetValue {
    // The user's own rates (Settings → My Exchange Rates) count alongside the published ones.
    exchangeRates = effectiveRates(exchangeRates, settings.fxRates, settings.baseCurrency);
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
        const zakatablePercent = asset.zakatableAssetPercent ?? 40;
        let effectiveGross = grossInBase;

        // For taxable accounts, deduct early withdrawal penalty + marginal tax
        if (asset.retirementAccountType?.startsWith('Taxable')) {
            const result = calculateRetirementNetAccessible(
                grossInBase,
                settings.incomeLevel ?? 75000,
                settings.stateProvince,
                settings.isUnderRetirementAge !== false,
                asset.retirementAccountType
            );
            effectiveGross = result.netAccessible;
        }
        // Non-taxable accounts: full value, no deductions

        const netZakatable = effectiveGross * (zakatablePercent / 100);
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
                // From the company's or fund's own filings (lib/zakat-data), as %
                // of market value. Not found yet: pending, never a silent proxy.
                if (isPendingHolding(asset)) {
                    return { deductible: 0, netZakatable: 0, computedGrossInBase: grossInBase, pending: true };
                }
                zakatablePercent = asset.zakatableAssetPercent as number;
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
        if (settings.madhab !== 'Hanafi') {
            // Non-Hanafi: worn jewelry is exempt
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

/**
 * @param interestToGiveAway interest earned but not yet given away, in the base
 *   currency. It must be given away in full, so it is not the owner's wealth and
 *   is deducted like a debt before the Nisab test (see src/lib/donations.ts).
 */
export function calculateDashboard(
    assets: Asset[],
    liabilities: Liability[],
    settings: Settings,
    prices: PriceData,
    interestToGiveAway = 0
): DashboardSummary {
    const zakatRate = getZakatRate(settings.calculationBasis);
    // Published rates plus the user's own. A currency with neither converts to 0
    // and is listed in missingRates, so the total is never a 1:1 guess.
    prices = { ...prices, exchangeRates: effectiveRates(prices.exchangeRates, settings.fxRates, settings.baseCurrency) };
    const nisabThreshold = calculateNisab(settings.nisabStandard, prices, settings.baseCurrency);
    const usedCurrencies = [
        ...assets
            .filter((a) => !((a.type === 'Gold' || a.type === 'Silver') && !a.isETF && a.weightGrams) && a.grossValue)
            .map((a) => a.currency),
        ...liabilities.filter((l) => l.totalAmount).map((l) => l.currency),
    ].filter(Boolean);
    const { missing: missingRates } = checkRates(usedCurrencies, settings.baseCurrency || 'USD', prices.exchangeRates);

    // Calculate each asset's net value (converted to base currency)
    let totalGrossAssets = 0;
    let totalDeductions = 0;
    let totalNetZakatableAssets = 0;
    const pendingHoldings: DashboardSummary['pendingHoldings'] = [];

    const assetBreakdownMap: Record<AssetType, number> = {
        Cash: 0, Bank: 0, Stock: 0, Crypto: 0, Retirement: 0,
        Gold: 0, Silver: 0, Merchandise: 0, Debt_Receivable: 0,
    };

    for (const asset of assets) {
        const { deductible, netZakatable, computedGrossInBase, pending } = calculateAssetNetValue(
            asset, settings, prices.exchangeRates, prices
        );
        if (pending) {
            pendingHoldings.push({ id: asset.id, name: asset.name, ticker: asset.ticker, value: computedGrossInBase });
        }

        totalGrossAssets += computedGrossInBase;
        totalDeductions += deductible;
        totalNetZakatableAssets += netZakatable;
        assetBreakdownMap[asset.type] += netZakatable;
    }

    // Liability deduction (converted to base currency)
    const totalLiabilities = liabilities.reduce((s, l) =>
        s + convertToBaseCurrency(l.totalAmount, l.currency, settings.baseCurrency, prices.exchangeRates), 0
    );
    const liabilityDeduction = calculateLiabilityDeduction(
        liabilities, settings.madhab, settings.baseCurrency, prices.exchangeRates
    );

    // Net zakatable wealth
    const interestDeduction = Math.max(0, interestToGiveAway);
    const netZakatableWealth = Math.max(0, totalNetZakatableAssets - liabilityDeduction - interestDeduction);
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
        interestToGiveAway: interestDeduction,
        netZakatableWealth,
        nisabThreshold,
        isAboveNisab,
        zakatRate,
        zakatDue,
        assetBreakdown,
        pendingHoldings,
        missingRates,
    };
}

