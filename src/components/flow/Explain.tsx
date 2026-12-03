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
                className="inline-flex items-center gap-1 text-primary font-medium hover:underline underline-offset-4"
            >
                <HelpCircle size={14} />
                {label}
            </button>
            {open && (
                <p className="mt-2 rounded-lg bg-secondary/60 border border-border px-3 py-2 text-muted-foreground leading-relaxed">
                    {children}
                </p>
            )}
        </div>
    );
}
