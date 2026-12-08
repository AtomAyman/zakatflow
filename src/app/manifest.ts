import type { MetadataRoute } from 'next';
import { BRAND } from '@/lib/brand';

export default function manifest(): MetadataRoute.Manifest {
    return {
        name: BRAND.name,
        short_name: BRAND.name,
        description: BRAND.positioning,
        start_url: '/dashboard',
        display: 'standalone',
        background_color: '#F4F7F7',
        theme_color: '#0E6A66',
        icons: [
            { src: '/brand/zakatfolio-app-icon-192.png', sizes: '192x192', type: 'image/png', purpose: 'maskable' },
            { src: '/brand/zakatfolio-app-icon-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
            { src: '/brand/zakatfolio-app-icon-192.png', sizes: '192x192', type: 'image/png', purpose: 'any' },
            { src: '/brand/zakatfolio-app-icon-512.png', sizes: '512x512', type: 'image/png', purpose: 'any' },
        ],
    };
}
