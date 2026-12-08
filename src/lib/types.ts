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
}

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
  isImmediate?: boolean;     // for short-term/immediate debts
}

// ─── Donation Entry ──────────────────────────────────────

export interface DonationEntry {
  id: string; // Unique identifier for the donation
  zakatYear?: string; // e.g. "2025" — which Zakat year this payment counts toward
  date: string;
  amount: number;
  recipient: string;
  notes: string;
  category: 'Zakat' | 'Sadaqah' | 'Other';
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
}

// ─── Price Data ──────────────────────────────────────────

export interface PriceData {
  goldPerGram: number;        // in USD
  silverPerGram: number;      // in USD
  exchangeRates: Record<string, number>; // rates to USD (e.g. { CAD: 0.74, EUR: 1.08 })
  lastUpdated: string;
}

export const DEFAULT_PRICES: PriceData = {
  goldPerGram: 88,
  silverPerGram: 1.05,
  exchangeRates: { USD: 1 },
  lastUpdated: '',
};
