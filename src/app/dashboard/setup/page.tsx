'use client';

import { useMemo, useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { ArrowLeft, ArrowRight, Lock, ShieldCheck, Sheet as SheetIcon } from 'lucide-react';
import Logo from '@/components/Logo';
import ChoiceCard from '@/components/flow/ChoiceCard';
import Explain from '@/components/flow/Explain';
import { useZakatStore } from '@/lib/store';
import { BRAND } from '@/lib/brand';
import { CURRENCIES, DEFAULT_SETTINGS, type Madhab } from '@/lib/types';
import CalculationRules from '@/components/CalculationRules';
import { HIJRI_MONTHS } from '@/lib/hijri-calendar';
import { ALL_STATES_PROVINCES } from '@/lib/tax-data';
import {
    COUNTRY_OPTIONS,
    EXPLAIN,
    OWNED_CATEGORIES,
    SETUP_STEPS,
    answersFromSettings,
    applyAnswers,
    currencyForCountry,
    stepProblems,
    pickRules,
    type SetupAnswers,
} from '@/lib/onboarding';

const MADHABS: { value: Madhab; hint: string }[] = [
    { value: 'Hanafi', hint: 'Jewellery you wear counts. Debts due within the year are deducted.' },
    { value: 'Shafi', hint: 'Jewellery worn in normal use doesn’t count.' },
    { value: 'Maliki', hint: 'Jewellery worn in normal use doesn’t count.' },
    { value: 'Hanbali', hint: 'Jewellery worn in normal use doesn’t count.' },
];

const selectClass =
    'w-full px-3 py-2.5 rounded-xl bg-background border border-border text-foreground text-sm outline-none focus:ring-2 focus:ring-ring/40';

function today() {
    return new Date().toISOString().slice(0, 10);
}

export default function SetupPage() {
    const router = useRouter();
    const settings = useZakatStore((s) => s.settings);
    const setSettings = useZakatStore((s) => s.setSettings);
    const saveCurrentSettings = useZakatStore((s) => s.saveCurrentSettings);
    const firstTime = !settings.setupCompletedAt;

    const [answers, setAnswers] = useState<SetupAnswers>(() => answersFromSettings(settings));
    const [index, setIndex] = useState(0);
    const [saving, setSaving] = useState(false);
    const [saveError, setSaveError] = useState<string | null>(null);

    const step = SETUP_STEPS[index];
    const problems = useMemo(() => stepProblems(step.id, answers), [step.id, answers]);
    const set = (patch: Partial<SetupAnswers>) => setAnswers((a) => ({ ...a, ...patch }));

    // Progress counts the question steps only (not Welcome or All set).
    const questionCount = SETUP_STEPS.length - 2;
    const progress = Math.min(questionCount, Math.max(0, index));

    const finish = async () => {
        setSaving(true);
        setSaveError(null);
        try {
            setSettings(applyAnswers(settings, answers, today()));
            await saveCurrentSettings();
            setIndex(SETUP_STEPS.length - 1);
        } catch (e) {
            setSaveError(e instanceof Error ? e.message : 'Your answers couldn’t be saved. Please try again.');
        } finally {
            setSaving(false);
        }
    };

    const next = () => {
        if (problems.length) return;
        if (step.id === 'owned') {
            void finish();
            return;
        }
        setIndex((i) => Math.min(SETUP_STEPS.length - 1, i + 1));
    };
    const back = () => setIndex((i) => Math.max(0, i - 1));

    return (
        <div className="min-h-screen flex flex-col">
            <header className="flex items-center justify-between px-4 sm:px-8 py-4">
                <div className="flex items-center gap-2">
                    <Logo size={28} />
                    <span className="font-semibold text-foreground">{BRAND.name}</span>
                </div>
                {!firstTime && step.id !== 'done' && (
                    <Link href="/dashboard" className="text-sm text-muted-foreground hover:text-foreground">
                        Close
                    </Link>
                )}
            </header>

            {step.id !== 'welcome' && step.id !== 'done' && (
                <div className="px-4 sm:px-8">
                    <div className="mx-auto max-w-xl">
                        <div
                            className="h-1.5 rounded-full bg-secondary overflow-hidden"
                            role="progressbar"
                            aria-valuemin={0}
                            aria-valuemax={questionCount}
                            aria-valuenow={progress}
                            aria-label={`Step ${progress} of ${questionCount}`}
                        >
                            <div
                                className="h-full bg-primary transition-all"
                                style={{ width: `${(progress / questionCount) * 100}%` }}
                            />
                        </div>
                        <p className="mt-2 text-xs text-muted-foreground">
                            Step {progress} of {questionCount}
                        </p>
                    </div>
                </div>
            )}

            <main className="flex-1 px-4 sm:px-8 py-6">
                <div className="mx-auto max-w-xl space-y-6">
                    {step.id === 'welcome' && <Welcome firstTime={firstTime} />}

                    {step.id === 'location' && (
                        <section className="space-y-5">
                            <StepTitle title="Where do you live?" sub="This sets your currency. You can still add accounts in any currency." />
                            <div role="radiogroup" className="grid gap-2 sm:grid-cols-2">
                                {COUNTRY_OPTIONS.map((c) => (
                                    <ChoiceCard
                                        key={c.value}
                                        title={c.label}
                                        selected={answers.country === c.value}
                                        onSelect={() =>
                                            set({
                                                country: c.value,
                                                baseCurrency: currencyForCountry(c.value),
                                                stateProvince:
                                                    c.value === 'US' || c.value === 'CA'
                                                        ? ALL_STATES_PROVINCES.some(
                                                              (s) => s.country === c.value && s.code === answers.stateProvince
                                                          )
                                                            ? answers.stateProvince
                                                            : undefined
                                                        : undefined,
                                            })
                                        }
                                    />
                                ))}
                            </div>
                            <label className="block space-y-1.5">
                                <span className="text-sm font-medium text-foreground">Show totals in</span>
                                <select
                                    value={answers.baseCurrency}
                                    onChange={(e) => set({ baseCurrency: e.target.value })}
                                    className={selectClass}
                                >
                                    {[...new Set([answers.baseCurrency, ...CURRENCIES])].map((c) => (
                                        <option key={c} value={c}>
                                            {c}
                                        </option>
                                    ))}
                                </select>
                            </label>
                            {(answers.country === 'US' || answers.country === 'CA') && (
                                <label className="block space-y-1.5">
                                    <span className="text-sm font-medium text-foreground">
                                        {answers.country === 'US' ? 'State' : 'Province'}{' '}
                                        <span className="font-normal text-muted-foreground">(optional)</span>
                                    </span>
                                    <select
                                        value={answers.stateProvince ?? ''}
                                        onChange={(e) => set({ stateProvince: e.target.value || undefined })}
                                        className={selectClass}
                                    >
                                        <option value="">Skip for now</option>
                                        {ALL_STATES_PROVINCES.filter((s) => s.country === answers.country).map((s) => (
                                            <option key={s.code} value={s.code}>
                                                {s.name}
                                            </option>
                                        ))}
                                    </select>
                                    <span className="block text-xs text-muted-foreground">
                                        Used only to estimate the tax you’d pay to take money out of a retirement account.
                                    </span>
                                </label>
                            )}
                        </section>
                    )}

                    {step.id === 'madhab' && (
                        <section className="space-y-5">
                            <StepTitle title="Which madhab do you follow?" />
                            <Explain>{EXPLAIN.madhab}</Explain>
                            <div role="radiogroup" className="grid gap-2">
                                {MADHABS.map((m) => (
                                    <ChoiceCard
                                        key={m.value}
                                        title={m.value === 'Shafi' ? "Shafi'i" : m.value}
                                        hint={m.hint}
                                        selected={answers.madhab === m.value}
                                        onSelect={() => set({ madhab: m.value })}
                                    />
                                ))}
                            </div>
                        </section>
                    )}

                    {step.id === 'rules' && (
                        <section className="space-y-5">
                            <StepTitle title="Do you follow a particular scholar?" sub="Not sure? Keep “I’ll choose” and the defaults." />
                            <Explain>{EXPLAIN.rules}</Explain>
                            <CalculationRules
                                settings={{ ...DEFAULT_SETTINGS, madhab: answers.madhab, nisabStandard: answers.nisabStandard, ...answers.rules }}
                                onChange={(s) => set({ rules: pickRules(s) })}
                            />
                        </section>
                    )}

                    {step.id === 'nisab' && (
                        <section className="space-y-5">
                            <StepTitle title="Which Nisab do you use?" />
                            <Explain label="What is Nisab?">{EXPLAIN.nisab}</Explain>
                            <div role="radiogroup" className="grid gap-2">
                                <ChoiceCard
                                    title="Silver"
                                    hint="612.36 g of silver. Lower, so Zakat is due on smaller savings. Many scholars prefer it as it benefits the poor."
                                    selected={answers.nisabStandard === 'Silver'}
                                    onSelect={() => set({ nisabStandard: 'Silver' })}
                                />
                                <ChoiceCard
                                    title="Gold"
                                    hint="87.48 g of gold. Higher, so Zakat starts at larger savings."
                                    selected={answers.nisabStandard === 'Gold'}
                                    onSelect={() => set({ nisabStandard: 'Gold' })}
                                />
                            </div>
                        </section>
                    )}

                    {step.id === 'date' && (
                        <section className="space-y-5">
                            <StepTitle title="When is your Zakat due each year?" />
                            <div role="radiogroup" className="grid gap-2">
                                <ChoiceCard
                                    title="On an Islamic (Hijri) date"
                                    hint="Rate 2.5%. The usual choice."
                                    selected={answers.calculationBasis === 'Hijri'}
                                    onSelect={() => set({ calculationBasis: 'Hijri' })}
                                />
                                <ChoiceCard
                                    title="On a solar (Gregorian) year"
                                    hint="Rate 2.577%, to make up for the longer year."
                                    selected={answers.calculationBasis === 'Gregorian'}
                                    onSelect={() => set({ calculationBasis: 'Gregorian' })}
                                />
                            </div>
                            <Explain>{answers.calculationBasis === 'Hijri' ? EXPLAIN.hijri : EXPLAIN.gregorian}</Explain>
                            <div className="space-y-1.5">
                                <span className="text-sm font-medium text-foreground">
                                    Your Zakat date (Hijri){' '}
                                    {answers.calculationBasis === 'Gregorian' && (
                                        <span className="font-normal text-muted-foreground">(optional, for the countdown)</span>
                                    )}
                                </span>
                                <div className="grid grid-cols-[2fr_1fr] gap-2">
                                    <select
                                        aria-label="Hijri month"
                                        value={answers.hijriMonth ?? ''}
                                        onChange={(e) => set({ hijriMonth: e.target.value ? Number(e.target.value) : undefined })}
                                        className={selectClass}
                                    >
                                        <option value="">Month</option>
                                        {HIJRI_MONTHS.map((m, i) => (
                                            <option key={m} value={i + 1}>
                                                {m}
                                            </option>
                                        ))}
                                    </select>
                                    <select
                                        aria-label="Day"
                                        value={answers.hijriDay ?? ''}
                                        onChange={(e) => set({ hijriDay: e.target.value ? Number(e.target.value) : undefined })}
                                        className={selectClass}
                                    >
                                        <option value="">Day</option>
                                        {Array.from({ length: 30 }, (_, i) => i + 1).map((d) => (
                                            <option key={d} value={d}>
                                                {d}
                                            </option>
                                        ))}
                                    </select>
                                </div>
                                <button
                                    type="button"
                                    onClick={() => set({ hijriMonth: 9, hijriDay: 1 })}
                                    className="text-xs text-primary hover:underline underline-offset-4"
                                >
                                    Not sure? Use 1 Ramadan
                                </button>
                            </div>
                        </section>
                    )}

                    {step.id === 'reminders' && (
                        <section className="space-y-5">
                            <StepTitle title="Want a reminder before your Zakat date?" />
                            <div role="radiogroup" className="grid gap-2">
                                <ChoiceCard
                                    title="Yes, email me"
                                    hint="Email reminders are on the way. Say yes now and you’ll get them once they start."
                                    selected={answers.remindersOptIn}
                                    onSelect={() => set({ remindersOptIn: true })}
                                />
                                <ChoiceCard
                                    title="No thanks"
                                    selected={!answers.remindersOptIn}
                                    onSelect={() => set({ remindersOptIn: false })}
                                />
                            </div>
                            <p className="flex gap-2 text-sm text-muted-foreground">
                                <Lock size={15} className="mt-0.5 shrink-0" />
                                {EXPLAIN.reminders}
                            </p>
                        </section>
                    )}

                    {step.id === 'owned' && (
                        <section className="space-y-5">
                            <StepTitle
                                title="What do you own?"
                                sub="Tick all that apply. We’ll only ask about these, and you can add anything else later."
                            />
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
                                            onSelect={() =>
                                                set({ owned: on ? answers.owned.filter((x) => x !== c.id) : [...answers.owned, c.id] })
                                            }
                                        />
                                    );
                                })}
                            </div>
                        </section>
                    )}

                    {step.id === 'done' && (
                        <section className="space-y-5 text-center py-6">
                            <div className="mx-auto flex size-14 items-center justify-center rounded-full bg-success text-success-foreground">
                                <ShieldCheck size={28} />
                            </div>
                            <StepTitle title="You’re all set" sub="Next, add what you own. It takes about five minutes." />
                            <div className="flex flex-col sm:flex-row gap-2 justify-center">
                                <button
                                    onClick={() => router.push('/dashboard/zakat')}
                                    className="inline-flex items-center justify-center gap-2 rounded-xl bg-primary px-5 py-3 font-semibold text-primary-foreground hover:bg-primary/90"
                                >
                                    Start this year’s Zakat <ArrowRight size={16} />
                                </button>
                                <button
                                    onClick={() => router.push('/dashboard')}
                                    className="rounded-xl border border-border px-5 py-3 font-medium text-foreground hover:bg-secondary"
                                >
                                    Go to overview
                                </button>
                            </div>
                        </section>
                    )}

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
                    <div className="mx-auto max-w-xl flex items-center justify-between gap-3">
                        {index > 0 ? (
                            <button
                                onClick={back}
                                className="inline-flex items-center gap-1.5 rounded-xl px-4 py-2.5 text-sm font-medium text-muted-foreground hover:bg-secondary"
                            >
                                <ArrowLeft size={16} /> Back
                            </button>
                        ) : (
                            <span />
                        )}
                        <button
                            onClick={next}
                            disabled={problems.length > 0 || saving}
                            className="inline-flex items-center gap-1.5 rounded-xl bg-primary px-5 py-2.5 text-sm font-semibold text-primary-foreground hover:bg-primary/90 disabled:opacity-50"
                        >
                            {step.id === 'welcome' ? 'Get started' : step.id === 'owned' ? (saving ? 'Saving…' : 'Finish') : 'Next'}
                            <ArrowRight size={16} />
                        </button>
                    </div>
                </footer>
            )}
        </div>
    );
}

function StepTitle({ title, sub }: { title: string; sub?: string }) {
    return (
        <div className="space-y-1.5">
            <h1 className="text-2xl font-bold tracking-tight text-foreground">{title}</h1>
            {sub && <p className="text-muted-foreground">{sub}</p>}
        </div>
    );
}

function Welcome({ firstTime }: { firstTime: boolean }) {
    return (
        <section className="space-y-6 py-4">
            <StepTitle
                title={firstTime ? `Assalamu alaikum. Welcome to ${BRAND.name}.` : 'Review your setup'}
                sub={
                    firstTime
                        ? 'Six quick questions so your Zakat is worked out the way you follow it.'
                        : 'Check your answers. Your figures won’t change unless you change a setting that affects them.'
                }
            />
            <ul className="space-y-3">
                <li className="flex gap-3 rounded-xl border border-border bg-card p-4">
                    <SheetIcon size={20} className="text-primary shrink-0 mt-0.5" />
                    <div>
                        <p className="font-medium text-foreground">Your data stays yours</p>
                        <p className="text-sm text-muted-foreground">{EXPLAIN.storage}</p>
                    </div>
                </li>
                <li className="flex gap-3 rounded-xl border border-border bg-card p-4">
                    <ShieldCheck size={20} className="text-primary shrink-0 mt-0.5" />
                    <div>
                        <p className="font-medium text-foreground">Precise, not guessed</p>
                        <p className="text-sm text-muted-foreground">
                            Company shares are worked out from each company’s own filings. When we can’t, we tell you and ask.
                        </p>
                    </div>
                </li>
            </ul>
        </section>
    );
}
