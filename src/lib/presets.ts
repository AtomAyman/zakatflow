// Presets: "I follow [scholar or body]". A preset sets only the settings that
// scholar has a published, sourced ruling on; every other setting stays the
// user's own choice. Never add a value here without a source. Unconfirmed
// rulings go in `toConfirm`, not in `rules`, until checked.
//
// Sources and open items: zakatfolio-backend docs/methodology/presets.md.

import type { PresetId, Settings } from './types';

export type PresetSetting = 'retirementApproach' | 'retirementBasis' | 'jewelryRule' | 'debtRule' | 'nisabStandard';

export interface PresetRule<K extends PresetSetting = PresetSetting> {
    setting: K;
    value: NonNullable<Settings[K]>;
    /** What the ruling says, in plain words. */
    summary: string;
    source: { label: string; url?: string; quote?: string };
    /** 'primary': the scholar's or body's own text. 'secondary': reported by others; check before relying on it. */
    sourceType: 'primary' | 'secondary';
}

export interface Preset {
    id: PresetId;
    name: string;
    description: string;
    rules: PresetRule[];
    /** Settings this preset does not set yet: the user chooses. */
    toConfirm: PresetSetting[];
}

export const PRESETS: Record<PresetId, Preset> = {
    AMJA: {
        id: 'AMJA',
        name: 'AMJA',
        description: 'Assembly of Muslim Jurists of America',
        rules: [
            {
                setting: 'retirementApproach',
                value: 'Yearly',
                summary: 'Retirement accounts are Zakatable every year.',
                source: {
                    label: 'AMJA fatwa: Zakat and the 401k retirement plan',
                    url: 'https://www.amjaonline.org/fatwa/en/23284/zakat-and-the-401k-retirement-plan',
                    quote: 'The zakatable amount is the accessible portion, after deducting any penalty and taxes due on withdrawal.',
                },
                sourceType: 'secondary',
            },
            {
                setting: 'retirementBasis',
                value: 'Accessible',
                summary: 'Paid on what you could withdraw today, after the early-withdrawal penalty and income tax.',
                source: {
                    label: 'AMJA fatwa: Zakat and the 401k retirement plan',
                    url: 'https://www.amjaonline.org/fatwa/en/23284/zakat-and-the-401k-retirement-plan',
                    quote: 'The zakatable amount is the accessible portion, after deducting any penalty and taxes due on withdrawal.',
                },
                sourceType: 'secondary',
            },
        ],
        toConfirm: ['nisabStandard', 'jewelryRule', 'debtRule'],
    },
    Joe_Bradford: {
        id: 'Joe_Bradford',
        name: 'Sh. Joe Bradford',
        description: 'Author of Simple Zakat Guide',
        rules: [
            {
                setting: 'retirementApproach',
                value: 'Penalty_Free',
                summary: 'No Zakat on a retirement account while a withdrawal penalty applies; pay yearly once you can withdraw without one.',
                source: {
                    label: 'Sh. Joe Bradford, as quoted in our methodology (retirement accounts)',
                    quote: 'Zakat is not due on your retirement account … until it is time to cash out without penalty.',
                },
                sourceType: 'secondary',
            },
        ],
        toConfirm: ['retirementBasis', 'nisabStandard', 'jewelryRule', 'debtRule'],
    },
};

export const PRESET_LIST: Preset[] = Object.values(PRESETS);

/** Settings with a preset applied: its rules win, everything else is kept. */
export function applyPreset(settings: Settings, id: PresetId | undefined): Settings {
    if (!id) return { ...settings, preset: undefined };
    const preset = PRESETS[id];
    const next: Settings = { ...settings, preset: id };
    for (const rule of preset.rules) {
        (next as unknown as Record<string, unknown>)[rule.setting] = rule.value;
    }
    return next;
}

/** True when a setting differs from what the chosen preset says (the user changed it). */
export function departsFromPreset(settings: Settings, setting: PresetSetting): boolean {
    if (!settings.preset) return false;
    const rule = PRESETS[settings.preset].rules.find((r) => r.setting === setting);
    return !!rule && settings[setting] !== rule.value;
}
