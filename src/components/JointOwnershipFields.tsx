'use client';

import type { CoOwnerZakatStatus, Ownership } from '@/lib/types';
import { DEFAULT_JOINT_SHARE } from '@/lib/types';

export interface JointOwnershipValue {
    ownership: Ownership;
    share: string;              // text input, 0-100
    coOwnerName: string;
    payForCoOwner: boolean;
    coOwnerZakatStatus: CoOwnerZakatStatus;
}

export const EMPTY_JOINT_OWNERSHIP: JointOwnershipValue = {
    ownership: 'Sole',
    share: String(DEFAULT_JOINT_SHARE),
    coOwnerName: '',
    payForCoOwner: false,
    coOwnerZakatStatus: 'Unsure',
};

/** Form value from a saved asset or liability. */
export function jointOwnershipFrom(item: {
    ownership?: Ownership;
    ownershipShare?: number;
    coOwnerName?: string;
    payForCoOwner?: boolean;
    coOwnerZakatStatus?: CoOwnerZakatStatus;
}): JointOwnershipValue {
    return {
        ownership: item.ownership ?? 'Sole',
        share: String(item.ownershipShare ?? DEFAULT_JOINT_SHARE),
        coOwnerName: item.coOwnerName ?? '',
        payForCoOwner: item.payForCoOwner ?? false,
        coOwnerZakatStatus: item.coOwnerZakatStatus ?? 'Unsure',
    };
}

/** Fields to save on the record. `withPayment` is false for liabilities. */
export function jointOwnershipFields(v: JointOwnershipValue, withPayment: boolean) {
    if (v.ownership !== 'Joint') {
        return {
            ownership: 'Sole' as const,
            ownershipShare: undefined,
            coOwnerName: undefined,
            ...(withPayment ? { payForCoOwner: false, coOwnerZakatStatus: undefined } : {}),
        };
    }
    const n = Number(v.share);
    const share = Number.isFinite(n) && v.share.trim() !== '' ? Math.min(100, Math.max(0, n)) : DEFAULT_JOINT_SHARE;
    return {
        ownership: 'Joint' as const,
        ownershipShare: share,
        coOwnerName: v.coOwnerName.trim() || undefined,
        ...(withPayment
            ? {
                payForCoOwner: v.payForCoOwner,
                coOwnerZakatStatus: v.payForCoOwner ? v.coOwnerZakatStatus : undefined,
            }
            : {}),
    };
}

const chip = (active: boolean) =>
    `px-2 py-2 rounded-xl text-[11px] font-semibold transition-all ${active
        ? 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-400 border border-emerald-500/30 shadow-sm'
        : 'bg-secondary text-muted-foreground border border-border hover:bg-secondary/80'}`;

const input =
    'w-full px-4 py-3 rounded-xl bg-background border border-input text-foreground placeholder-muted-foreground text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500/40 transition-all shadow-sm';

const STATUS_LABELS: Record<CoOwnerZakatStatus, string> = {
    Due: 'Yes',
    Not_Due: 'No',
    Unsure: 'Not sure',
};

/**
 * "Who owns this?" for an asset or a debt. Zakat follows ownership, not the
 * name on the account, so a joint item counts only your share.
 */
export default function JointOwnershipFields({
    value,
    onChange,
    kind,
}: {
    value: JointOwnershipValue;
    onChange: (v: JointOwnershipValue) => void;
    kind: 'asset' | 'liability';
}) {
    const set = (patch: Partial<JointOwnershipValue>) => onChange({ ...value, ...patch });
    const isJoint = value.ownership === 'Joint';
    const who = value.coOwnerName.trim() || 'your co-owner';

    return (
        <div className="space-y-3">
            {/* Owned by me unless switched on */}
            <div className="flex items-center justify-between gap-3 p-3 rounded-xl border border-border bg-secondary/30">
                <div>
                    <p className="text-sm font-medium text-foreground">{kind === 'asset' ? 'Jointly owned' : 'Joint debt'}</p>
                    <p className="text-[11px] text-muted-foreground">
                        {isJoint
                            ? 'Shared with someone else'
                            : kind === 'asset' ? 'Owned by me' : 'Owed by me'}
                    </p>
                </div>
                <button
                    type="button" role="switch" aria-checked={isJoint}
                    aria-label={kind === 'asset' ? 'Jointly owned' : 'Joint debt'}
                    onClick={() => set({ ownership: isJoint ? 'Sole' : 'Joint' })}
                    className={`relative inline-flex h-6 w-11 flex-shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors ${isJoint ? 'bg-emerald-600' : 'bg-muted'}`}
                >
                    <span className={`inline-block h-5 w-5 transform rounded-full bg-white shadow transition ${isJoint ? 'translate-x-5' : 'translate-x-0'}`} />
                </button>
            </div>

            {isJoint && (
                <div className="space-y-3 rounded-xl border border-border bg-secondary/40 p-3">
                    <div className="grid grid-cols-2 gap-2">
                        <div>
                            <label className="block text-[11px] text-muted-foreground font-medium mb-1">My share %</label>
                            <input
                                type="number" min={0} max={100} inputMode="decimal"
                                value={value.share}
                                onChange={(e) => set({ share: e.target.value })}
                                placeholder={String(DEFAULT_JOINT_SHARE)}
                                className={input}
                            />
                        </div>
                        <div>
                            <label className="block text-[11px] text-muted-foreground font-medium mb-1">Co-owner</label>
                            <input
                                type="text"
                                value={value.coOwnerName}
                                onChange={(e) => set({ coOwnerName: e.target.value })}
                                placeholder="e.g. Sara"
                                className={input}
                            />
                        </div>
                    </div>
                    <p className="text-[11px] text-muted-foreground">
                        {kind === 'asset'
                            ? 'Zakat follows ownership, not the name on the account. Use your share of what was put in; if that can’t be told apart, use 50%. Only your share counts toward your Zakat and your Nisab.'
                            : 'Only your share of a joint debt is deducted from your wealth.'}
                    </p>

                    {kind === 'asset' && (
                        <>
                            <label className="flex items-start gap-2 text-xs text-foreground cursor-pointer">
                                <input
                                    type="checkbox"
                                    checked={value.payForCoOwner}
                                    onChange={(e) => set({ payForCoOwner: e.target.checked })}
                                    className="mt-0.5 accent-emerald-600"
                                />
                                <span>
                                    I also pay {who}&rsquo;s Zakat on their share
                                    <span className="block text-[11px] text-muted-foreground">
                                        With their permission. It&rsquo;s shown as its own line and never counted toward your Nisab.
                                    </span>
                                </span>
                            </label>

                            {value.payForCoOwner && (
                                <div className="space-y-2">
                                    <label className="block text-[11px] text-muted-foreground font-medium">
                                        Does {who} have Zakat due this year?
                                    </label>
                                    <div className="grid grid-cols-3 gap-2">
                                        {(['Due', 'Not_Due', 'Unsure'] as CoOwnerZakatStatus[]).map((s) => (
                                            <button key={s} type="button" className={chip(value.coOwnerZakatStatus === s)}
                                                onClick={() => set({ coOwnerZakatStatus: s })}>
                                                {STATUS_LABELS[s]}
                                            </button>
                                        ))}
                                    </div>
                                    <p className="text-[11px] text-muted-foreground">
                                        {value.coOwnerZakatStatus === 'Due'
                                            ? 'Their share is added to what you pay this year.'
                                            : 'Zakat is only due if their own wealth reaches Nisab, so their share is shown as optional giving, not Zakat owed.'}
                                    </p>
                                </div>
                            )}
                        </>
                    )}
                </div>
            )}
        </div>
    );
}
