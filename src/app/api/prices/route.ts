import { NextResponse } from 'next/server';
import { getMetalPrices } from '@/lib/price-service';

export async function GET() {
    try {
        const prices = await getMetalPrices();
        return NextResponse.json({ data: prices });
    } catch (error) {
        console.error('Price fetch error:', error);
        // No fallback figures: without today's gold and silver prices Nisab can't
        // be worked out, and the app says so instead of using an old price.
        return NextResponse.json({ data: null, error: 'prices_unavailable' }, { status: 503 });
    }
}
