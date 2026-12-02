/**
 * Name and words that change with the brand. The name isn't decided yet, so
 * every screen reads it from here; set NEXT_PUBLIC_APP_NAME to try one out.
 * Colours and type live in the token block at the top of app/globals.css.
 */
export const BRAND = {
    name: process.env.NEXT_PUBLIC_APP_NAME || 'NisabFlow',
    tagline: 'The private, precise Zakat dashboard.',
} as const;
