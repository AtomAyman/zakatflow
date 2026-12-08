import { afterEach, describe, expect, it } from 'vitest';
import { describeLock, itemToBase, lockFor, needsRelock, setPublishedLocker, withRateLock } from './currency';
import { toZakatAsset, toZakatLiability } from './adapter';
import { calculateDashboard } from '../zakat-engine';
import { useZakatStore } from '../store';
import { DEFAULT_PRICES, DEFAULT_SETTINGS, type Asset, type Liability, type PriceData, type Settings } from '../types';

const rates = { USD: 1, CAD: 0.72, GBP: 1.28 };
const ctx = { base: 'CAD', rates, asOf: '2026-12-03T01:00:00Z' };
const amounts = (a: Asset) => [a.grossValue];

const asset = (over: Partial<Asset> = {}): Asset => ({
    id: 'a1',
    zakatYear: '2026',
    type: 'Bank',
    name: 'UK savings',
    currency: 'GBP',
    grossValue: 1000,
    zakatMethod: 'Market',
    valuationPercent: 100,
    deductibleTaxPenalty: 0,
    netZakatableValue: 0,
    ...over,
});

describe('locking a rate when an amount is entered', () => {
    it('locks today\'s rate into the home currency', () => {
        const a = withRateLock(asset(), undefined, amounts, ctx);
        expect(a.lockedRate).toBeCloseTo(1.28 / 0.72, 6);
        expect(a).toMatchObject({ lockedRateTo: 'CAD', lockedRateDate: '2026-12-03', lockedRateSource: 'Market rate' });
    });

    it('keeps the lock when rates move and nothing about the amount changed', () => {
        const locked = withRateLock(asset(), undefined, amounts, ctx);
        const later = { ...ctx, rates: { ...rates, GBP: 1.4 }, asOf: '2027-01-10' };
        const renamed = withRateLock({ ...locked, name: 'Renamed' }, locked, amounts, later);
        expect(renamed.lockedRate).toBe(locked.lockedRate);
        expect(renamed.lockedRateDate).toBe('2026-12-03');
        // Opening the app later values it the same way.
        expect(itemToBase(1000, renamed, 'CAD', later.rates)).toBeCloseTo(1000 * (1.28 / 0.72), 6);
        expect(needsRelock(renamed, later)).toBe(false);
    });

    it('locks a new rate when the amount or currency is edited', () => {
        const locked = withRateLock(asset(), undefined, amounts, ctx);
        const later = { ...ctx, rates: { ...rates, GBP: 1.4 }, asOf: '2027-01-10' };
        const edited = withRateLock({ ...locked, grossValue: 1200 }, locked, amounts, later);
        expect(edited.lockedRate).toBeCloseTo(1.4 / 0.72, 6);
        expect(edited.lockedRateDate).toBe('2027-01-10');
        const toUsd = withRateLock({ ...locked, currency: 'USD' }, locked, amounts, later);
        expect(toUsd.lockedRate).toBeCloseTo(1 / 0.72, 6);
    });

    it('uses the user\'s own rate first, and marks it', () => {
        const a = withRateLock(asset({ currency: 'PKR' }), undefined, amounts, { ...ctx, fxRates: 'PKR=0.0049' });
        expect(a).toMatchObject({ lockedRate: 0.0049, lockedRateSource: 'Your rate' });
    });

    it('never locks a guess: no rate means no lock', () => {
        expect(lockFor('PKR', 'CAD', rates, undefined)).toBeNull();
        const a = withRateLock(asset({ currency: 'PKR' }), undefined, amounts, ctx);
        expect(a.lockedRate).toBeUndefined();
        expect(itemToBase(1000, a, 'CAD', rates)).toBe(0);
    });

    it('carries no lock for an amount in the home currency', () => {
        const locked = withRateLock(asset(), undefined, amounts, ctx);
        const home = withRateLock({ ...locked, currency: 'CAD' }, locked, amounts, ctx);
        expect(home.lockedRate).toBeUndefined();
        expect(home.lockedRateTo).toBeUndefined();
    });

    it('ignores a lock into an old home currency until it is re-locked', () => {
        const locked = withRateLock(asset(), undefined, amounts, ctx);
        expect(itemToBase(1000, locked, 'USD', rates)).toBeCloseTo(1280, 6);
        expect(needsRelock(locked, { base: 'USD', rates })).toBe(true);
        expect(describeLock(locked, 'USD')).toBeNull();
        expect(describeLock(locked, 'CAD')).toBe('1 GBP = 1.7778 CAD, locked 2026-12-03 (market rate)');
    });

    it('re-locks when the user changes their own rate', () => {
        const a = withRateLock(asset({ currency: 'PKR' }), undefined, amounts, { ...ctx, fxRates: 'PKR=0.0049' });
        expect(needsRelock(a, { ...ctx, fxRates: 'PKR=0.0049' })).toBe(false);
        expect(needsRelock(a, { ...ctx, fxRates: 'PKR=0.005' })).toBe(true);
    });
});

describe('the engines use the locked rate', () => {
    const settings: Settings = { ...DEFAULT_SETTINGS, baseCurrency: 'CAD' };
    const locked = withRateLock(asset(), undefined, amounts, ctx);

    it('the app engine values the item at its locked rate, not today\'s', () => {
        const prices: PriceData = { ...DEFAULT_PRICES, exchangeRates: { ...rates, GBP: 1.5 }, lastUpdated: '2027-01-10' };
        const d = calculateDashboard([locked], [], settings, prices);
        expect(d.totalGrossAssets).toBeCloseTo(1000 * (1.28 / 0.72), 4);
        expect(d.missingRates).toEqual([]);
    });

    it('a locked item needs no published rate', () => {
        const pkr = withRateLock(asset({ currency: 'PKR' }), undefined, amounts, { ...ctx, fxRates: 'PKR=0.0049' });
        const d = calculateDashboard([pkr], [], settings, { ...DEFAULT_PRICES, exchangeRates: rates, lastUpdated: 'x' });
        expect(d.missingRates).toEqual([]);
        expect(d.totalGrossAssets).toBeCloseTo(4.9, 6);
    });

    it('sends the lock to the whole-wealth engine', () => {
        expect(toZakatAsset(locked, settings, rates).value).toEqual({
            amount: 1000,
            currency: 'GBP',
            locked: { rate: locked.lockedRate, to: 'CAD', date: '2026-12-03', official: false, note: 'GBP 1 = CAD 1.7778 (market rate, 2026-12-03)' },
        });
        const debt: Liability = { id: 'l1', zakatYear: '2026', type: 'Personal_Loan', name: 'Loan', currency: 'GBP', totalAmount: 500, monthlyPayment: 50 };
        const lockedDebt = withRateLock(debt, undefined, (l) => [l.totalAmount, l.monthlyPayment], ctx);
        expect(toZakatLiability(lockedDebt, 'CAD')!.total.locked?.to).toBe('CAD');
        // A lock into another currency isn't sent.
        expect(toZakatAsset(locked, { ...settings, baseCurrency: 'USD' }, rates).value?.locked).toBeUndefined();
    });
});

describe('the store locks on save', () => {
    afterEach(() => useZakatStore.getState().reset());

    it('locks on add, keeps the lock on an unrelated edit, and re-locks on an amount edit', () => {
        const store = useZakatStore;
        store.setState({
            settings: { ...DEFAULT_SETTINGS, baseCurrency: 'CAD' },
            prices: { ...DEFAULT_PRICES, exchangeRates: rates, lastUpdated: '2026-12-03T01:00:00Z' },
        });
        store.getState().addAsset(asset());
        const added = store.getState().assets[0];
        expect(added.lockedRate).toBeCloseTo(1.28 / 0.72, 6);

        store.setState({ prices: { ...DEFAULT_PRICES, exchangeRates: { ...rates, GBP: 1.5 }, lastUpdated: '2027-01-10' } });
        store.getState().updateAsset({ ...asset(), name: 'Renamed' });
        expect(store.getState().assets[0].lockedRate).toBe(added.lockedRate);

        store.getState().updateAsset({ ...asset(), grossValue: 2000 });
        expect(store.getState().assets[0].lockedRate).toBeCloseTo(1.5 / 0.72, 6);
    });

    it('locks nothing before live rates have loaded', () => {
        useZakatStore.setState({ settings: { ...DEFAULT_SETTINGS, baseCurrency: 'CAD' }, prices: DEFAULT_PRICES });
        useZakatStore.getState().addAsset(asset());
        expect(useZakatStore.getState().assets[0].lockedRate).toBeUndefined();
    });
});

describe('published (official) rates', () => {
    afterEach(() => setPublishedLocker(null));

    it('locks at the backend\'s published rate when it has one, and keeps its source', () => {
        setPublishedLocker((from, to) =>
            from === 'GBP' && to === 'CAD'
                ? { rate: 1.7857, to: 'CAD', date: '2026-12-02', official: true, note: 'GBP 1 = CAD 1.7857 (European Central Bank reference rate, 2026-12-02)' }
                : null
        );
        const a = withRateLock(asset(), undefined, amounts, ctx);
        expect(a).toMatchObject({ lockedRate: 1.7857, lockedRateDate: '2026-12-02', lockedRateSource: 'Published rate', lockedRateOfficial: true });
        const sent = toZakatAsset(a, { ...DEFAULT_SETTINGS, baseCurrency: 'CAD' }, rates).value?.locked;
        expect(sent).toEqual({ rate: 1.7857, to: 'CAD', date: '2026-12-02', official: true, note: 'GBP 1 = CAD 1.7857 (European Central Bank reference rate, 2026-12-02)' });
        expect(describeLock(a, 'CAD')).toBe('1 GBP = 1.7857 CAD, locked 2026-12-02 (published rate)');
    });

    it('falls back to the market rate, marked unofficial, where nothing is published', () => {
        setPublishedLocker(() => null);
        const a = withRateLock(asset(), undefined, amounts, ctx);
        expect(a).toMatchObject({ lockedRateSource: 'Market rate', lockedRateOfficial: false });
    });

    it('the user\'s own rate still comes first', () => {
        setPublishedLocker(() => ({ rate: 9, to: 'CAD', date: '2026-12-02', official: true }));
        const a = withRateLock(asset({ currency: 'PKR' }), undefined, amounts, { ...ctx, fxRates: 'PKR=0.0049' });
        expect(a).toMatchObject({ lockedRate: 0.0049, lockedRateSource: 'Your rate', lockedRateOfficial: true });
    });
});
