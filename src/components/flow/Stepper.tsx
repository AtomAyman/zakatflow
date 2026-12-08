'use client';

import { Check, AlertTriangle } from 'lucide-react';
import { cn } from '@/lib/utils';
import type { StepState } from '@/lib/zakat-year';

export interface StepperItem {
    id: string;
    title: string;
    short: string;
    state: StepState;
}

/** The five steps of This Year's Zakat. Any step can be opened, in any order. */
export default function Stepper({
    items,
    active,
    onSelect,
}: {
    items: StepperItem[];
    active: string;
    onSelect: (id: string) => void;
}) {
    return (
        <ol className="grid grid-cols-5 gap-1 sm:gap-2" aria-label="Steps">
            {items.map((s, i) => {
                const isActive = s.id === active;
                return (
                    <li key={s.id}>
                        <button
                            type="button"
                            onClick={() => onSelect(s.id)}
                            aria-current={isActive ? 'step' : undefined}
                            className={cn(
                                'w-full flex flex-col items-center gap-1.5 rounded-lg px-1 py-2 transition-colors',
                                isActive ? 'bg-primary/10' : 'hover:bg-secondary/60'
                            )}
                        >
                            <span
                                className={cn(
                                    'flex size-8 items-center justify-center rounded-full border text-sm font-semibold',
                                    s.state === 'done' && 'border-success bg-success text-success-foreground',
                                    s.state === 'blocked' && 'border-warning bg-warning text-warning-foreground',
                                    s.state === 'in_progress' && 'border-primary text-primary bg-background',
                                    s.state === 'todo' && 'border-border text-muted-foreground bg-background',
                                    isActive && s.state !== 'done' && s.state !== 'blocked' && 'ring-2 ring-primary/30'
                                )}
                            >
                                {s.state === 'done' ? (
                                    <Check size={15} strokeWidth={3} />
                                ) : s.state === 'blocked' ? (
                                    <AlertTriangle size={14} />
                                ) : (
                                    i + 1
                                )}
                            </span>
                            <span
                                className={cn(
                                    'text-[11px] sm:text-xs font-medium text-center leading-tight',
                                    isActive ? 'text-foreground' : 'text-muted-foreground'
                                )}
                            >
                                <span className="sm:hidden">{s.short}</span>
                                <span className="hidden sm:inline">{s.title}</span>
                            </span>
                        </button>
                    </li>
                );
            })}
        </ol>
    );
}
