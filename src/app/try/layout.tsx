import type { Metadata } from 'next';
import { BRAND } from '@/lib/brand';

export const metadata: Metadata = {
    title: 'Free Zakat calculator, no sign-up',
    description: `Work out your Zakat with today’s gold and silver nisab. Nothing is stored or sent: the figures stay in your browser. From ${BRAND.name}.`,
    alternates: { canonical: '/try' },
    openGraph: { title: `Free Zakat calculator · ${BRAND.name}`, url: '/try' },
};

export default function TryLayout({ children }: { children: React.ReactNode }) {
    return children;
}
