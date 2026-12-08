'use client';

import { cn } from '@/lib/utils';

/** On/off switch (brand §10), for settings like reminders. */
export default function Switch({
    checked,
    onChange,
    label,
    className,
}: {
    checked: boolean;
    onChange: (v: boolean) => void;
    label: string;
    className?: string;
}) {
    return (
        <button
            type="button"
            role="switch"
            aria-checked={checked}
            aria-label={label}
            onClick={() => onChange(!checked)}
            className={cn(
                'relative inline-flex h-6 w-11 shrink-0 items-center rounded-full transition-colors duration-[var(--duration-base)] ease-soft',
                checked ? 'bg-primary' : 'bg-input/60',
                className
            )}
        >
            <span
                className={cn(
                    'inline-block h-5 w-5 rounded-full bg-card shadow-[0_1px_2px_rgb(16_41_43/0.2)] transition-transform duration-[var(--duration-base)] ease-soft',
                    checked ? 'translate-x-[22px]' : 'translate-x-0.5'
                )}
            />
        </button>
    );
}
