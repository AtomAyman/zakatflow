'use client';

import { useState } from 'react';
import { describeLock, effectiveRates, itemToBase } from '@/lib/zakat-data/currency';
import { useZakatStore } from '@/lib/store';
import Switch from '@/components/ui/switch';
import JointOwnershipFields, { EMPTY_JOINT_OWNERSHIP, jointOwnershipFields, jointOwnershipFrom, type JointOwnershipValue } from '@/components/JointOwnershipFields';
import { interestMissing, ownershipFraction, resolveRules } from '@/lib/zakat-engine';
import {
    Plus,
    Trash2,
    Home,
    CreditCard,
    X,
    CircleDollarSign,
    Zap,
    Heart,
    Receipt,
    Building2,
    Landmark,
    GraduationCap,
    Pencil,
} from 'lucide-react';
import { type Liability, type LiabilityType, CURRENCIES } from '@/lib/types';
import { v4 as uuid } from 'uuid';
import YearSelector from '@/components/YearSelector';
import MoneyInput from '@/components/ui/money-input';

// ─── Tab & Type Groupings ─────────────────────────────────

type LiabilityTab = 'Bills' | 'Loans';

const LIABILITY_TABS: { key: LiabilityTab; label: string; icon: typeof CreditCard; types: LiabilityType[] }[] = [
    { key: 'Bills', label: 'Bills & Cards', icon: CreditCard, types: ['Credit_Balance', 'Utility_Bills', 'Medical_Bills'] },
    { key: 'Loans', label: 'Loans & Debts', icon: Landmark, types: ['Mortgage', 'Student_Loan', 'Personal_Loan', 'Commercial_Loan', 'Dowry', 'Salary_Service_Fee', 'Other'] },
];

const typeIcons: Record<LiabilityType, typeof Home> = {
    Mortgage: Home,
    Utility_Bills: Zap,
    Medical_Bills: Heart,
    Credit_Balance: CreditCard,
    Personal_Loan: CircleDollarSign,
    Student_Loan: GraduationCap,
    Commercial_Loan: Building2,
    Dowry: Heart,
    Salary_Service_Fee: Receipt,
    Other: CircleDollarSign,
};

const typeLabels: Record<LiabilityType, string> = {
    Mortgage: 'Mortgage / Rent',
    Utility_Bills: 'Utility Bills',
    Medical_Bills: 'Medical Bills',
    Credit_Balance: 'Credit Balance',
    Personal_Loan: 'Personal Loan',
    Student_Loan: 'Student Loan',
    Commercial_Loan: 'Commercial Loan',
    Dowry: 'Dowry (Mahr)',
    Salary_Service_Fee: 'Salary / Fees',
    Other: 'Other',
};


// ─── Component ────────────────────────────────────────────

export default function LiabilitiesPage() {
    const { addLiability, updateLiability, removeLiability, settings, dashboard, prices, selectedYear, getLiabilitiesForYear } =
        useZakatStore();
    const yearLiabilities = getLiabilitiesForYear(selectedYear);
    const [activeTab, setActiveTab] = useState<LiabilityTab>('Bills');
    const [showForm, setShowForm] = useState(false);
    const [editingLiability, setEditingLiability] = useState<Liability | null>(null);

    const activeTabConfig = LIABILITY_TABS.find((t) => t.key === activeTab)!;
    const filteredLiabilities = yearLiabilities.filter((l) => activeTabConfig.types.includes(l.type));

    const [newType, setNewType] = useState<LiabilityType>(activeTabConfig.types[0]);
    const [newName, setNewName] = useState('');
    const [newTotal, setNewTotal] = useState('');
    const [newMonthly, setNewMonthly] = useState('');
    // '' = not entered; '0' = confirmed interest-free
    const [newInterest, setNewInterest] = useState('');
    const [newCurrency, setNewCurrency] = useState(settings.baseCurrency);
    const [newIsImmediate, setNewIsImmediate] = useState(false);
    const [joint, setJoint] = useState<JointOwnershipValue>(EMPTY_JOINT_OWNERSHIP);

    const formatCurrency = (n: number) =>
        new Intl.NumberFormat('en-US', {
            style: 'currency',
            currency: settings.baseCurrency || 'USD',
            maximumFractionDigits: 0,
        }).format(n);

    const handleTabSwitch = (tab: LiabilityTab) => {
        setActiveTab(tab);
        const tabConfig = LIABILITY_TABS.find((t) => t.key === tab)!;
        setNewType(tabConfig.types[0]);
        setShowForm(false);
        setEditingLiability(null);
    };

    const resetForm = () => {
        setNewName('');
        setNewTotal('');
        setNewMonthly('');
        setNewInterest('');
        setNewIsImmediate(false);
        setJoint(EMPTY_JOINT_OWNERSHIP);
    };

    const openFormForTab = () => {
        setEditingLiability(null);
        setNewType(activeTabConfig.types[0]);
        setNewCurrency(settings.baseCurrency);
        resetForm();
        setShowForm(true);
    };

    const openEditModal = (liability: Liability) => {
        setEditingLiability(liability);
        setNewType(liability.type);
        setNewName(liability.name);
        setNewTotal(liability.totalAmount.toString());
        setNewMonthly(liability.monthlyPayment.toString());
        setNewInterest(liability.monthlyInterest === undefined ? '' : liability.monthlyInterest.toString());
        setNewCurrency(liability.currency);
        setNewIsImmediate(liability.isImmediate || false);
        setJoint(jointOwnershipFrom(liability));
        setShowForm(true);
    };

    const interestField = (): Pick<Liability, 'monthlyInterest'> =>
        newInterest.trim() === '' ? {} : { monthlyInterest: Math.max(0, Number(newInterest) || 0) };
    const interestTooHigh = newInterest.trim() !== '' && (Number(newInterest) || 0) > (Number(newMonthly) || 0);

    const handleAdd = () => {
        const liability: Liability = {
            id: uuid(),
            zakatYear: selectedYear,
            type: newType,
            name: newName || typeLabels[newType],
            currency: newCurrency,
            totalAmount: Number(newTotal) || 0,
            monthlyPayment: Number(newMonthly) || 0,
            ...interestField(),
            isImmediate: newIsImmediate,
            ...jointOwnershipFields(joint, false),
        };

        addLiability(liability);

        resetForm();
        setShowForm(false);
    };

    const handleUpdate = () => {
        if (!editingLiability) return;
        const liability: Liability = {
            id: editingLiability.id,
            zakatYear: selectedYear,
            type: newType,
            name: newName || typeLabels[newType],
            currency: newCurrency,
            totalAmount: Number(newTotal) || 0,
            monthlyPayment: Number(newMonthly) || 0,
            ...interestField(),
            isImmediate: newIsImmediate,
            ...jointOwnershipFields(joint, false),
        };

        updateLiability(liability);

        setEditingLiability(null);
        setShowForm(false);
    };

    const handleDelete = (id: string) => {
        removeLiability(id);
    };

    // Quick toggle immediate — inline without opening modal
    const toggleImmediate = (liability: Liability) => {
        const updated = { ...liability, isImmediate: !liability.isImmediate };
        updateLiability(updated);
    };

    // Tab counts & totals
    const tabCounts = LIABILITY_TABS.reduce((acc, tab) => {
        acc[tab.key] = yearLiabilities.filter((l) => tab.types.includes(l.type)).length;
        return acc;
    }, {} as Record<LiabilityTab, number>);

    // Each debt in the home currency, at the rate locked when it was entered; your share of joint debts only.
    const rates = effectiveRates(prices.exchangeRates, settings.fxRates, settings.baseCurrency);
    const inBase = (amount: number, l: Liability) => itemToBase(amount, l, settings.baseCurrency, rates) * ownershipFraction(l);
    const tabTotal = filteredLiabilities.reduce((s, l) => s + inBase(l.totalAmount, l), 0);
    const totalDebt = yearLiabilities.reduce((s, l) => s + inBase(l.totalAmount, l), 0);
    const totalMonthly = yearLiabilities.reduce((s, l) => s + inBase(l.monthlyPayment, l), 0);

    return (
        <div className="space-y-6">
            {/* Header */}
            <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
                <div className="space-y-1">
                    <h1 className="font-display text-[2.25rem] sm:text-[2.75rem] leading-[1.05] text-foreground flex items-center gap-2">
                        Debts
                    </h1>
                    <p className="text-sm font-medium text-muted-foreground">
                        {yearLiabilities.length} debt{yearLiabilities.length !== 1 ? 's' : ''} in {selectedYear}
                    </p>
                </div>
                <div className="flex items-center gap-3 sm:justify-end">
                    <YearSelector />
                    <button
                        onClick={openFormForTab}
                        className="inline-flex items-center justify-center gap-2 px-4 py-2 text-sm font-medium rounded-md bg-primary text-primary-foreground hover:bg-primary-hover transition-colors"
                    >
                        <Plus size={16} />
                        Add Debt
                    </button>
                </div>
            </div>

            {/* Section Tabs */}
            <div className="flex overflow-x-auto gap-2 pb-2 -mx-4 px-4 sm:mx-0 sm:px-0 custom-scrollbar hide-scrollbar-sm">
                {LIABILITY_TABS.map((tab) => {
                    const isActive = activeTab === tab.key;
                    const count = tabCounts[tab.key];
                    return (
                        <button
                            key={tab.key}
                            onClick={() => handleTabSwitch(tab.key)}
                            className={`flex whitespace-nowrap items-center gap-2 px-4 py-2 rounded-md text-sm font-medium transition-all border ${isActive
                                ? 'bg-primary/10 text-primary border-primary/30 '
                                : 'bg-transparent text-muted-foreground border-transparent hover:bg-secondary/50 hover:text-foreground'
                                }`}
                        >
                            <tab.icon size={16} className={isActive ? 'text-primary' : 'opacity-70'} />
                            {tab.label}
                            {count > 0 && (
                                <span className={`px-2 py-0.5 rounded-full text-xs font-semibold ${isActive ? 'bg-primary/20 text-primary' : 'bg-secondary text-secondary-foreground'}`}>
                                    {count}
                                </span>
                            )}
                        </button>
                    );
                })}
            </div>

            {/* Madhab notice */}
            <div className="rounded-xl border border-primary/20 bg-primary/5 p-5">
                <div className="flex gap-3">
                    <div className="w-8 h-8 rounded-lg bg-primary/10 flex items-center justify-center flex-shrink-0 mt-0.5">
                        <GraduationCap size={16} className="text-primary" />
                    </div>
                    <div>
                        <p className="text-sm font-medium text-foreground">
                            <strong className="text-primary">{settings.debtRule ? 'Your setting' : `${settings.madhab} school`}:</strong>{' '}
                            {resolveRules(settings).debtRule === 'Twelve_Months'
                                ? 'Deducting 12 months of payments for long-term debts + full amount of immediate debts.'
                                : 'Only immediately due debts are deductible from your zakatable wealth.'}
                        </p>
                        <p className="text-sm font-semibold text-foreground mt-2">
                            Deduction applied: <span className="text-primary">{formatCurrency(dashboard.liabilityDeduction)}</span>
                        </p>
                    </div>
                </div>
            </div>

            {/* Tab total */}
            {filteredLiabilities.length > 0 && (
                <div className="flex items-center justify-between px-2 text-sm font-semibold text-foreground">
                    <span>{activeTabConfig.label} Total</span>
                    <span>{formatCurrency(tabTotal)}</span>
                </div>
            )}

            {/* Liabilities list for active tab */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {filteredLiabilities.map((liability) => {
                    const Icon = typeIcons[liability.type] || CircleDollarSign;
                    return (
                        <div
                            key={liability.id}
                            className="group rounded-xl border border-border bg-card text-card-foreground p-5 hover:border-primary/30 transition-all focus-within:ring-2 focus-within:ring-primary/20"
                        >
                            <div className="flex flex-col h-full justify-between gap-4">
                                <div className="flex items-start gap-4">
                                    <div className={`w-12 h-12 rounded-xl bg-muted text-muted-foreground flex items-center justify-center flex-shrink-0`}>
                                        <Icon size={20} strokeWidth={1.75} />
                                    </div>
                                    <div className="flex-1 min-w-0">
                                        <div className="flex items-center justify-between gap-2 mb-1">
                                            <p className="text-base font-bold text-foreground truncate">{liability.name}</p>
                                            <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-all focus-within:opacity-100">
                                                <button
                                                    onClick={() => openEditModal(liability)}
                                                    className="p-1.5 rounded-md text-muted-foreground hover:text-primary hover:bg-primary/10 transition-colors focus:opacity-100 focus:outline-none focus:ring-2 focus:ring-primary"
                                                    title="Edit Liability"
                                                >
                                                    <Pencil size={14} />
                                                </button>
                                                <button
                                                    onClick={() => handleDelete(liability.id)}
                                                    className="p-1.5 rounded-md text-muted-foreground hover:text-destructive hover:bg-destructive/10 transition-colors focus:opacity-100 focus:outline-none focus:ring-2 focus:ring-destructive"
                                                    title="Delete Liability"
                                                >
                                                    <Trash2 size={14} />
                                                </button>
                                            </div>
                                        </div>
                                        <div className="flex flex-wrap gap-2 items-center mb-3">
                                            <span className="px-2 py-0.5 rounded-md bg-secondary text-[10px] font-semibold text-secondary-foreground uppercase tracking-wider">
                                                {typeLabels[liability.type]}
                                            </span>
                                            {/* Clickable immediate toggle */}
                                            <button
                                                onClick={() => toggleImmediate(liability)}
                                                className={`px-2 py-0.5 rounded-md text-[10px] font-bold uppercase tracking-wider transition-all border outline-none focus:ring-2 ${liability.isImmediate
                                                    ? 'bg-destructive/10 text-destructive border-destructive/20 hover:bg-destructive/20 focus:ring-destructive'
                                                    : 'bg-secondary text-secondary-foreground border-border hover:bg-secondary/80 focus:ring-secondary-foreground/50'
                                                    }`}
                                                title={liability.isImmediate ? 'Click to mark as long-term' : 'Click to mark as immediate'}
                                            >
                                                {liability.isImmediate ? '⚡ Immediate' : '○ Long-term'}
                                            </button>
                                            {liability.currency !== settings.baseCurrency && (
                                                <span className="px-2 py-0.5 rounded-md bg-primary/10 text-[10px] font-semibold text-primary uppercase tracking-wider">
                                                    {liability.currency}
                                                </span>
                                            )}
                                        </div>
                                    </div>
                                </div>
                                <div className="grid grid-cols-2 gap-4 pt-4 border-t border-border">
                                    <div>
                                        <p className="text-xs font-medium text-muted-foreground mb-1 uppercase">Total</p>
                                        <p className="text-sm font-semibold text-foreground truncate">
                                            {liability.currency} {liability.totalAmount.toLocaleString()}
                                        </p>
                                        {liability.ownership === 'Joint' && (
                                            <p className="text-[11px] text-primary mt-0.5">
                                                Joint · my share {Math.round(ownershipFraction(liability) * 100)}%{liability.coOwnerName ? ` · with ${liability.coOwnerName}` : ''}
                                            </p>
                                        )}
                                    </div>
                                    <div>
                                        <p className="text-xs font-medium text-muted-foreground mb-1 uppercase">Monthly</p>
                                        <p className="text-sm font-semibold text-foreground truncate">
                                            {liability.currency} {liability.monthlyPayment.toLocaleString()}
                                        </p>
                                        {!!liability.monthlyInterest && (
                                            <p className="text-[11px] text-muted-foreground mt-0.5">
                                                incl. {liability.currency} {liability.monthlyInterest.toLocaleString()} interest, not deducted
                                            </p>
                                        )}
                                    </div>
                                </div>
                                {interestMissing(liability) && (
                                    <button
                                        type="button"
                                        onClick={() => openEditModal(liability)}
                                        className="mt-3 w-full text-left rounded-md border border-warning/30 bg-brass-soft px-3 py-2 text-xs text-foreground hover:bg-brass-soft/70"
                                    >
                                        <span className="font-semibold">Does this payment include interest?</span> Interest isn&apos;t deducted from your Zakat, so add the interest part, or 0 if there&apos;s none.
                                    </button>
                                )}
                                {describeLock(liability, settings.baseCurrency) && (
                                    <p className="mt-3 text-xs text-muted-foreground" title="Converted once, when you entered it. Edit the amount or currency to use a new rate.">
                                        {formatCurrency(inBase(liability.totalAmount, liability))} at {describeLock(liability, settings.baseCurrency)}
                                    </p>
                                )}
                            </div>
                        </div>
                    );
                })}
            </div>

            {/* Empty state */}
            {filteredLiabilities.length === 0 && (
                <div className="rounded-xl border border-dashed border-border bg-card/50 p-12 text-center">
                    <div className="w-16 h-16 mx-auto mb-5 rounded-2xl bg-primary/10 flex items-center justify-center">
                        <activeTabConfig.icon size={28} className="text-primary" />
                    </div>
                    <h3 className="text-lg font-semibold text-foreground mb-2">
                        No {activeTabConfig.label.toLowerCase()} for {selectedYear}
                    </h3>
                    <p className="text-sm text-muted-foreground mb-6 max-w-sm mx-auto leading-relaxed">
                        {activeTab === 'Bills' && 'Add credit card balances, utility bills, or medical bills.'}
                        {activeTab === 'Loans' && 'Add mortgages, student loans, personal loans, or other debts.'}
                    </p>
                    <button
                        onClick={openFormForTab}
                        className="inline-flex items-center justify-center gap-2 px-4 py-2 text-sm font-medium rounded-md bg-secondary text-secondary-foreground hover:bg-secondary/80 transition-colors border border-border"
                    >
                        <Plus size={16} />
                        Add {activeTabConfig.label.split(' ')[0]}
                    </button>
                </div>
            )}

            {/* Summary */}
            {yearLiabilities.length > 0 && (
                <div className="rounded-xl border border-border bg-card text-card-foreground p-6 mt-6">
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-6 divide-y sm:divide-y-0 sm:divide-x divide-border text-center">
                        <div className="flex flex-col items-center justify-center">
                            <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-2">Total Debt</p>
                            <p className="text-2xl font-bold text-foreground">{formatCurrency(totalDebt)}</p>
                        </div>
                        <div className="flex flex-col items-center justify-center pt-6 sm:pt-0">
                            <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-2">Monthly Payments</p>
                            <p className="text-2xl font-bold text-foreground">{formatCurrency(totalMonthly)}</p>
                        </div>
                        <div className="flex flex-col items-center justify-center pt-6 sm:pt-0">
                            <p className="text-xs font-semibold text-primary uppercase tracking-wider mb-2">Zakat Deduction</p>
                            <p className="text-2xl font-bold text-primary">{formatCurrency(dashboard.liabilityDeduction)}</p>
                        </div>
                    </div>
                </div>
            )}

            {/* ─── Add / Edit Form Modal ───────────────────────── */}
            {showForm && (
                <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
                    <div className="absolute inset-0 bg-background/80 backdrop-blur-sm" onClick={() => { setShowForm(false); setEditingLiability(null); }} />
                    <div className="relative w-full max-w-md max-h-[90vh] overflow-y-auto rounded-xl bg-card text-card-foreground border border-border shadow-overlay p-6 custom-scrollbar">
                        <div className="flex items-center justify-between mb-6 sticky top-0 bg-card z-10 py-2 border-b border-border">
                            <h2 className="text-lg font-semibold text-foreground">
                                {editingLiability ? 'Edit Liability' : `Add ${activeTabConfig.label}`}
                            </h2>
                            <button onClick={() => { setShowForm(false); setEditingLiability(null); }} className="p-2 rounded-lg hover:bg-secondary text-muted-foreground hover:text-foreground transition-colors">
                                <X size={20} />
                            </button>
                        </div>

                        <div className="space-y-5">
                            {/* Type — only show types for current tab */}
                            <div>
                                <label className="field-label">Type</label>
                                <div className="grid grid-cols-2 gap-2">
                                    {activeTabConfig.types.map((t) => (
                                        <button
                                            key={t}
                                            type="button"
                                            onClick={() => setNewType(t)}
                                            className={`h-10 px-3 rounded-[10px] text-sm font-medium transition-colors border ${newType === t
                                                ? 'bg-primary-soft text-primary border-primary/30'
                                                : 'bg-background text-muted-foreground border-border hover:bg-secondary/50'
                                                }`}
                                        >
                                            {typeLabels[t]}
                                        </button>
                                    ))}
                                </div>
                            </div>

                            {/* Name */}
                            <div>
                                <label className="field-label">Name</label>
                                <input
                                    type="text"
                                    value={newName}
                                    onChange={(e) => setNewName(e.target.value)}
                                    placeholder={typeLabels[newType]}
                                    className="field w-full"
                                />
                            </div>

                            {/* Currency & Amounts Row */}
                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                                <div className="sm:col-span-2">
                                    <label className="field-label">Currency</label>
                                    <div className="flex flex-wrap gap-2">
                                        {CURRENCIES.map((cur) => (
                                            <button
                                                key={cur}
                                                type="button"
                                                onClick={() => setNewCurrency(cur)}
                                                className={`px-3 py-1.5 rounded-md text-xs font-semibold transition-all border ${newCurrency === cur
                                                    ? 'bg-primary/10 text-primary border-primary/30 '
                                                    : 'bg-background text-muted-foreground border-border hover:bg-secondary/50'
                                                    }`}
                                            >
                                                {cur}
                                            </button>
                                        ))}
                                    </div>
                                    {newCurrency !== settings.baseCurrency && (
                                            <p className="mt-2 text-xs text-muted-foreground">
                                                Converted to {settings.baseCurrency} once, at today&apos;s rate, and kept. It only changes if you edit the amount or currency.
                                            </p>
                                        )}
                                </div>

                                <div>
                                    <label className="field-label">Total owed</label>
                                    <MoneyInput currency={newCurrency} value={newTotal} onChange={(e) => setNewTotal(e.target.value)} placeholder="0" />
                                </div>

                                <div>
                                    <label className="field-label">Monthly payment</label>
                                    <MoneyInput currency={newCurrency} value={newMonthly} onChange={(e) => setNewMonthly(e.target.value)} placeholder="0" />
                                </div>

                                {!newIsImmediate && (
                                    <div className="sm:col-span-2">
                                        <label className="field-label">Interest part of the monthly payment</label>
                                        <MoneyInput currency={newCurrency} value={newInterest} onChange={(e) => setNewInterest(e.target.value)} placeholder="Leave blank if you don't know" />
                                        <p className="field-help mt-1">
                                            Interest isn&apos;t deducted from your Zakat, only the rest of the payment is. Your lender&apos;s statement shows the split. Enter 0 if the loan is interest-free.
                                        </p>
                                        {interestTooHigh && (
                                            <p className="mt-1 text-xs text-destructive">The interest part can&apos;t be more than the whole monthly payment.</p>
                                        )}
                                    </div>
                                )}
                            </div>

                            {/* Ownership: only me / joint */}
                            <JointOwnershipFields value={joint} onChange={setJoint} kind="liability" />

                            {/* Due this year: deducted in full */}
                            <div className="flex items-center justify-between gap-3 p-3 rounded-xl border border-border bg-secondary/30">
                                <div>
                                    <p className="text-sm font-medium text-foreground">Due this year</p>
                                    <p className="field-help">Deduct the whole amount, where your madhab allows it</p>
                                </div>
                                <Switch checked={newIsImmediate} onChange={setNewIsImmediate} label="Due this year" />
                            </div>

                            <button
                                onClick={editingLiability ? handleUpdate : handleAdd}
                                disabled={interestTooHigh}
                                className="w-full mt-6 disabled:opacity-50 py-2.5 rounded-md text-sm font-medium bg-primary text-primary-foreground hover:bg-primary-hover transition-colors"
                            >
                                {editingLiability ? 'Save Changes' : `Add ${activeTabConfig.label.split(' ')[0]}`}
                            </button>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
}
