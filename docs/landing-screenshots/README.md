# Landing page and marketing site

Built on `claude/zakatfolio-landing`, following `docs/brand/README.md`.

## Pages

| Route | What it is |
|---|---|
| `/` (`src/app/page.tsx`) | The landing page. Signed-in visitors still go to `/dashboard`; "Calculate my Zakat" still starts Google sign-in. |
| `/how-it-works` | The four steps, with the onboarding preview and the chart card. |
| `/privacy` | A plain-language privacy summary, marked **Draft for legal review**. |

`/how-it-works` and `/privacy` live in the `src/app/(marketing)/` route group, which shares the header and footer. All components are in `src/components/marketing/`.

## The landing page, top to bottom

1. **Hero:** "Zakat, made *clear.*", the promise line, the positioning line, the two CTAs and the trust row (Your sheet, your data · No bank linking · All four madhabs · Hijri Zakat date). On the right is a clickable **"This year's folio"** card with Overview, Payments and Past years tabs, Mark a payment (moves the paid/remaining meter), the Hawl ring with a live countdown to 1 Ramadan, and nisab.
2. **See it work:** the **"Where your wealth goes"** card, built as brand §9 specifies: Flow (Sankey) · Breakdown · Donut, the fixed `--chart-1..5` order, hover and keyboard tooltips, Highlight Zakat (Flow view only), a summary row under every view, and the table as the text alternative. The last view is remembered per device, and phones open on Donut.
3. **Your data lives in your Google Sheet:** a **mini calculator** (cash, gold by grams and karat, worn jewellery, stocks held short or long term, madhab) running the real `calculateDashboard` and `calculateAssetNetValue`. "Save to my sheet" writes rows into a stylised sheet with **Assets** and **Summary** tabs. New rows animate in and changed rows flash. The headers come from `ASSETS_TAB` in `src/lib/storage/schema.ts`.
4. **How it works:** three steps, plus a clickable **five-step onboarding preview** (one decision per screen, with a step bar, Back, Continue and "I'll decide later").
5. **Privacy and custody:** four literally true cards (see below).
6. **Madhabs and sources:** a **madhab switcher** over one sample portfolio. Worn jewellery counts only for Hanafi, and Hanafi also deducts 12 months of mortgage payments: Hanafi $1,316.47, Shafi'i/Maliki/Hanbali $1,440.00. Each madhab gets a one-line "why", followed by cards on sources and a "guidance, not a fatwa" note.
7. **Reminders and the Hawl date:** a date picker (1 Ramadan, 1 Muharram, 10 Dhul Hijjah) with the ring and a live countdown.
8. **A folio for every year:** History and the weekly backup copy, with a sample History tab (headers from `HISTORY_TAB`).
9. **FAQ** (plain `<details>`, also emitted as FAQPage JSON-LD), the **final CTA** ("Ready before Ramadan.") and the **footer** (lockup, tagline, promise).

Every demo is labelled **Sample figures**. All figures come from the real engine, using the fixed sample prices in `src/components/marketing/sample-data.ts`. No live price API is called. `sample-data.test.ts` locks the sample numbers.

## Claims checked against the code

- **Scope:** `drive.file` (`src/lib/auth.ts`). Sessions are JWT with no adapter, so there is no user database.
- **Figures in transit:** they pass through `/api/storage/changes` on the way to Sheets and are not stored. The copy says exactly this, rather than "we never see them".
- **Email reminders:** not live yet (setup says "on the way"), and the copy says so. Emails never contain figures.
- **Backup:** one rolling weekly copy in the user's Drive (`provider.ts`). Each finished year goes to the History tab.
- **Pricing:** "Everything you need to work out your Zakat correctly is free", matching `src/lib/plan.ts`.
- **Nisab:** shown as 87.48 g of gold or 612.36 g of silver, the engine's values. The brand guide's mockups say 85 g.

## Quality checks

- `npx tsc --noEmit`, `npx vitest run` (201 tests) and `npx next build` all pass. `/`, `/privacy` and `/how-it-works` prerender as static pages. ESLint is clean on all new files.
- Screenshots at 375, 768 and 1280 px in light and dark: no horizontal scroll at any width and no console errors.
- **Keyboard:** the segmented controls are radio groups with arrow keys, the folio tabs use arrow keys, and chart flows and segments are focusable and show their tooltip on focus. The onboarding moves focus to each new step's heading. There is a skip link.
- **Focus:** a full-strength 2px ring on all marketing pages, light on the teal CTA panel.
- **Motion:** charts draw in once (400 ms) on first view. Money never animates. With `prefers-reduced-motion`, animations drop to 1 ms (verified).
- **Colour:** token classes only, with no raw Tailwind colours.

## Shared changes

None. No files outside `src/app/page.tsx`, `src/app/(marketing)/`, `src/components/marketing/` and this folder were touched. Marketing-only CSS (keyframes and the focus ring) is in `src/components/marketing/marketing.css` and uses existing tokens only.

## Screenshots in this folder

- `home-{375,768,1280}-{light,dark}.jpg`: the full landing page
- `privacy-*` and `how-it-works-*` at 375 and 1280 px, in both themes
- `hero-1280-light.png`, `chart-flow-hover.png`, `chart-flow-highlight-zakat.png`, `chart-breakdown.png`, `chart-donut.png`, `calculator-row-added.png`, `madhab-shafii.png`: interaction states

## Follow-ups worth considering

- Run the madhab "why" lines and the privacy summary past a scholar and a lawyer.
- The header's "See it work" and "Madhabs" links are anchors on `/`. If more marketing pages are added, they could become routes of their own.
