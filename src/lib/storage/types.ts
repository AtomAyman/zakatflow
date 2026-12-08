import type { Asset, DonationEntry, DonationPlan, HistoryEntry, InterestEntry, Liability, Settings } from '../types';

/**
 * Everything the app keeps for a user. Loaded once per session and held in
 * memory in the browser; never written to browser storage.
 */
export interface UserData {
    settings: Settings;
    assets: Asset[];
    liabilities: Liability[];
    history: HistoryEntry[];
    donations: DonationEntry[];
    donationPlans: DonationPlan[];
    interest: InterestEntry[];
}

/** A single change to save. Ops on the same record are coalesced client-side. */
export type ChangeOp =
    | { entity: 'settings'; action: 'upsert'; record: Settings }
    | { entity: 'assets'; action: 'upsert'; record: Asset }
    | { entity: 'liabilities'; action: 'upsert'; record: Liability }
    | { entity: 'history'; action: 'upsert'; record: HistoryEntry }
    | { entity: 'donations'; action: 'upsert'; record: DonationEntry }
    | { entity: 'donationPlans'; action: 'upsert'; record: DonationPlan }
    | { entity: 'interest'; action: 'upsert'; record: InterestEntry }
    | { entity: 'assets' | 'liabilities' | 'donations' | 'donationPlans' | 'interest'; action: 'delete'; key: string }
    | { entity: 'history'; action: 'delete'; key: string };

/** One row of the human-readable Summary tab, calculated by the app. */
export interface YearSummary {
    year: string;
    totalAssets: number;
    notZakatable: number;
    debtsDeducted: number;
    netZakatable: number;
    nisab: number;
    aboveNisab: boolean;
    zakatDue: number;
}

export interface SummaryPayload {
    baseCurrency: string;
    years: YearSummary[];
}

export interface StorageFile {
    /** Backend-specific file identifier. */
    id: string;
    /** Link the user can open to see their data. */
    url: string;
    /** Display name of the backend, e.g. "Google Sheets". */
    providerName: string;
}

/** Whose Zakat a sheet holds, from this user's point of view. */
export interface Person {
    fileId: string;
    /** me: the user's own sheet. managed: a sheet they created for someone. shared: someone shared theirs. */
    kind: 'me' | 'managed' | 'shared';
    name: string;
    /** False when shared view-only: the sheet is read, never written. */
    canEdit: boolean;
    ownerEmail?: string;
}

export interface LoadResult {
    file: StorageFile;
    data: UserData;
    /** True when the file was just created or upgraded, so the Summary tab needs filling. */
    summaryStale: boolean;
    person: Pick<Person, 'kind' | 'name' | 'canEdit'>;
}

export interface RepairReport {
    tabsCreated: string[];
    columnsAdded: string[];
    rowsFixed: number;
}

/**
 * A place user data lives (Google Sheets today; Excel on OneDrive later).
 * Implementations run on the server with the signed-in user's credentials.
 */
export interface StorageProvider {
    /** Find (or create) the user's file, upgrade it if needed, and read everything. */
    load(fileId?: string): Promise<LoadResult>;
    /** Sheets of people this user manages or that were shared with them (not their own). */
    listPeople(): Promise<Person[]>;
    /** Create a sheet for someone this user manages. */
    createPerson(name: string): Promise<Person>;
    /** Validate a sheet picked in Google's file picker. */
    checkPicked(fileId: string): Promise<Person>;
    /** Apply a batch of changes and refresh the Summary in as few API calls as possible. */
    applyChanges(fileId: string, ops: ChangeOp[], summary?: SummaryPayload): Promise<void>;
    /** Restore missing tabs/columns, formatting and protection without touching data. */
    repair(fileId: string): Promise<RepairReport>;
}

export type StorageErrorCode = 'REAUTH' | 'NOT_FOUND' | 'RATE_LIMITED' | 'INVALID' | 'UNKNOWN';

export class StorageError extends Error {
    constructor(public code: StorageErrorCode, message: string) {
        super(message);
        this.name = 'StorageError';
    }
}
