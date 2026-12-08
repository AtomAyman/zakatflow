'use client';

import { cn } from '@/lib/utils';

function symbolFor(currency: string): string {
    try {
        const part = new Intl.NumberFormat('en-US', { style: 'currency', currency, currencyDisplay: 'narrowSymbol' })
            .formatToParts(0)
            .find((p) => p.type === 'currency')?.value;
        // A bare "$" is ambiguous across USD/CAD/AUD…; show the code then.
        return part && part !== '$' && part.length <= 2 ? part : currency;
    } catch {
        return currency;
    }
}

/** Money field (brand §10): currency prefix inside the field, tabular figures, right-aligned. */
export default function MoneyInput({
    currency,
    className,
    ...props
}: React.InputHTMLAttributes<HTMLInputElement> & { currency: string }) {
    return (
        <div className={cn('money-field', className)}>
            <span className="money-prefix" aria-hidden>
                {symbolFor(currency || 'USD')}
            </span>
            <input type="number" inputMode="decimal" step="0.01" min="0" {...props} className="field" />
        </div>
    );
}
