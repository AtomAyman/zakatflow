'use client';

import { useEffect, useMemo, useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { useSession } from 'next-auth/react';
import { ArrowLeft, ArrowRight, BellRing, CalendarPlus, CheckCircle2, Lock, Plus } from 'lucide-react';
import Logo from '@/components/Logo';
import ChoiceCard from '@/components/flow/ChoiceCard';
import Explain from '@/components/flow/Explain';
import Segmented from '@/components/ui/segmented';
import Switch from '@/components/ui/switch';
import { useZakatStore } from '@/lib/store';
import { fetchReminderStatus } from '@/lib/reminders/client';
import { CURRENCIES, DEFAULT_SETTINGS, metalPricesKnown, type Madhab, type NisabStandard } from '@/lib/types';
import CalculationRules from '@/components/CalculationRules';
import { HIJRI_MONTHS, getNextHijriAnniversary } from '@/lib/hijri-calendar';
import { ALL_STATES_PROVINCES } from '@/lib/tax-data';
import { calculateNisab } from '@/lib/zakat-engine';
import { cn } from '@/lib/utils';
import {
    COUNTRY_OPTIONS,
    EXPLAIN,
    OWNED_CATEGORIES,
    SETUP_DEFERRED_KEY,
    SETUP_STEPS,
    answersFromSettings,
    applyAnswers,
    currencyForCountry,
    stepProblems,
    pickRules,
    usualNisab,
    zakatDateIcs,
    type SetupAnswers,
} from '@/lib/onboarding';

const MADHABS: { value: Madhab; label: string; hint: string }[] = [
    { value: 'Hanafi', label: 'Hanafi', hint: 'Includes gold and silver you wear. Debts due this year are deducted.' },
    { value: 'Shafi', label: "Shafi'i", hint: 'Gold and silver worn in normal use doesn’t count.' },
    { value: 'Maliki', label: 'Maliki', hint: 'Gold and silver worn in normal use doesn’t count. Only debts due now are deducted.' },
    { value: 'Hanbali', label: 'Hanbali', hint: 'Gold and silver worn in normal use doesn’t count.' },
];

const MADHAB_NAME: Record<Madhab, string> = { Hanafi: 'Hanafi', Shafi: "Shafi'i", Maliki: 'Maliki', Hanbali: 'Hanbali' };

const QUESTIONS = SETUP_STEPS.filter((s) => s.id !== 'done');

function today() {
    return new Date().toISOString().slice(0, 10);
}

export default function SetupPage() {
    const router = useRouter();
    const { data: session } = useSession();
    const settings = useZakatStore((s) => s.settings);
    const prices = useZakatStore((s) => s.prices);
    const setSettings = useZakatStore((s) => s.setSettings);
    const saveCurrentSettings = useZakatStore((s) => s.saveCurrentSettings);
    const firstTime = !settings.setupCompletedAt;

    const [answers, setAnswers] = useState<SetupAnswers>(() => answersFromSettings(settings));
    const [madhabLater, setMadhabLater] = useState(false);
    const [index, setIndex] = useState(0);
    const [saving, setSaving] = useState<null | 'finish' | 'later'>(null);
    const [saveError, setSaveError] = useState<string | null>(null);

    const step = SETUP_STEPS[index];
    const problems = useMemo(() => stepProblems(step.id, answers), [step.id, answers]);
    const set = (patch: Partial<SetupAnswers>) => setAnswers((a) => ({ ...a, ...patch }));

    const save = async (mode: 'finish' | 'later') => {
        setSaving(mode);
        setSaveError(null);
        try {
            setSettings(applyAnswers(settings, answers, mode === 'finish' ? today() : undefined));
            await saveCurrentSettings();
            if (mode === 'finish') {
                setIndex(SETUP_STEPS.length - 1);
            } else {
                try {
                    window.sessionStorage.setItem(SETUP_DEFERRED_KEY, '1');
                } catch {}
                router.push('/dashboard');
            }
        } catch (e) {
            setSaveError(e instanceof Error ? e.message : 'Your answers couldn’t be saved. Please try again.');
        } finally {
            setSaving(null);
        }
    };

    const next = () => {
        if (problems.length) return;
        if (step.id === 'owned') {
            void save('finish');
            return;
        }
        setIndex((i) => Math.min(SETUP_STEPS.length - 1, i + 1));
    };
    const back = () => setIndex((i) => Math.max(0, i - 1));

    return (
        <div className="min-h-screen flex flex-col bg-background">
            <header className="flex items-center justify-between gap-3 px-4 sm:px-8 py-4">
                <Logo size={26} variant="lockup" />
                {step.id !== 'done' && (
                    <div className="flex items-center gap-1">
                        <button
                            onClick={() => void save('later')}
                            disabled={saving !== null}
                            className="h-10 rounded-[10px] px-3 text-sm font-semibold text-muted-foreground hover:bg-accent hover:text-foreground disabled:opacity-45"
                        >
                            {saving === 'later' ? 'Saving…' : 'Save and finish later'}
                        </button>
                        {!firstTime && (
                            <Link href="/dashboard" className="h-10 inline-flex items-center rounded-[10px] px-3 text-sm font-semibold text-muted-foreground hover:bg-accent hover:text-foreground">
                                Close
                            </Link>
                        )}
                    </div>
                )}
            </header>

            {step.id !== 'done' && <StepBar index={index} />}

            <main className="flex-1 px-4 sm:px-8 py-6 sm:py-10">
                <div className="mx-auto max-w-xl space-y-6">
                    {step.id === 'storage' && (
                        <section className="space-y-6">
                            <StepTitle
                                title="Where should we keep your numbers?"
                                sub={firstTime ? 'Assalamu alaikum. Five quick questions, then your folio is ready.' : undefined}
                            />
                            <div role="radiogroup" aria-label="Where to keep your numbers" className="grid gap-2">
                                <ChoiceCard
                                    title="Google Sheets"
                                    hint={session?.user?.email ? `Connected as ${session.user.email}` : 'Connected to your Google account'}
                                    selected
                                    onSelect={() => {}}
                                />
                                <ChoiceCard title="Excel on OneDrive" hint="Coming soon" badge="Soon" selected={false} onSelect={() => {}} disabled />
                            </div>
                            <p className="flex gap-2 text-sm text-muted-foreground">
                                <Lock size={16} strokeWidth={1.75} className="mt-0.5 shrink-0" />
                                {EXPLAIN.storage}
                            </p>
                            <div className="grid gap-4 sm:grid-cols-2">
                                <div>
                                    <label htmlFor="country" className="field-label">Where you live</label>
                                    <select
                                        id="country"
                                        className="field"
                                        value={answers.country}
                                        onChange={(e) => {
                                            const country = e.target.value as SetupAnswers['country'];
                                            set({
                                                country,
                                                baseCurrency: currencyForCountry(country),
                                                stateProvince: ALL_STATES_PROVINCES.some((s) => s.country === country && s.code === answers.stateProvince)
                                                    ? answers.stateProvince
                                                    : undefined,
                                            });
                                        }}
                                    >
                                        {COUNTRY_OPTIONS.map((c) => (
                                            <option key={c.value} value={c.value}>{c.label}</option>
                                        ))}
                                    </select>
                                </div>
                                <div>
                                    <label htmlFor="currency" className="field-label">Show totals in</label>
                                    <select id="currency" className="field" value={answers.baseCurrency} onChange={(e) => set({ baseCurrency: e.target.value })}>
                                        {[...new Set([answers.baseCurrency, ...CURRENCIES])].map((c) => (
                                            <option key={c} value={c}>{c}</option>
                                        ))}
                                    </select>
                                </div>
                                {(answers.country === 'US' || answers.country === 'CA') && (
                                    <div className="sm:col-span-2">
                                        <label htmlFor="region" className="field-label">
                                            {answers.country === 'US' ? 'State' : 'Province'} <span className="font-normal text-muted-foreground">(optional)</span>
                                        </label>
                                        <select
                                            id="region"
                                            className="field"
                                            value={answers.stateProvince ?? ''}
                                            onChange={(e) => set({ stateProvince: e.target.value || undefined })}
                                        >
                                            <option value="">Skip for now</option>
                                            {ALL_STATES_PROVINCES.filter((s) => s.country === answers.country).map((s) => (
                                                <option key={s.code} value={s.code}>{s.name}</option>
                                            ))}
                                        </select>
                                        <p className="field-help">Only used to estimate the tax on taking money out of a retirement account.</p>
                                    </div>
                                )}
                            </div>
                        </section>
                    )}

                    {step.id === 'madhab' && (
                        <section className="space-y-6">
                            <StepTitle title="Which madhab do you follow?" />
                            <Explain>{EXPLAIN.madhab}</Explain>
                            <div role="radiogroup" aria-label="Madhab" className="grid gap-2">
                                {MADHABS.map((m) => (
                                    <ChoiceCard
                                        key={m.value}
                                        title={m.label}
                                        hint={m.hint}
                                        selected={!madhabLater && answers.madhab === m.value}
                                        onSelect={() => {
                                            setMadhabLater(false);
                                            set({ madhab: m.value });
                                        }}
                                    />
                                ))}
                                <ChoiceCard
                                    title="I’ll decide later"
                                    hint={`We’ll use ${MADHAB_NAME[answers.madhab]} for now. You can change it in Settings.`}
                                    selected={madhabLater}
                                    onSelect={() => setMadhabLater(true)}
                                />
                            </div>

                            <details className="group rounded-2xl border border-border" open={Boolean(answers.rules.preset)}>
                                <summary className="flex cursor-pointer list-none items-center justify-between gap-3 px-4 py-3">
                                    <span>
                                        <span className="block font-semibold text-foreground">Do you follow a particular scholar?</span>
                                        <span className="block text-sm text-muted-foreground">
                                            {answers.rules.preset ? 'Rules set from the scholar you picked.' : 'Not sure? Leave this closed and the defaults are used.'}
                                        </span>
                                    </span>
                                    <span className="text-sm font-medium text-primary group-open:hidden">Choose</span>
                                    <span className="hidden text-sm font-medium text-primary group-open:inline">Hide</span>
                                </summary>
                                <div className="space-y-4 border-t border-border p-4">
                                    <Explain>{EXPLAIN.rules}</Explain>
                                    <CalculationRules
                                        settings={{ ...DEFAULT_SETTINGS, madhab: answers.madhab, nisabStandard: answers.nisabStandard, ...answers.rules }}
                                        onChange={(next) => set({ rules: pickRules(next) })}
                                    />
                                </div>
                            </details>
                        </section>
                    )}

                    {step.id === 'date' && <DateStep answers={answers} set={set} />}

                    {step.id === 'nisab' && (
                        <NisabStep
                            madhab={answers.madhab}
                            value={answers.nisabStandard}
                            onChange={(v) => set({ nisabStandard: v })}
                            gold={metalPricesKnown(prices) ? calculateNisab('Gold', prices, answers.baseCurrency) : null}
                            silver={metalPricesKnown(prices) ? calculateNisab('Silver', prices, answers.baseCurrency) : null}
                            currency={answers.baseCurrency}
                        />
                    )}

                    {step.id === 'owned' && (
                        <section className="space-y-6">
                            <StepTitle title="What do you own?" sub="Tick the types you have. You’ll enter amounts on the dashboard." />
                            <div className="grid gap-2 sm:grid-cols-2">
                                {OWNED_CATEGORIES.map((c) => {
                                    const on = answers.owned.includes(c.id);
                                    return (
                                        <ChoiceCard
                                            key={c.id}
                                            multi
                                            title={c.label}
                                            hint={c.hint}
                                            selected={on}
                                            onSelect={() => set({ owned: on ? answers.owned.filter((x) => x !== c.id) : [...answers.owned, c.id] })}
                                        />
                                    );
                                })}
                            </div>
                            <div className="rounded-2xl border border-border bg-card p-4 flex flex-wrap items-center justify-between gap-3">
                                <div>
                                    <p className="font-semibold text-foreground">Do you have debts due this year?</p>
                                    <p className="text-sm text-muted-foreground">Card balances, bills, loan payments. Your madhab decides how much is deducted.</p>
                                </div>
                                <Segmented
                                    label="Debts due this year"
                                    size="md"
                                    value={answers.hasDebts ? 'yes' : 'no'}
                                    onChange={(v) => set({ hasDebts: v === 'yes' })}
                                    options={[
                                        { value: 'no', label: 'No' },
                                        { value: 'yes', label: 'Yes' },
                                    ]}
                                />
                            </div>
                            <p className="flex gap-2 text-sm text-muted-foreground">
                                <Lock size={16} strokeWidth={1.75} className="mt-0.5 shrink-0" />
                                Your answers are saved to your own sheet. You can change any of them in Settings.
                            </p>
                        </section>
                    )}

                    {step.id === 'done' && <Finish answers={answers} />}

                    {problems.length > 0 && step.id !== 'done' && (
                        <p className="text-sm text-warning" role="alert">
                            {problems[0]}
                        </p>
                    )}
                    {saveError && (
                        <p className="text-sm text-destructive" role="alert">
                            {saveError}
                        </p>
                    )}
                </div>
            </main>

            {step.id !== 'done' && (
                <footer className="sticky bottom-0 border-t border-border bg-background/95 backdrop-blur px-4 sm:px-8 py-3 pb-[max(0.75rem,env(safe-area-inset-bottom))]">
                    <div className="mx-auto max-w-xl grid grid-cols-[1fr_2fr] sm:flex sm:items-center sm:justify-between gap-3">
                        <button
                            onClick={back}
                            disabled={index === 0}
                            className="inline-flex h-11 items-center justify-center gap-1.5 rounded-[10px] border border-input bg-card px-4 text-sm font-semibold text-foreground hover:bg-accent disabled:invisible"
                        >
                            <ArrowLeft size={16} strokeWidth={2} /> Back
                        </button>
                        <button
                            onClick={next}
                            disabled={problems.length > 0 || saving !== null}
                            className="inline-flex h-11 items-center justify-center gap-1.5 rounded-[10px] bg-primary px-6 text-sm font-semibold text-primary-foreground hover:bg-primary-hover disabled:opacity-45 sm:min-w-40"
                        >
                            {step.id === 'owned' ? (saving === 'finish' ? 'Saving…' : 'Finish') : 'Continue'}
                            <ArrowRight size={16} strokeWidth={2} />
                        </button>
                    </div>
                </footer>
            )}
        </div>
    );
}

function StepBar({ index }: { index: number }) {
    return (
        <div className="px-4 sm:px-8">
            <div className="mx-auto max-w-xl">
                <ol className="grid grid-cols-5 gap-1.5" aria-label={`Step ${index + 1} of ${QUESTIONS.length}`}>
                    {QUESTIONS.map((q, i) => (
                        <li key={q.id} aria-current={i === index ? 'step' : undefined}>
                            <div className={cn('h-1.5 rounded-full transition-colors duration-[var(--duration-base)]', i <= index ? 'bg-primary' : 'bg-muted')} />
                            <span className={cn('mt-1.5 hidden sm:block text-[11px] font-semibold', i === index ? 'text-foreground' : 'text-muted-foreground')}>
                                {q.title}
                            </span>
                        </li>
                    ))}
                </ol>
                <p className="mt-2 sm:hidden text-xs text-muted-foreground">
                    Step {index + 1} of {QUESTIONS.length} · {QUESTIONS[index].title}
                </p>
            </div>
        </div>
    );
}

function StepTitle({ title, sub }: { title: string; sub?: string }) {
    return (
        <div className="space-y-2">
            <h1 className="font-display text-[2.25rem] sm:text-[2.75rem] leading-[1.05] text-foreground">{title}</h1>
            {sub && <p className="text-muted-foreground">{sub}</p>}
        </div>
    );
}

function DateStep({ answers, set }: { answers: SetupAnswers; set: (p: Partial<SetupAnswers>) => void }) {
    const mode = answers.dateMode ?? 'known';
    const next = useMemo(() => {
        const m = mode === 'ramadan' ? 9 : answers.hijriMonth;
        const d = mode === 'ramadan' ? 1 : answers.hijriDay;
        return m && d && mode !== 'unsure' ? getNextHijriAnniversary(m, d) : null;
    }, [mode, answers.hijriMonth, answers.hijriDay]);
    const gregorian = next?.gregorianDate.toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric', year: 'numeric' });

    return (
        <section className="space-y-6">
            <StepTitle title="When is your Zakat date?" sub="The day each year your Zakat is worked out. We count down to it on the Hijri calendar." />
            <div role="radiogroup" aria-label="Zakat date" className="grid gap-2">
                <ChoiceCard title="I know my date" hint="Pick it on the Hijri calendar." selected={mode === 'known'} onSelect={() => set({ dateMode: 'known' })} />
                <ChoiceCard title="Use 1 Ramadan each year" hint="Easy to remember, and many people pay in Ramadan." selected={mode === 'ramadan'} onSelect={() => set({ dateMode: 'ramadan' })} />
                <ChoiceCard title="I’m not sure" hint="We’ll explain, and you can set it later in Settings." selected={mode === 'unsure'} onSelect={() => set({ dateMode: 'unsure' })} />
            </div>

            {mode === 'known' && (
                <div>
                    <span className="field-label">Your Zakat date (Hijri)</span>
                    <div className="grid grid-cols-[2fr_1fr] gap-2">
                        <select
                            aria-label="Hijri month"
                            className="field"
                            value={answers.hijriMonth ?? ''}
                            onChange={(e) => set({ hijriMonth: e.target.value ? Number(e.target.value) : undefined })}
                        >
                            <option value="">Month</option>
                            {HIJRI_MONTHS.map((m, i) => (
                                <option key={m} value={i + 1}>{m}</option>
                            ))}
                        </select>
                        <select
                            aria-label="Day"
                            className="field"
                            value={answers.hijriDay ?? ''}
                            onChange={(e) => set({ hijriDay: e.target.value ? Number(e.target.value) : undefined })}
                        >
                            <option value="">Day</option>
                            {Array.from({ length: 30 }, (_, i) => i + 1).map((d) => (
                                <option key={d} value={d}>{d}</option>
                            ))}
                        </select>
                    </div>
                </div>
            )}
            {mode === 'unsure' && <Explain label="How do I find my date?">{EXPLAIN.unsureDate}</Explain>}
            {gregorian && (
                <p className="rounded-[10px] bg-primary-soft px-4 py-3 text-sm text-foreground">
                    Next Zakat date: <strong className="font-semibold">{gregorian}</strong>
                    {next && <span className="text-muted-foreground"> · in {next.daysRemaining} days</span>}
                </p>
            )}

            <div className="flex flex-wrap items-center justify-between gap-3 border-t border-border pt-5">
                <div>
                    <p className="text-sm font-semibold text-foreground">Year length</p>
                    <p className="text-sm text-muted-foreground">
                        {answers.calculationBasis === 'Hijri' ? 'Lunar year, the usual choice. Rate 2.5%.' : 'Solar year, 11 days longer. Rate 2.577%.'}
                    </p>
                </div>
                <Segmented
                    label="Year length"
                    size="md"
                    value={answers.calculationBasis}
                    onChange={(v) => set({ calculationBasis: v })}
                    options={[
                        { value: 'Hijri', label: 'Hijri' },
                        { value: 'Gregorian', label: 'Solar' },
                    ]}
                />
            </div>
        </section>
    );
}

function NisabStep({
    madhab,
    value,
    onChange,
    gold,
    silver,
    currency,
}: {
    madhab: Madhab;
    value: NisabStandard;
    onChange: (v: NisabStandard) => void;
    gold: number | null;
    silver: number | null;
    currency: string;
}) {
    const fmt = (n: number | null) =>
        n === null ? '' : new Intl.NumberFormat('en-US', { style: 'currency', currency, maximumFractionDigits: 0 }).format(n);
    const usual = usualNisab(madhab);
    const options: { v: NisabStandard; hint: string }[] = [
        { v: 'Silver', hint: `612.36 g of silver${silver === null ? '' : `, about ${fmt(silver)} today`}. Lower, so Zakat is due on smaller savings and more reaches the poor.` },
        { v: 'Gold', hint: `87.48 g of gold${gold === null ? '' : `, about ${fmt(gold)} today`}. Higher, so Zakat starts at larger savings.` },
    ];
    options.sort((a, b) => (a.v === usual ? -1 : b.v === usual ? 1 : 0));
    return (
        <section className="space-y-6">
            <StepTitle title="Which nisab should we use?" sub="Nisab is the minimum wealth before Zakat is due." />
            <div role="radiogroup" aria-label="Nisab" className="grid gap-2">
                {options.map((o) => (
                    <ChoiceCard
                        key={o.v}
                        title={o.v}
                        badge={o.v === usual ? `Usual for ${MADHAB_NAME[madhab]}` : undefined}
                        hint={o.hint}
                        selected={value === o.v}
                        onSelect={() => onChange(o.v)}
                    />
                ))}
            </div>
            <Explain label="Why two measures?">{EXPLAIN.nisab}</Explain>
        </section>
    );
}

function Finish({ answers }: { answers: SetupAnswers }) {
    const router = useRouter();
    const settings = useZakatStore((s) => s.settings);
    const setSettings = useZakatStore((s) => s.setSettings);
    const saveCurrentSettings = useZakatStore((s) => s.saveCurrentSettings);
    const [reminders, setReminders] = useState(settings.remindersOptIn ?? false);
    // Only offer reminder emails where this deployment can send them.
    const [canRemind, setCanRemind] = useState(false);
    useEffect(() => {
        void fetchReminderStatus().then((s) => setCanRemind(!!s && s.status !== 'unavailable'));
    }, []);

    const chosen = OWNED_CATEGORIES.filter((c) => answers.owned.includes(c.id));
    const next = useMemo(() => {
        const [m, d] = (settings.anniversaryHijri ?? '').split('-').map(Number);
        return m && d ? getNextHijriAnniversary(m, d) : null;
    }, [settings.anniversaryHijri]);

    const toggleReminders = (on: boolean) => {
        setReminders(on);
        setSettings({ ...useZakatStore.getState().settings, remindersOptIn: on });
        void saveCurrentSettings({ confirmReminders: true }).catch(() => {});
    };
    const addToCalendar = () => {
        if (!next) return;
        const blob = new Blob([zakatDateIcs(next.gregorianDate, window.location.origin)], { type: 'text/calendar' });
        const a = document.createElement('a');
        a.href = URL.createObjectURL(blob);
        a.download = 'zakat-date.ics';
        a.click();
        URL.revokeObjectURL(a.href);
    };

    return (
        <section className="space-y-6">
            <div className="space-y-2">
                <CheckCircle2 size={32} strokeWidth={1.75} className="text-success" />
                <StepTitle title="Your folio is ready." sub="Next, add the amounts for what you own. We’ll work out what’s zakatable." />
            </div>

            <ul className="space-y-2">
                {(chosen.length ? chosen : OWNED_CATEGORIES.slice(0, 1)).map((c) => (
                    <li key={c.id} className="flex items-center justify-between gap-3 rounded-2xl border border-dashed border-border bg-card px-4 py-3">
                        <div className="min-w-0">
                            <p className="font-semibold text-foreground">{c.label}</p>
                            <p className="text-sm text-muted-foreground truncate">{c.hint}</p>
                        </div>
                        <Link
                            href="/dashboard/assets"
                            className="inline-flex h-10 shrink-0 items-center gap-1.5 rounded-[10px] border border-input bg-card px-3 text-sm font-semibold text-foreground hover:bg-accent"
                        >
                            <Plus size={16} strokeWidth={2} /> Add
                        </Link>
                    </li>
                ))}
            </ul>

            <div className="rounded-2xl border border-border bg-card p-4 sm:p-6 space-y-4">
                <p className="text-label uppercase font-semibold text-muted-foreground">Remember your Zakat date</p>
                {canRemind && (
                <div className="flex items-center justify-between gap-4">
                    <span className="flex gap-3">
                        <BellRing size={20} strokeWidth={1.75} className="mt-0.5 text-muted-foreground shrink-0" />
                        <span>
                            <span className="block font-semibold text-foreground">Email me 30 days before, 7 days before and on my Zakat date</span>
                            <span className="block text-sm text-muted-foreground">{EXPLAIN.reminders}</span>
                        </span>
                    </span>
                    <Switch checked={reminders} onChange={toggleReminders} label="Email me 30 days before, 7 days before and on my Zakat date" />
                </div>
                )}
                <div className={cn('flex gap-3', canRemind && 'border-t border-border pt-4')}>
                    <CalendarPlus size={20} strokeWidth={1.75} className="mt-0.5 text-muted-foreground shrink-0" />
                    <div className="flex-1">
                        <p className="font-semibold text-foreground">Add it to my calendar</p>
                        <p className="text-sm text-muted-foreground">
                            {next ? 'A calendar event for your next Zakat date, with an alert 14 days before.' : 'Set your Zakat date in Settings first.'}
                        </p>
                    </div>
                    <button
                        onClick={addToCalendar}
                        disabled={!next}
                        className="h-10 shrink-0 rounded-[10px] border border-input bg-card px-3 text-sm font-semibold text-foreground hover:bg-accent disabled:opacity-45"
                    >
                        Download
                    </button>
                </div>
            </div>

            <div className="flex flex-col sm:flex-row gap-2">
                <button
                    onClick={() => router.push('/dashboard/assets')}
                    className="inline-flex h-11 items-center justify-center gap-2 rounded-[10px] bg-primary px-5 font-semibold text-primary-foreground hover:bg-primary-hover"
                >
                    Add what I own <ArrowRight size={16} strokeWidth={2} />
                </button>
                <button
                    onClick={() => router.push('/dashboard')}
                    className="inline-flex h-11 items-center justify-center rounded-[10px] border border-input bg-card px-5 font-semibold text-foreground hover:bg-accent"
                >
                    Go to my folio
                </button>
            </div>
        </section>
    );
}
