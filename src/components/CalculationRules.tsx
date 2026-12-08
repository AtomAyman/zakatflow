'use client';

import type { DebtRule, JewelryRule, PresetId, RetirementApproach, RetirementBasis, Settings } from '@/lib/types';
import { resolveRules } from '@/lib/zakat-engine';
import { applyPreset, departsFromPreset, PRESET_LIST, PRESETS, type PresetSetting } from '@/lib/presets';
import { ExternalLink } from 'lucide-react';

const SETTING_LABELS: Record<PresetSetting, string> = {
    retirementApproach: 'Retirement accounts: when',
    retirementBasis: 'Retirement accounts: on what',
    jewelryRule: 'Worn jewelry',
    debtRule: 'Debts deducted',
    nisabStandard: 'Nisab standard',
};

interface Choice<T extends string> { value: T; label: string; desc: string }

const RETIREMENT_APPROACHES: Choice<RetirementApproach>[] = [
    { value: 'Yearly', label: 'Pay every year', desc: 'Voluntary accounts (401k, IRA, RRSP) are Zakatable yearly. The Guide’s default.' },
    { value: 'Deferred', label: 'Note it yearly, pay on access', desc: 'Worked out every year and shown, but paid when you take the money out.' },
    { value: 'Penalty_Free', label: 'Not until penalty-free', desc: 'No Zakat while an early-withdrawal penalty applies (uses “Under retirement age” below).' },
];

const RETIREMENT_BASES: Choice<RetirementBasis>[] = [
    { value: 'Holdings', label: 'Zakatable holdings', desc: 'The Zakatable part of the investments inside, after the cost of withdrawing. The Guide’s default.' },
    { value: 'Accessible', label: 'Accessible cash value', desc: 'Everything you could withdraw today, after the penalty and income tax.' },
];

const JEWELRY_RULES: Choice<JewelryRule>[] = [
    { value: 'Zakatable', label: 'Zakatable', desc: 'Gold and silver jewelry is Zakatable even if worn (Hanafi).' },
    { value: 'Exempt', label: 'Exempt if worn', desc: 'Jewelry you wear is exempt (Shafi‘i, Maliki, Hanbali).' },
];

const DEBT_RULES: Choice<DebtRule>[] = [
    { value: 'Twelve_Months', label: '12 months of payments', desc: 'Deduct debts due now plus the next 12 months of long-term payments (Hanafi).' },
    { value: 'Due_Now', label: 'Only debts due now', desc: 'Deduct only debts that are due immediately.' },
];

const card = (active: boolean) =>
    `text-left p-3 rounded-xl transition-all ${active
        ? 'bg-emerald-500/10 border border-emerald-500/20 shadow-sm ring-1 ring-emerald-500/30'
        : 'bg-background border border-border hover:bg-secondary/50'}`;

function RuleGroup<T extends string>({
    title, setting, choices, current, isDefault, defaultLabel, settings, onPick,
}: {
    title: string;
    setting: PresetSetting;
    choices: Choice<T>[];
    current: T;
    isDefault: boolean;
    defaultLabel: string;
    settings: Settings;
    onPick: (v: T) => void;
}) {
    const changed = departsFromPreset(settings, setting);
    return (
        <div className="space-y-2">
            <div className="flex items-center justify-between gap-2 flex-wrap">
                <p className="text-xs font-semibold text-foreground">{title}</p>
                {isDefault && <span className="text-[10px] text-muted-foreground">{defaultLabel}</span>}
                {changed && settings.preset && (
                    <span className="text-[10px] font-medium text-amber-700 dark:text-amber-400">
                        Changed from {PRESETS[settings.preset].name}
                    </span>
                )}
            </div>
            <div className={`grid gap-2 ${choices.length === 3 ? 'grid-cols-1 sm:grid-cols-3' : 'grid-cols-1 sm:grid-cols-2'}`}>
                {choices.map((c) => (
                    <button key={c.value} type="button" onClick={() => onPick(c.value)} className={card(current === c.value)}>
                        <p className={`text-sm font-semibold mb-0.5 ${current === c.value ? 'text-emerald-600 dark:text-emerald-500' : 'text-foreground'}`}>{c.label}</p>
                        <p className="text-[10px] text-muted-foreground leading-relaxed">{c.desc}</p>
                    </button>
                ))}
            </div>
        </div>
    );
}

/** "Follow a scholar" presets and each calculation rule on its own. */
export default function CalculationRules({ settings, onChange }: { settings: Settings; onChange: (s: Settings) => void }) {
    const rules = resolveRules(settings);
    const preset = settings.preset ? PRESETS[settings.preset] : null;
    const set = (patch: Partial<Settings>) => onChange({ ...settings, ...patch });
    const pickPreset = (id: PresetId | undefined) => onChange(applyPreset(settings, id));

    return (
        <>
            <section className="rounded-2xl bg-card border border-border p-6 shadow-sm space-y-4">
                <div>
                    <h2 className="text-sm font-semibold text-foreground uppercase tracking-wider mb-1">Follow a scholar</h2>
                    <p className="text-xs text-muted-foreground">
                        If you follow a scholar or body, pick them to set the rules they’ve ruled on. You can still change any rule below.
                    </p>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                    <button type="button" onClick={() => pickPreset(undefined)} className={card(!settings.preset)}>
                        <p className={`text-sm font-semibold mb-0.5 ${!settings.preset ? 'text-emerald-600 dark:text-emerald-500' : 'text-foreground'}`}>I’ll choose</p>
                        <p className="text-[10px] text-muted-foreground">Set each rule yourself, or keep the defaults.</p>
                    </button>
                    {PRESET_LIST.map((p) => (
                        <button key={p.id} type="button" onClick={() => pickPreset(p.id)} className={card(settings.preset === p.id)}>
                            <p className={`text-sm font-semibold mb-0.5 ${settings.preset === p.id ? 'text-emerald-600 dark:text-emerald-500' : 'text-foreground'}`}>{p.name}</p>
                            <p className="text-[10px] text-muted-foreground">{p.description}</p>
                        </button>
                    ))}
                </div>

                {preset && (
                    <div className="rounded-xl border border-border bg-secondary/30 p-4 space-y-3 text-xs">
                        <p className="font-semibold text-foreground">{preset.name} sets:</p>
                        <ul className="space-y-2">
                            {preset.rules.map((r, i) => {
                                // Several rules can come from one ruling: show its quote and link once.
                                const sameSource = i > 0 && preset.rules[i - 1].source.label === r.source.label && preset.rules[i - 1].source.quote === r.source.quote;
                                return (
                                <li key={r.setting}>
                                    <span className="font-medium text-foreground">{SETTING_LABELS[r.setting]}:</span>{' '}
                                    <span className="text-muted-foreground">{r.summary}</span>
                                    {r.source.quote && !sameSource && (
                                        <span className="block text-[11px] italic text-muted-foreground mt-0.5">“{r.source.quote}”</span>
                                    )}
                                    {!sameSource && <span className="block text-[11px] text-muted-foreground mt-0.5">
                                        {r.source.url ? (
                                            <a href={r.source.url} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 underline">
                                                {r.source.label} <ExternalLink size={10} />
                                            </a>
                                        ) : r.source.label}
                                        {r.sourceType === 'secondary' && ' · reported by others; please check with the original ruling'}
                                    </span>}
                                </li>
                                );
                            })}
                        </ul>
                        {preset.toConfirm.length > 0 && (
                            <p className="text-muted-foreground">
                                <span className="font-medium text-foreground">Still your choice:</span>{' '}
                                {preset.toConfirm.map((s) => SETTING_LABELS[s]).join(', ')}. We haven’t confirmed {preset.name}’s ruling on these yet.
                            </p>
                        )}
                    </div>
                )}
            </section>

            <section className="rounded-2xl bg-card border border-border p-6 shadow-sm space-y-5">
                <div>
                    <h2 className="text-sm font-semibold text-foreground uppercase tracking-wider mb-1">Calculation rules</h2>
                    <p className="text-xs text-muted-foreground">
                        Where scholars differ. Jewelry and debts follow your madhab unless you change them.
                    </p>
                </div>
                <RuleGroup title="Retirement accounts: when is Zakat due?" setting="retirementApproach"
                    choices={RETIREMENT_APPROACHES} current={rules.retirementApproach}
                    isDefault={!settings.retirementApproach} defaultLabel="Default (the Guide)"
                    settings={settings} onPick={(v) => set({ retirementApproach: v })} />
                <RuleGroup title="Retirement accounts: on what amount?" setting="retirementBasis"
                    choices={RETIREMENT_BASES} current={rules.retirementBasis}
                    isDefault={!settings.retirementBasis} defaultLabel="Default (the Guide)"
                    settings={settings} onPick={(v) => set({ retirementBasis: v })} />
                <RuleGroup title="Worn jewelry" setting="jewelryRule"
                    choices={JEWELRY_RULES} current={rules.jewelryRule}
                    isDefault={!settings.jewelryRule} defaultLabel={`Following ${settings.madhab}`}
                    settings={settings} onPick={(v) => set({ jewelryRule: v })} />
                <RuleGroup title="Debts deducted from your wealth" setting="debtRule"
                    choices={DEBT_RULES} current={rules.debtRule}
                    isDefault={!settings.debtRule} defaultLabel={`Following ${settings.madhab}`}
                    settings={settings} onPick={(v) => set({ debtRule: v })} />
                {(settings.jewelryRule || settings.debtRule) && (
                    <button type="button" onClick={() => set({ jewelryRule: undefined, debtRule: undefined })}
                        className="text-xs text-emerald-700 dark:text-emerald-400 hover:underline">
                        Reset jewelry and debts to follow {settings.madhab}
                    </button>
                )}
            </section>
        </>
    );
}
