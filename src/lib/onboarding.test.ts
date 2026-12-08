import { describe, it, expect } from 'vitest';
import {
    answersFromSettings,
    applyAnswers,
    currencyForCountry,
    parseOwned,
    serializeOwned,
    setupRoute,
    stepProblems,
    suggestedAssetTypes,
    type SetupAnswers,
} from './onboarding';
import { DEFAULT_SETTINGS, type Settings } from './types';

const answers: SetupAnswers = {
    country: 'CA',
    baseCurrency: 'CAD',
    madhab: 'Hanafi',
    nisabStandard: 'Silver',
    calculationBasis: 'Hijri',
    hijriMonth: 9,
    hijriDay: 1,
    stateProvince: 'ON',
    remindersOptIn: true,
    owned: ['investments', 'cash'],
};

describe('setup wizard', () => {
    it('turns answers into settings and stamps the date', () => {
        const s = applyAnswers(DEFAULT_SETTINGS, answers, '2026-12-02');
        expect(s).toMatchObject({
            country: 'CA',
            baseCurrency: 'CAD',
            nisabStandard: 'Silver',
            anniversaryHijri: '9-1',
            stateProvince: 'ON',
            remindersOptIn: true,
            ownedCategories: 'cash,investments',
            setupCompletedAt: '2026-12-02',
        });
    });

    it('keeps an existing Hijri date when switching to the Gregorian year', () => {
        const before: Settings = { ...DEFAULT_SETTINGS, anniversaryHijri: '1-10' };
        const s = applyAnswers(before, { ...answers, calculationBasis: 'Gregorian', hijriMonth: undefined, hijriDay: undefined }, '2026-12-02');
        expect(s.calculationBasis).toBe('Gregorian');
        expect(s.anniversaryHijri).toBe('1-10');
    });

    it('round-trips saved settings back into answers', () => {
        const s = applyAnswers(DEFAULT_SETTINGS, answers, '2026-12-02');
        const back = answersFromSettings(s);
        expect(back).toMatchObject({ hijriMonth: 9, hijriDay: 1, owned: ['cash', 'investments'], country: 'CA' });
    });

    it('ignores unknown or malformed values from a hand-edited sheet', () => {
        expect(parseOwned('cash, yachts ,crypto,')).toEqual(['cash', 'crypto']);
        expect(answersFromSettings({ ...DEFAULT_SETTINGS, anniversaryHijri: '13-40' })).toMatchObject({ hijriMonth: undefined, hijriDay: undefined });
        expect(serializeOwned([])).toBe('');
    });

    it('asks for a Hijri date only when the Hijri calendar is used', () => {
        expect(stepProblems('date', { ...answers, hijriMonth: undefined })).toHaveLength(1);
        expect(stepProblems('date', { ...answers, calculationBasis: 'Gregorian', hijriMonth: undefined })).toHaveLength(0);
        expect(stepProblems('location', { ...answers, baseCurrency: '' })).toHaveLength(1);
        expect(stepProblems('welcome', answers)).toHaveLength(0);
    });

    it('sends only new users through the wizard', () => {
        expect(setupRoute(DEFAULT_SETTINGS, false)).toBe('wizard');
        expect(setupRoute(DEFAULT_SETTINGS, true)).toBe('prompt');
        expect(setupRoute({ ...DEFAULT_SETTINGS, setupCompletedAt: '2026-12-02' }, false)).toBe('none');
    });

    it('suggests asset types from the checklist in a stable order', () => {
        expect(suggestedAssetTypes(['money_owed', 'cash'])).toEqual(['Cash', 'Bank', 'Debt_Receivable']);
        expect(currencyForCountry('UK')).toBe('GBP');
        expect(currencyForCountry('Other')).toBe('USD');
    });
});
