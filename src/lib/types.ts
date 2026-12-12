// ─── Enums ────────────────────────────────────────────────

export type Madhab = 'Hanafi' | 'Shafi' | 'Maliki' | 'Hanbali';
export type NisabStandard = 'Gold' | 'Silver';
export type CalcBasis = 'Hijri' | 'Gregorian';

// Common currencies — assets/liabilities can use any string code
export const CURRENCIES = [
  'USD', 'CAD', 'GBP', 'EUR', 'PKR', 'INR', 'SAR', 'AED', 'BDT', 'EGP', 'TRY', 'MYR',
] as const;
export type CurrencyCode = (typeof CURRENCIES)[number];

export type AssetType =
  | 'Cash'
  | 'Bank'
  | 'Stock'
  | 'Crypto'
  | 'Retirement'
  | 'Gold'
  | 'Silver'
  | 'Merchandise'
  | 'Debt_Receivable'
  | 'Real_Estate';

export type StockHoldingType = 'Short_Term' | 'Long_Term';
export type RetirementType = 'Mandatory' | 'Voluntary';
export type CryptoIntent = 'Currency' | 'Resale' | 'Platform_Token';
export type ZakatMethod = 'Market' | 'Passive_Proxy' | 'Manual' | 'Commodity_ETF' | 'Filings';
// Which filings-based formula produced zakatableAssetPercent (see lib/stock-zakat)
export type FilingsMethod = 'Asset_Ratio' | 'Per_Share';
export type WeightUnit = 'grams' | 'troy_oz' | 'tola';

export type RetirementAccountType =
  | 'Taxable_401k'
  | 'Taxable_RRSP'
  | 'NonTaxable_Roth'
  | 'NonTaxable_TFSA'
  | 'NonTaxable_Brokerage';

export type LiabilityType =
  | 'Mortgage'
  | 'Utility_Bills'
  | 'Medical_Bills'
  | 'Credit_Balance'
  | 'Personal_Loan'
  | 'Student_Loan'
  | 'Commercial_Loan'
  | 'Dowry'
  | 'Salary_Service_Fee'
  | 'Other';

// ─── Settings ─────────────────────────────────────────────

// ─── Calculation rules ────────────────────────────────────
// Each rule can be set on its own. Unset means "follow my madhab" (jewelry,
// debts) or the Guide's default (retirement). Presets set several at once.

/** When retirement Zakat is due (methodology/accounts.md §2: A, B, C). */
export type RetirementApproach = 'Yearly' | 'Deferred' | 'Penalty_Free';
/** What retirement Zakat is paid on. */
export type RetirementBasis = 'Holdings' | 'Accessible';
export type JewelryRule = 'Zakatable' | 'Exempt';
export type DebtRule = 'Twelve_Months' | 'Due_Now';
export type PresetId = 'AMJA' | 'Joe_Bradford';

export interface Settings {
  madhab: Madhab;
  retirementApproach?: RetirementApproach; // default Yearly (the Guide)
  retirementBasis?: RetirementBasis;       // default Holdings (the Guide)
  jewelryRule?: JewelryRule;               // default from madhab
  debtRule?: DebtRule;                     // default from madhab
  preset?: PresetId;                       // the scholar/body the user follows
  nisabStandard: NisabStandard;
  calculationBasis: CalcBasis;
  baseCurrency: string; // any currency code
  anniversaryHijri?: string; // "M-D" e.g. "9-1" for 1st Ramadan
  incomeLevel?: number; // annual income for marginal tax estimation
  stateProvince?: string; // US state or Canadian province code
  isUnderRetirementAge?: boolean; // for early withdrawal penalty
  // Set in onboarding (sheet layout v4)
  country?: Country;
  /** Opted in to Zakat-date reminder emails (sent once Phase 3 reminders ship). */
  remindersOptIn?: boolean;
  /** Comma-separated OwnedCategory keys picked in "What do you own?". */
  ownedCategories?: string;
  /** YYYY-MM-DD; unset means the setup wizard hasn't been finished. */
  setupCompletedAt?: string;
  /**
   * The user's own exchange rates, "PKR=0.0049; EGP=0.028": the base-currency
   * value of one unit. Used where no published rate exists, and win over it.
   */
  fxRates?: string;
  /** YYYY-MM-DD: wealth fell below the Nisab and no Zakat year is running
   *  until it reaches the Nisab again (see lib/hawl.ts). */
  hawlPausedSince?: string;
  /** YYYY-MM-DD: when the user last reported a drop below the Nisab. */
  nisabDropReportedOn?: string;
}

export type Country = 'CA' | 'US' | 'UK' | 'Other';

export const DEFAULT_SETTINGS: Settings = {
  madhab: 'Hanafi',
  nisabStandard: 'Gold',
  calculationBasis: 'Hijri',
  baseCurrency: 'USD',
  isUnderRetirementAge: true,
};

// ─── Assets ───────────────────────────────────────────────

// ─── Joint ownership ──────────────────────────────────────
// Zakat follows ownership, not the name on the account (the Guide): each
// co-owner owes on their own share, against their own Nisab. When the split
// can't be told apart, the Guide uses 50/50.

export type Ownership = 'Sole' | 'Joint';

/** Whether the co-owner has Zakat due this year (their own wealth reaches Nisab). */
export type CoOwnerZakatStatus = 'Due' | 'Not_Due' | 'Unsure';

export const DEFAULT_JOINT_SHARE = 50;

export interface JointOwnership {
  ownership?: Ownership;      // default 'Sole'
  ownershipShare?: number;    // your share, 0-100, when Joint (default 50)
  coOwnerName?: string;
}

export interface Asset extends JointOwnership {
  id: string;
  zakatYear: string;          // e.g. "2025" — which Zakat year this asset belongs to
  type: AssetType;
  name: string;
  currency: string;           // currency code for this asset
  grossValue: number;         // value in asset's own currency
  zakatMethod: ZakatMethod;
  valuationPercent: number;   // 100 for Market, custom for others

  // Stock-specific
  stockHoldingType?: StockHoldingType;
  ticker?: string;
  quantity?: number;
  zakatableAssetPercent?: number; // for long-term: % of company assets that are zakatable

  // Filings-based (zakatMethod === 'Filings'): evidence for the percentage above
  filingsMethod?: FilingsMethod;
  filingPeriodEnd?: string;   // balance-sheet date used, YYYY-MM-DD
  filingAccession?: string;   // SEC accession number of the filing

  // Retirement-specific
  retirementType?: RetirementType;
  retirementAccountType?: RetirementAccountType;

  // Gold/Silver-specific
  goldPurity?: number;        // 24, 22, 18
  weightGrams?: number;       // weight stored in grams (converted from any unit)
  weightUnit?: WeightUnit;    // original input unit
  isJewelry?: boolean;
  isETF?: boolean;            // Gold/Silver ETF — use direct dollar value, no weight

  // Crypto-specific
  cryptoIntent?: CryptoIntent;

  // Real estate: Zakatable only when held to sell. A home or rental isn't;
  // saved rent is already counted in cash and bank balances.
  isForSale?: boolean;

  // Debt receivable
  debtStrength?: 'Strong' | 'Weak' | 'Intermediate';

  // Interest: the account pays interest that must be given away (see InterestEntry)
  earnsInterest?: boolean;

  // Exchange rate locked when the value was entered (see zakat-data/currency
  // withRateLock): the value in the home currency doesn't move on each open.
  lockedRate?: number;        // home-currency units per 1 unit of `currency`
  lockedRateTo?: string;      // home currency when locked
  lockedRateDate?: string;    // YYYY-MM-DD
  lockedRateSource?: string;  // 'Published rate' | 'Market rate' | 'Your rate'
  lockedRateOfficial?: boolean;
  lockedRateNote?: string;    // e.g. "GBP 1 = CAD 1.7857 (European Central Bank reference rate, 2026-12-02)"
  // Joint accounts: you also pay the co-owner's Zakat on their share,
  // with their permission. Never counted toward your own Nisab.
  payForCoOwner?: boolean;
  coOwnerZakatStatus?: CoOwnerZakatStatus;

  // Computed (in base currency)
  deductibleTaxPenalty: number;
  netZakatableValue: number;
}

// ─── Liabilities ──────────────────────────────────────────

export interface Liability extends JointOwnership {
  id: string;
  zakatYear: string;          // e.g. "2025"
  type: LiabilityType;
  name: string;
  currency: string;
  totalAmount: number;
  monthlyPayment: number;
  /** Part of monthlyPayment that is interest. Not deducted from Zakatable
   *  wealth. 0 = confirmed interest-free; unset = not entered. */
  monthlyInterest?: number;
  isImmediate?: boolean;     // for short-term/immediate debts
  // Exchange rate locked when the amount was entered (same as Asset).
  lockedRate?: number;
  lockedRateTo?: string;
  lockedRateDate?: string;
  lockedRateSource?: string;
  lockedRateOfficial?: boolean;
  lockedRateNote?: string;
}

// ─── Donation Entry ──────────────────────────────────────

/**
 * One allocation of money to one recipient. A payment split across several
 * charities is several entries sharing a `paymentId`; an instalment of a
 * payment plan also carries the plan's `planId`.
 *
 * 'Interest' = interest given away (purification). It is not Zakat and not
 * Sadaqah: it never counts toward Zakat due and carries no expectation of reward.
 */
export type DonationCategory = 'Zakat' | 'Sadaqah' | 'Interest' | 'Other';

export interface DonationEntry {
  id: string; // Unique identifier for the donation
  zakatYear?: string; // e.g. "2025" — which Zakat year this payment counts toward
  date: string;
  amount: number;
  recipient: string;
  notes: string;
  category: DonationCategory;
  /** Groups the allocations of one payment (several recipients, one payment). */
  paymentId?: string;
  /** Set when the payment is an instalment of a donation plan. */
  planId?: string;
}

// ─── Donation plans (pay once or in instalments) ─────────

export type PlanFrequency = 'once' | 'weekly' | 'biweekly' | 'semimonthly' | 'monthly' | 'quarterly';

export interface DonationPlan {
  id: string;
  zakatYear: string;           // the Zakat year this plan pays toward
  category: Exclude<DonationCategory, 'Other'>;
  totalAmount: number;         // in base currency
  frequency: PlanFrequency;
  startDate: string;           // YYYY-MM-DD, first instalment
  numberOfPayments: number;    // 1 for 'once'
  status: 'active' | 'completed' | 'cancelled';
  notes: string;
}

// ─── Interest earned (to be given away in full) ──────────

export interface InterestEntry {
  id: string;
  zakatYear: string;           // Zakat year the interest was earned in
  date: string;                // statement date / end of the period
  assetId?: string;            // account it was earned on, if recorded on an asset
  accountName: string;
  currency: string;
  amount: number;              // in `currency`
  period: 'month' | 'year' | 'other';
  notes: string;
}

// ─── History ──────────────────────────────────────────────

export interface HistoryEntry {
  year: string;
  dateFinalized: string;
  totalAssets: number;
  totalLiabilities: number;
  netZakatable: number;
  nisabThresholdUsed: number;
  zakatPaid: number;
  recipientsList: string; // JSON string of DonationEntry[]
  donations?: DonationEntry[];
}

// ─── Dashboard Summary ───────────────────────────────────

export interface OnBehalfLine {
  coOwnerName: string;
  status: CoOwnerZakatStatus;
  zakatableValue: number;      // their share, base currency
  amount: number;              // zakatableValue × Zakat rate
}

export interface DashboardSummary {
  totalGrossAssets: number;
  totalDeductions: number;
  totalNetZakatableAssets: number;
  totalLiabilities: number;
  liabilityDeduction: number;
  /** Interest held but not yet given away: not the owner's wealth, so not Zakatable. */
  interestToGiveAway: number;
  netZakatableWealth: number;
  nisabThreshold: number;
  isAboveNisab: boolean;
  zakatRate: number;
  zakatDue: number;            // your own Zakat only
  /** Retirement Zakat worked out this year but paid on access (approach B). Not in zakatDue. */
  deferredZakat: number;
  /** Zakat you pay for co-owners of joint accounts, one line per co-owner. */
  onBehalf: OnBehalfLine[];
  onBehalfZakatDue: number;    // lines whose co-owner has Zakat due
  onBehalfOptional: number;    // lines marked Not_Due/Unsure: optional giving
  assetBreakdown: { type: AssetType; value: number; color: string }[];
  /**
   * Long-term holdings whose Zakatable share isn't known yet. They count as 0
   * in the figures above, so Zakat due is a minimum until each is resolved.
   */
  pendingHoldings: { id: string; name: string; ticker?: string; value: number }[];
  /** Currencies in this year's data with no exchange rate (counted as 0 until one is added). */
  missingRates?: string[];
  /** Gold or silver price couldn't be loaded: Nisab and Zakat due aren't worked out. */
  pricesMissing?: boolean;
}

// ─── Price Data ──────────────────────────────────────────

export interface PriceData {
  goldPerGram: number;        // in USD
  silverPerGram: number;      // in USD
  exchangeRates: Record<string, number>; // rates to USD (e.g. { CAD: 0.74, EUR: 1.08 })
  lastUpdated: string;
}

/** Whether today's gold and silver prices are known. Without them Nisab can't be worked out. */
export function metalPricesKnown(p: Pick<PriceData, 'goldPerGram' | 'silverPerGram'> | null | undefined): boolean {
  return !!p && p.goldPerGram > 0 && p.silverPerGram > 0;
}

/** Used until live prices load. Metal prices of 0 mean "not known": Nisab isn't worked out. */
export const DEFAULT_PRICES: PriceData = {
  goldPerGram: 0,
  silverPerGram: 0,
  exchangeRates: { USD: 1 },
  lastUpdated: '',
};
