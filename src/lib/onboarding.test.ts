import { describe, it, expect } from 'vitest';
import {
    SETUP_STEPS,
    answersFromSettings,
    applyAnswers,
    currencyForCountry,
    parseOwned,
    serializeOwned,
    setupRoute,
    stepProblems,
    suggestedAssetTypes,
    zakatDateIcs,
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
    rules: {},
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
        expect(stepProblems('storage', { ...answers, baseCurrency: '' })).toHaveLength(1);
        expect(stepProblems('done', answers)).toHaveLength(0);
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

    it('uses 1 Ramadan, or no date, from the date step', () => {
        expect(applyAnswers(DEFAULT_SETTINGS, { ...answers, dateMode: 'ramadan', hijriMonth: undefined }, '2026-12-02').anniversaryHijri).toBe('9-1');
        expect(stepProblems('date', { ...answers, dateMode: 'unsure', hijriMonth: undefined })).toHaveLength(0);
    });

    it('records debts due this year and keeps it on reload', () => {
        const s = applyAnswers(DEFAULT_SETTINGS, { ...answers, hasDebts: true }, '2026-12-02');
        expect(s.ownedCategories).toBe('cash,investments,debts');
        expect(answersFromSettings(s)).toMatchObject({ hasDebts: true, owned: ['cash', 'investments'] });
    });

    it('leaves setup unfinished when saved for later', () => {
        expect(applyAnswers(DEFAULT_SETTINGS, answers, undefined).setupCompletedAt).toBeUndefined();
    });

    it('makes a calendar file for the Zakat date', () => {
        const ics = zakatDateIcs(new Date(2027, 1, 8), 'https://zakatfolio.com', new Date('2026-12-08T00:00:00Z'));
        expect(ics).toContain('DTSTART;VALUE=DATE:20270208');
        expect(ics).toContain('DTEND;VALUE=DATE:20270209');
        expect(ics).toContain('TRIGGER:-P14D');
    });
});

describe('scholar and rules step', () => {
    it('keeps the defaults when nothing is chosen, clearing rules set earlier', () => {
        const before = { ...DEFAULT_SETTINGS, preset: 'AMJA' as const, retirementBasis: 'Accessible' as const };
        const s = applyAnswers(before, answers, '2026-12-08');
        expect(s.preset).toBeUndefined();
        expect(s.retirementBasis).toBeUndefined();
    });

    it('saves a chosen preset and its rules, and starts from them when re-run', () => {
        const s = applyAnswers(DEFAULT_SETTINGS, { ...answers, rules: { preset: 'Joe_Bradford', retirementApproach: 'Penalty_Free' } }, '2026-12-08');
        expect(s).toMatchObject({ preset: 'Joe_Bradford', retirementApproach: 'Penalty_Free', madhab: 'Hanafi' });
        expect(answersFromSettings(s).rules).toMatchObject({ preset: 'Joe_Bradford', retirementApproach: 'Penalty_Free' });
    });

    it('is part of the madhab step, keeping the five brand steps', () => {
        const ids = SETUP_STEPS.map((x) => x.id).filter((id) => id !== 'done');
        expect(ids).toEqual(['storage', 'madhab', 'date', 'nisab', 'owned']);
    });
});
