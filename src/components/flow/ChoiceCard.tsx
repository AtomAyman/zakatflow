'use client';

import { Check } from 'lucide-react';
import { cn } from '@/lib/utils';

/** A large, tappable option. Use inside a `role="radiogroup"` (single) or a group of checkboxes (multi). */
export default function ChoiceCard({
    selected,
    onSelect,
    title,
    hint,
    multi = false,
    badge,
    disabled = false,
}: {
    badge?: string;
    disabled?: boolean;
    selected: boolean;
    onSelect: () => void;
    title: string;
    hint?: string;
    multi?: boolean;
}) {
    return (
        <button
            type="button"
            role={multi ? 'checkbox' : 'radio'}
            aria-checked={selected}
            onClick={onSelect}
            disabled={disabled}
            className={cn(
                'w-full text-left flex items-start gap-3 rounded-2xl border p-4 min-h-14 transition-colors duration-[var(--duration-fast)] ease-soft',
                selected ? 'border-primary bg-primary-soft ring-1 ring-primary' : 'border-border bg-card hover:bg-accent',
                disabled && 'opacity-60 cursor-not-allowed hover:bg-card'
            )}
        >
            <span
                className={cn(
                    'mt-0.5 flex size-5 shrink-0 items-center justify-center border',
                    multi ? 'rounded-md' : 'rounded-full',
                    selected ? 'border-primary bg-primary text-primary-foreground' : 'border-input bg-card'
                )}
            >
                {selected && <Check size={13} strokeWidth={3} />}
            </span>
            <span className="min-w-0">
                <span className="flex flex-wrap items-center gap-2 font-semibold text-foreground">
                    {title}
                    {badge && (
                        <span className="rounded-full border border-brass/50 bg-brass-soft px-2 py-0.5 text-[11px] font-semibold text-brass-ink">
                            {badge}
                        </span>
                    )}
                </span>
                {hint && <span className="block text-sm text-muted-foreground mt-0.5">{hint}</span>}
            </span>
        </button>
    );
}
