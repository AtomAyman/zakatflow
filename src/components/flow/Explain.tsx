'use client';

import { useState } from 'react';
import { HelpCircle } from 'lucide-react';

/** A small "Why?" link that opens a plain-language explanation in place. */
export default function Explain({ label = 'Why?', children }: { label?: string; children: React.ReactNode }) {
    const [open, setOpen] = useState(false);
    return (
        <div className="text-sm">
            <button
                type="button"
                onClick={() => setOpen((o) => !o)}
                aria-expanded={open}
                className="inline-flex items-center gap-1.5 text-primary font-semibold hover:text-primary-hover"
            >
                <HelpCircle size={16} strokeWidth={1.75} />
                {label}
            </button>
            {open && (
                <p className="mt-2 rounded-[10px] bg-muted px-4 py-3 text-foreground leading-relaxed">
                    {children}
                </p>
            )}
        </div>
    );
}
