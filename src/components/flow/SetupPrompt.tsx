'use client';

import Link from 'next/link';
import { Sparkles } from 'lucide-react';

/** Shown to people who already have data but haven't been through setup. Never forced. */
export default function SetupPrompt() {
    return (
        <div className="mx-auto mb-6 max-w-[1080px] flex flex-col sm:flex-row sm:items-center gap-3 rounded-2xl border border-primary/30 bg-primary-soft px-4 py-3">
            <Sparkles size={18} strokeWidth={1.75} className="text-primary shrink-0" />
            <p className="flex-1 text-sm text-foreground">
                Finish setting up: your madhab, Zakat date and nisab. It takes a minute, and your figures stay as they are.
            </p>
            <Link
                href="/dashboard/setup"
                className="inline-flex h-10 items-center justify-center rounded-[10px] bg-primary px-4 text-sm font-semibold text-primary-foreground hover:bg-primary-hover"
            >
                Finish setup
            </Link>
        </div>
    );
}
