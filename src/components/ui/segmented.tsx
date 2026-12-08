'use client';

import { useRef } from 'react';
import { cn } from '@/lib/utils';

/** Segmented control for 2–4 options (brand §10). Arrow keys move between options. */
export default function Segmented<T extends string>({
    label,
    value,
    options,
    onChange,
    size = 'sm',
    className,
}: {
    label: string;
    value: T;
    options: { value: T; label: React.ReactNode }[];
    onChange: (v: T) => void;
    size?: 'sm' | 'md';
    className?: string;
}) {
    const refs = useRef<(HTMLButtonElement | null)[]>([]);
    const onKey = (e: React.KeyboardEvent, i: number) => {
        const d = e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? -1 : 0;
        if (!d) return;
        e.preventDefault();
        const n = (i + d + options.length) % options.length;
        onChange(options[n].value);
        refs.current[n]?.focus();
    };
    return (
        <div role="radiogroup" aria-label={label} className={cn('inline-flex rounded-[10px] bg-muted p-0.5', className)}>
            {options.map((o, i) => {
                const active = o.value === value;
                return (
                    <button
                        key={o.value}
                        ref={(el) => {
                            refs.current[i] = el;
                        }}
                        type="button"
                        role="radio"
                        aria-checked={active}
                        tabIndex={active ? 0 : -1}
                        onClick={() => onChange(o.value)}
                        onKeyDown={(e) => onKey(e, i)}
                        className={cn(
                            'rounded-[8px] font-semibold transition-colors duration-[var(--duration-base)] ease-soft',
                            size === 'sm' ? 'h-8 px-3 text-[0.8125rem]' : 'h-9 px-4 text-sm',
                            active ? 'bg-card text-foreground shadow-[0_1px_2px_rgb(16_41_43/0.08)]' : 'text-muted-foreground hover:text-foreground'
                        )}
                    >
                        {o.label}
                    </button>
                );
            })}
        </div>
    );
}
