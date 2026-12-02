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
}: {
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
            className={cn(
                'w-full text-left flex items-start gap-3 rounded-xl border p-4 transition-colors',
                selected ? 'border-primary bg-primary/5 ring-1 ring-primary' : 'border-border bg-card hover:bg-secondary/50'
            )}
        >
            <span
                className={cn(
                    'mt-0.5 flex size-5 shrink-0 items-center justify-center border',
                    multi ? 'rounded-md' : 'rounded-full',
                    selected ? 'border-primary bg-primary text-primary-foreground' : 'border-border bg-background'
                )}
            >
                {selected && <Check size={13} strokeWidth={3} />}
            </span>
            <span className="min-w-0">
                <span className="block font-medium text-foreground">{title}</span>
                {hint && <span className="block text-sm text-muted-foreground mt-0.5">{hint}</span>}
            </span>
        </button>
    );
}
