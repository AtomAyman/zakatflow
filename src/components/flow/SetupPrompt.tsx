'use client';

import Link from 'next/link';
import { Sparkles } from 'lucide-react';

/** Shown to people who already have data but haven't been through setup. Never forced. */
export default function SetupPrompt() {
    return (
        <div className="mb-6 flex flex-col sm:flex-row sm:items-center gap-3 rounded-xl border border-primary/30 bg-primary/5 px-4 py-3">
            <Sparkles size={18} className="text-primary shrink-0" />
            <p className="flex-1 text-sm text-foreground">
                Take a minute to confirm your madhab, Nisab and Zakat date. Your figures stay as they are.
            </p>
            <Link
                href="/dashboard/setup"
                className="inline-flex items-center justify-center rounded-lg bg-primary px-3 py-2 text-sm font-semibold text-primary-foreground hover:bg-primary/90"
            >
                Review setup
            </Link>
        </div>
    );
}
