'use client';

import Image from 'next/image';
import { BRAND } from '@/lib/brand';

export default function Logo({ size = 40 }: { size?: number }) {
    return (
        <Image
            src="/ZakatFlow_Logo_Clear.png"
            alt={BRAND.name}
            width={size}
            height={size}
            className="object-contain"
            priority
        />
    );
}
