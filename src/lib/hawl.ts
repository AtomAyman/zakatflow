// Mirrors zakatfolio-backend src/zakat/hawl.ts (keep the two in step), plus
// app helpers that turn the Hijri anniversary into dates and back.

// ─── Hawl after wealth drops below the Nisab (browser-safe) ──────────────
//
// The user tells the app that their wealth fell below the Nisab during the
// current Zakat year, when (if they know), and whether it has gone back above.
// This works out what that means for their Zakat year (hawl).
//
// The two rules below are the positions as generally reported for each school.
// They are NOT yet confirmed by Zakatfolio's scholar: see
// zakatfolio-backend docs/methodology/fiqh-review-queue.md, items H1 to H5. Until then the app
// should label the result as pending review.

import type { Madhab } from './types';
import { gregorianToHijri, hijriToGregorian } from './hijri-calendar';

/**
 * - "Start_And_End": only the start and end of the year count. A dip below the
 *   Nisab during the year doesn't restart it, as long as some wealth remained
 *   (usually attributed to the Ḥanafī school).
 * - "Continuous": wealth must stay at or above the Nisab all year. A dip
 *   restarts the year from the day it is back above the Nisab (usually
 *   attributed to the Shāfiʿī, Mālikī and Ḥanbalī schools).
 */
export type HawlRule = 'Start_And_End' | 'Continuous';

export function hawlRuleFor(madhab: Madhab, rule?: HawlRule): HawlRule {
    return rule ?? (madhab === 'Hanafi' ? 'Start_And_End' : 'Continuous');
}

export interface NisabDropReport {
    madhab: Madhab;
    /** Overrides the madhab default. */
    rule?: HawlRule;
    /** Start of the current Zakat year, YYYY-MM-DD. */
    hawlStart: string;
    /** Today, YYYY-MM-DD. */
    today: string;
    /** When wealth fell below the Nisab, YYYY-MM-DD. Left out when not known. */
    droppedOn?: string;
    /** Has it gone back above the Nisab since? */
    backAbove: 'yes' | 'no' | 'not_sure';
    /** When it went back above, YYYY-MM-DD (an estimate is fine). */
    backAboveOn?: string;
    /** Wealth fell to nothing at all, not just below the Nisab. */
    lostEverything?: boolean;
}

export type HawlStatus =
    /** The Zakat year carries on from the same start date. */
    | 'continues'
    /** A new Zakat year started on `hawlStart`. */
    | 'restarts'
    /** No Zakat year is running: it starts when wealth reaches the Nisab again. */
    | 'paused'
    /** We need a date (or a correction) before we can say. */
    | 'needs_date'
    /** The drop was before this Zakat year began, so it doesn't change it. */
    | 'outside_year';

export interface HawlDecision {
    status: HawlStatus;
    rule: HawlRule;
    /** The Zakat year start to use from now on (null while paused or unknown). */
    hawlStart: string | null;
    /** Plain-English reason, shown to the user. */
    explanation: string;
    /** What to ask the user next, when `status` is "needs_date". */
    ask?: string;
    /** Always true until the scholar has reviewed items H1–H5. */
    pendingScholarReview: true;
}

const DATE = /^\d{4}-\d{2}-\d{2}$/;
const valid = (d?: string) => !!d && DATE.test(d) && !Number.isNaN(Date.parse(`${d}T00:00:00Z`));

export function hawlAfterNisabDrop(r: NisabDropReport): HawlDecision {
    const rule = hawlRuleFor(r.madhab, r.rule);
    const out = (status: HawlStatus, hawlStart: string | null, explanation: string, ask?: string): HawlDecision => ({
        status,
        rule,
        hawlStart,
        explanation,
        ...(ask ? { ask } : {}),
        pendingScholarReview: true,
    });
    const needs = (ask: string) => out('needs_date', null, 'We need a date to work out your Zakat year.', ask);

    if (!valid(r.hawlStart) || !valid(r.today)) throw new Error('hawlStart and today must be dates (YYYY-MM-DD).');
    if (r.droppedOn !== undefined) {
        if (!valid(r.droppedOn)) return needs('Enter the date your wealth fell below the Nisab as a full date, or leave it blank if you don’t know.');
        if (r.droppedOn > r.today) return needs('The date your wealth fell below the Nisab is in the future. Check the date.');
        if (r.droppedOn < r.hawlStart) {
            return out('outside_year', r.hawlStart, 'That was before your current Zakat year began, so it doesn’t change this year.');
        }
    }
    if (r.backAbove === 'yes' && r.backAboveOn !== undefined) {
        if (!valid(r.backAboveOn)) return needs('Enter the date your wealth went back above the Nisab as a full date.');
        if (r.backAboveOn > r.today) return needs('The date your wealth went back above the Nisab is in the future. Check the date.');
        if (r.droppedOn && r.backAboveOn < r.droppedOn) return needs('Your wealth can’t have gone back above the Nisab before it fell below. Check both dates.');
    }

    if (rule === 'Start_And_End' && !r.lostEverything) {
        return out(
            'continues',
            r.hawlStart,
            r.backAbove === 'no'
                ? 'Your Zakat year carries on. Under your rule only the start and end of the year count, so if you’re still below the Nisab on your Zakat date, no Zakat is due this year.'
                : 'Your Zakat year carries on. Under your rule a dip below the Nisab during the year doesn’t restart it, as long as some wealth remained.'
        );
    }

    const why = rule === 'Start_And_End'
        ? 'Your wealth fell to nothing, which ends the Zakat year even under your rule.'
        : 'Under your rule your wealth must stay at or above the Nisab for the whole year, so the dip ends this Zakat year.';
    if (r.backAbove === 'no') {
        return out('paused', null, `${why} A new one starts the day your wealth reaches the Nisab again. Come back and tell us when it does.`);
    }
    if (r.backAbove === 'not_sure') {
        return needs('Do you know roughly when your wealth went back above the Nisab? A bank statement can help. An estimate is fine.');
    }
    if (!r.backAboveOn) return needs('Roughly when did your wealth go back above the Nisab? An estimate is fine.');
    return out('restarts', r.backAboveOn, `${why} Your new Zakat year started on ${r.backAboveOn}, when your wealth went back above the Nisab.`);
}

// ─── App helpers ──────────────────────────────────────────

const iso = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
export const todayIso = () => iso(new Date());

/** Start of the Zakat year running on `today`: the last time the Hijri
 *  anniversary ("M-D") passed, on or before today. */
export function currentHawlStart(anniversaryHijri: string | undefined, today = new Date()): string | null {
    if (!anniversaryHijri) return null;
    const [m, d] = anniversaryHijri.split('-').map(Number);
    if (!m || !d) return null;
    const h = gregorianToHijri(today);
    let start = hijriToGregorian({ year: h.year, month: m, day: d });
    if (iso(start) > iso(today)) start = hijriToGregorian({ year: h.year - 1, month: m, day: d });
    return iso(start);
}

/** The Hijri anniversary ("M-D") of a Gregorian date, YYYY-MM-DD. */
export function anniversaryOf(date: string): string {
    const [y, mo, d] = date.split('-').map(Number);
    const h = gregorianToHijri(new Date(y, mo - 1, d));
    return `${h.month}-${h.day}`;
}
