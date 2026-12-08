import { BRAND } from '@/lib/brand';
import { cn } from '@/lib/utils';

/**
 * The Zakatfolio Z tile (docs/brand §3). The mark's colours are fixed and
 * never follow the theme, so the same file works on light and dark.
 * `variant="lockup"` adds the serif wordmark beside it, sized to the brand
 * ratio (cap height ≈ 74% of the mark, gap ≈ 24%).
 */
export default function Logo({
    size = 40,
    variant = 'mark',
    className,
}: {
    size?: number;
    variant?: 'mark' | 'lockup';
    className?: string;
}) {
    // eslint-disable-next-line @next/next/no-img-element
    const mark = <img src="/brand/zakatfolio-mark.svg" alt={variant === 'mark' ? BRAND.name : ''} width={size} height={size} className="shrink-0" />;
    if (variant === 'mark') return <span className={cn('inline-flex', className)}>{mark}</span>;
    return (
        <span className={cn('inline-flex items-center', className)} style={{ gap: Math.round(size * 0.24) }}>
            {mark}
            <span className="font-display text-foreground leading-none tracking-[-0.005em]" style={{ fontSize: Math.round(size * 1.05) }}>
                {BRAND.name}
            </span>
        </span>
    );
}
