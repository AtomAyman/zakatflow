# Zakatfolio brand guide

**Version 1.0 · December 2026.** This folder is the source of truth for the front-end redesign. The visual version of this guide is in [`brand-guide.html`](./brand-guide.html); open it in a browser. Colour and type tokens are in [`tokens.css`](./tokens.css). Logo files are in [`logo/`](./logo).

> Scope: this folder defines the brand only. It doesn't change any app page or component. The redesign session reads these files and applies them.

---

## 1. Name and idea

| | |
|---|---|
| **Name** | **Zakatfolio**, one word, capital Z only. Never "ZakatFolio", "Zakat Folio" or "ZAKATFOLIO". |
| **Say it** | zuh-KAAT-foh-lee-oh |
| **Tagline** | **Zakat, made clear.** |
| **Positioning line** | Calculate, track and pay your Zakat with confidence. Your numbers stay in your own spreadsheet. |
| **App Store title** | Zakatfolio: Zakat Calculator (subtitle: Track, pay and remember Zakat) |

A *folio* is a page of a ledger, where an honest account is written down. Zakatfolio is that page for your Zakat. It weighs your wealth carefully, shows the working for your madhab, and keeps every year's record in a spreadsheet the user owns.

Three pillars:

- **Clarity:** plain-language answers to "does this count, and why?" for each line, across the four Sunni madhabs.
- **Custody:** the user's data lives in their own Google Sheet (Excel next). We don't store their finances, and we don't link to banks.
- **Continuity:** the Hawl date on the Hijri calendar, a reminder before it arrives, and a folio for every year.

Earlier working names are retired. Use Zakatfolio everywhere; never mention the old names in public copy (another Zakat calculator uses one of them).

### Messaging

The tagline is always paired with the promise line, because the tagline names the benefit and the promise carries our real difference (privacy).

> **Zakat, made clear.**
> Your numbers stay in your own spreadsheet.

| Level | Line | Where it's used |
|---|---|---|
| **Tagline** | Zakat, made clear. | Logo lockups, landing hero, social image, email footer |
| **Promise** | Your numbers stay in your own spreadsheet. | Directly under the tagline, wherever there's room |
| **Positioning** | Calculate, track and pay your Zakat with confidence. Your numbers stay in your own spreadsheet. | Hero subheading, store descriptions, press |
| **Descriptor** | Zakat calculator and tracker | Page titles, search snippets, "what is it" contexts |
| **App Store** | Title: *Zakatfolio: Zakat Calculator* (28 chars) · Subtitle: *Track, pay and remember Zakat* (29) | Apple App Store, Google Play |
| **Proof points** | All four madhabs · Hijri Zakat date · No bank linking | Trust row under the hero CTA, store screenshots |
| **Seasonal lines** | Ready before Ramadan. · Never miss your Zakat date. · Last year's folio, ready to update. | Ramadan campaigns, reminder emails, notifications |

**Rules**

- Lead with the tagline; never stack more than two lines of slogan.
- Write "Zakat, made clear." with the comma and the full stop. Only *clear* may be set in the serif italic in `--primary`.
- Every privacy claim must be literally true. If the storage model changes (for example Excel on OneDrive), update the promise line everywhere at once.
- **Alternatives to A/B test on the landing page later:** "Know what you owe, and why." (most concrete) and "Every year, accounted for." (ties to the folio and the yearly cycle). Keep the promise line underneath either way.


---

## 2. Voice and tone

Calm, exact and warm: a knowledgeable friend who shows the working. We explain once, clearly, and never rush or pressure. With religious matters we cite sources, say where scholars differ, and never overclaim.

| Principle | Do | Don't |
|---|---|---|
| Explain the why | "Your gold is above nisab, so it counts this year. Here's how we got there." | "Unlock your Zakat potential!" |
| Be honest about privacy | "We write to your Google Sheet. We never see your balances." | "Bank-grade military encryption keeps you 100% safe." |
| Name differences of opinion | "Hanafi scholars include this; the other three schools don't. We've used your choice: Hanafi." | "This is obligatory for everyone." |
| Remind, don't nag | "Your Zakat date is in 14 days. Your numbers are ready to review." | "Don't miss your deadline! Act now!" |
| Gloss terms once | "Nisab (the minimum wealth before Zakat is due) is $10,880 today." | "Your NW exceeds the nisab threshold per the hawl." |
| Plain, short controls | "Save to my sheet", "Mark as paid" | "Submit", "Proceed", "Sync data payload" |

**Words we use:** Zakat (not Zakah or Zakaat in UI copy) · nisab · Hawl / "your Zakat date" · madhab · "your sheet" · "mark as paid" · "this year's folio". Write Arabic terms in plain Latin letters in the UI. Use Arabic script (زكاة) only as a marketing accent. Never use Quranic verses as decoration; when we cite one, cite it in full with its reference. No crescents, mosque silhouettes or Allah's name in brand graphics.

---

## 3. Logo: the Z tile

The mark is a square tile of lagoon teal, cut into pieces by fine dark grout like a panel of zellige.

1. **The tile:** eight grout lines radiate from the letter to every corner and to the middle of each edge, the way they radiate from the star in a traditional tile. Alternate ground pieces are glazed a deeper teal.
2. **The Z:** inlaid in brass at the centre. It's a geometric, point-symmetric Z drawn on the same 45° lines as the pattern around it.
3. **The portion:** the first piece of the Z is a separate, brighter gold inlay. It's the share of wealth set aside first, as Zakat. At a glance it reads as a whole Z; the meaning shows on a second look.

**Mark colours are fixed and never follow the theme:**

| Part | Colour |
|---|---|
| Tile (lagoon) | `#0E6A66` |
| Alternate ground pieces (deep lagoon) | `#0A5652` |
| Z (brass) | `#D8B166` |
| Portion (gold) | `#F0D594` |
| Grout | `#052826` |

The grout is solid, not transparent, so the full-colour mark looks identical on light, dark and photographic backgrounds.

### Files (`logo/`)

| File | Use |
|---|---|
| `zakatfolio-mark.svg` | The full-colour mark. Use it on any background. |
| `zakatfolio-mark-mono.svg` / `-white.svg` | One-colour versions (ink or white tile with the Z and lines cut out), for embossing, stamps and single-colour print, and for the white-on-teal marketing use. |
| `zakatfolio-lockup.svg` | Mark + wordmark, ink text, for light backgrounds. |
| `zakatfolio-lockup-reverse.svg` | Mark + wordmark, light text, for dark backgrounds. |
| `zakatfolio-lockup-mono.svg` / `-white.svg` | One-colour lockups. |
| `zakatfolio-wordmark.svg` (+ `-reverse`, `-white`) | The wordmark alone, set in Instrument Serif at −0.5% tracking and converted to outlines. |
| `zakatfolio-app-icon.svg` | App-store icon, full square (the stores round the corners themselves). |
| `zakatfolio-app-icon-rounded.svg` | Web/PWA icon, corners pre-rounded. |
| `favicon.svg` | Favicon: the same tile with slightly heavier grout. |

Ready-made PNGs are in `png/`:

| File | Use |
|---|---|
| `zakatfolio-app-icon-1024.png` | App Store / Play Store listing |
| `zakatfolio-app-icon-512.png`, `-192.png` | PWA manifest icons (`purpose: "any maskable"`) |
| `zakatfolio-app-icon-rounded-512.png` | Places that show the icon as-is (docs, press kit) |
| `apple-touch-icon-180.png` | `src/app/apple-icon.png` |
| `favicon.ico` (16/32/48), `favicon-16…256.png` | `src/app/favicon.ico`; `favicon.svg` goes to `src/app/icon.svg` |
| `zakatfolio-og-1200x630.png` | Social/link preview: `src/app/opengraph-image.png` and `twitter-image.png` |
| `zakatfolio-lockup.png`, `-reverse`, `-white`, `-mono` | Logo PNGs, 2400 px wide, transparent background (press kit, documents) |
| `zakatfolio-mark.png`, `-white` | The Z tile as PNG, 1024 px, transparent background |

The newsroom page (`/newsroom`) offers every logo as both SVG and PNG; the files it links to live in `public/brand/`.

Use only the Zakatfolio logos in `public/` and `src/app/icon.png`.

### Rules

- **Clear space:** a quarter of the mark's height on every side.
- **Minimum sizes:** lockup 96px wide; mark 16px. Below 24px the grout fades and the mark reads as a gold Z on teal, which is intended.
- **Lockup:** the wordmark's cap height is about 74% of the mark's height, with a gap of 24% of the mark height.
- **Don't** recolour the mark, stretch or squash it, rotate it, or add shadows, glows or bevels. Don't redraw the Z, move the portion piece or remove the grout lines.

Alternatives considered and rejected: the star tile, the folio seal (v1), the khatam rosette, and the mosaic and star-and-cross Z concepts.

---

## 4. Colour

One calm primary (lagoon teal), soft cool neutrals, and brass used sparingly for the moments that matter: the Z, a highlight, a "paid" state. Green-and-gold is the category cliché; teal with brass is our quieter version of it.

| Token | Light | Dark | Use | Contrast L / D |
|---|---|---|---|---|
| `--background` | `#F4F7F7` | `#0B1718` | Page (mist) | surface |
| `--card` | `#FFFFFF` | `#122224` | Cards, popovers, inputs | surface |
| `--foreground` | `#10292B` | `#E4EFEE` | Main text (ink) | 14.2 / 15.6 |
| `--muted` / `--secondary` | `#E6EFEE` | `#1A2F31` | Quiet surfaces, tracks | surface |
| `--muted-foreground` | `#4A6466` | `#93ACAC` | Secondary text | 5.9 / 6.8 |
| `--primary` | `#0E6A66` | `#4CC0B4` | Buttons, links, active (lagoon) | 6.4 / 7.4 |
| `--primary-foreground` | `#FFFFFF` | `#062221` | Text on primary | 6.4 / 7.6 |
| `--primary-hover` | `#0B5753` | `#6FD3C8` | Hover/pressed | 8.4 / 9.4 |
| `--primary-soft` / `--accent` | `#E3EFEE` | `#183133` | Selected backgrounds, pills | 5.5 / 6.2 |
| `--brass` | `#A87B2F` | `#D8B166` | Highlights, marks (non-text) | 3.8 / — |
| `--brass-ink` | `#7D5A1E` | `#D8B166` | Brass text | 6.3 / 8.1 |
| `--brass-soft` | `#F5EDDD` | `#2A2618` | Brass pill background | 5.4 / 7.5 |
| `--border` | `#D5E1E1` | `#24393B` | Hairlines | surface |
| `--input` | `#738C8D` | `#577173` | Form field borders | 3.6 / 3.1 |
| `--ring` | `#0E6A66` | `#4CC0B4` | Focus ring | 6.4 / 7.4 |
| `--success` | `#1F7A4D` | `#6FD19A` | Paid, saved | 5.3 / 8.8 |
| `--warning` | `#8A5A00` | `#E8B65A` | Due soon | 5.9 / 8.8 |
| `--destructive` | `#B42318` | `#F08A7C` | Errors, delete | 6.6 / 6.7 |

All text pairs meet WCAG AA (4.5:1). Input borders and brass meet 3:1 for non-text UI. Ratios are measured against the surface each token sits on (card or background).

---

## 5. Typography

| Role | Family | Weights | Use |
|---|---|---|---|
| Display | **Instrument Serif** (Google Fonts) | 400, italic | Headlines, section titles, the big Zakat figure. Never below 24px; never for paragraphs, buttons or labels. |
| Interface & text | **Hanken Grotesk** (Google Fonts) | 400, 500, 600, 700 | Everything else, including numbers in tables. |
| Arabic accent | Noto Naskh Arabic | 500 | Occasional Arabic terms in marketing only. |

| Style | Size / line height | Family |
|---|---|---|
| Display | 64 / 64, −1% | serif |
| H1 | 44 / 48 | serif |
| H2 | 32 / 38 | serif |
| H3 | 20 / 28 | sans 600 |
| Body | 16 / 26 | sans 400 |
| Small | 14 / 22 | sans 400 |
| Label | 12 / 16, uppercase, +8% | sans 600 |
| Figure | 48 | serif, tabular |

Numbers that line up in columns always use `font-variant-numeric: tabular-nums`. Emphasis in headlines uses the serif italic in `--primary`, e.g. "Zakat, made *clear.*"

---

## 6. Icons

Use **Lucide** (already installed as `lucide-react`) with a stroke width of **1.75**, round caps and joins, at 16, 20 or 24px. Draw icons in the text colour; use `--primary` only for active or selected states. No filled, duotone or emoji icons. Never use the logo tile as a UI icon.

---

## 7. Data visualisation

- **Categorical (fixed order, never cycled):** `--chart-1` … `--chart-5`. These are lagoon, brass, slate blue, leaf and plum, in that order. Light: `#00897D #C08A1E #2F78C4 #4E9A3E #A957A6`. Dark: `#1FA89C #BE9038 #5590D8 #62A855 #BC70BA`. Both sets pass the colour-blind separation, lightness, chroma and contrast checks against card surfaces. On the mist background, light-mode brass is 2.8:1, so always place charts on cards.
- **Sequential (one hue):** `--seq-1` … `--seq-6`, light to dark in light mode and dark to light in dark mode.
- **Status:** success, warning and destructive are reserved for state, always paired with an icon and a label, and never used as series colours.
- **Flow (Sankey), breakdown bar and donut:** the three dashboard views share one asset-to-colour mapping; see the dashboard chart card in section 9.
- **Marks:** thin bars with 4px rounded ends, 2px gaps between stacked segments, light gridlines, a legend for two or more series, direct labels only where they help, and a hover tooltip on every chart. Text uses text tokens, never the series colour. One axis per chart.

---

## 8. Email

The email header is the lockup at 24px high on white, left-aligned, with a hairline below. Emails stay light even in dark-mode mail apps. Use one button in lagoon teal. Never put financial figures in an email; the footer says so ("Your financial details stay in your Google Sheet; this email contains none of them").

---

## 9. Product patterns (from the mockups)

- **Landing hero:** a serif headline ("Zakat, made *clear.*"), the positioning line, a primary CTA "Calculate my Zakat" and a secondary "Try it without signing up". Add a trust row (Your sheet, your data · No bank linking · the four madhabs) and a sample Zakat summary card marked "Sample figures".
- **Dashboard:** "This year's folio" headed by the Hijri year and madhab. Top row: the Zakat due figure in serif with a paid/remaining meter and the zakatable total; the Hawl date ring with a countdown; nisab, debts deducted and last year. Below, full width: the **"Where your wealth goes" chart card** with three views (spec below). The sidebar shows a "Saved to your Google Drive" status.

### Dashboard chart card ("Where your wealth goes")

One card with a segmented control (**Flow · Breakdown · Donut**). Remember the user's last choice per device. Show only asset types the app supports: **cash, gold & silver, stocks & funds, retirement, crypto**. Business Zakat isn't supported, so there is no business category.

Shared colour rule: each asset keeps its categorical token in every view (`--chart-1` cash, `--chart-2` gold & silver, `--chart-3` stocks & funds, `--chart-4` retirement, `--chart-5` crypto). Labels and values use text tokens, never the series colour.

**1. Flow (Sankey):** how every asset splits into what the user keeps, what is exempt, and the Zakat.
- **Left nodes:** one per asset, labelled with name and value.
- **Right nodes:** **Retained** (`--muted-foreground`), **Zakat due** (`--primary`, bold label with "2.5% of [zakatable]") and **Exempt** (`--input`), stacked in that order to minimise crossings.
- **Flows:** coloured by source at 30% opacity and drawn to scale. Zakat flows (2.5%) use 85% opacity; any flow under about 1px is drawn as a 1.6px line.
- **Interaction:** hovering a flow dims the rest and shows a tooltip ("Retirement → Exempt · $50,000 · Estimated tax and early-withdrawal penalty"; Zakat flows show "2.5% of $X"). A **Highlight Zakat** toggle, shown only in this view, isolates the Zakat flows.
- On narrow screens the chart scrolls horizontally inside the card (minimum 560px).

**2. Breakdown:** a single stacked bar of zakatable wealth by asset (2px gaps, 4px rounded ends, hover tooltip with value, share and Zakat), a legend with amounts, and a table: Asset · Value · Exempt · Zakatable · Zakat, with a total row. The table doubles as the accessible text alternative for all three views.

**3. Donut:** zakatable wealth by asset as a ring (2px surface gaps between segments, hover tooltip), with **Zakat due** in the centre (serif, `--primary`) and "2.5% of [zakatable]" below it. Put a legend beside it with amount and percentage per asset, and note that retirement is shown after tax and penalty.

**Below every view:** a summary row: Total assets · Exempt (shown as −) · Zakatable · Zakat due (serif, `--primary`). Use the word **Exempt**, not "Deductions". Exempt means not zakatable (today: the estimated tax and early-withdrawal penalty on retirement funds, plus madhab-specific exemptions such as worn jewellery outside the Hanafi school). Debts are deducted separately and shown in the top row.
- **Onboarding:** one decision per screen with a step bar. Choice cards show a one-line consequence ("Includes gold and silver you wear"), an "I'll decide later" option, and a note that answers are saved to the user's own sheet.
- **Shape:** `--radius` is 12px, and cards get 16px. Use borders rather than shadows; reserve shadows for overlays.

---


## 10. Components and states

Use the app's shadcn/ui components, restyled with the tokens.

- **Fields:** visible label (14px, 600), 40px tall, radius 10px, `--input` border, `--card` background. Helper text is 12.5px `--muted-foreground`. Money fields show the currency prefix and use tabular figures.
  - **Focus:** `--primary` border plus a 3px ring of `--primary` at 22%.
  - **Error:** `--destructive` border and one message that says how to fix it ("Enter a number, like 12,500.00"), with an info icon. Set `aria-invalid` and link the message with `aria-describedby`.
  - **Disabled / calculated:** `--muted` background and muted text, with helper text that explains where the value comes from.
- **Choices:** a segmented control for 2–4 options (Hijri/Gregorian, chart views), a select for long lists, and a switch for on/off settings (reminders). Gold uses weight + unit + karat.
- **Buttons:** Primary (one per view) · Secondary (outline) · Ghost · Destructive (outline in `--destructive`; always confirmed in the page, never with a browser dialog) · Loading (keeps its width; label says what's happening, e.g. "Saving…") · Disabled (45% opacity). 40px default and 32px small, radius 10px.
- **Status badges:** outline pill in the status colour with an icon and a label: Paid · Due in 14 days · Below nisab.
- **Toasts:** bottom-right on desktop, top on mobile, with an icon, a title and one line. Success toasts disappear after 4 seconds; errors stay until resolved and offer a fix ("Couldn't reach Google Sheets. Your changes are safe on this device. We'll try again in 30 seconds." [Retry]). Never use a toast for the only copy of important information.
- **Empty states:** a dashed border, an icon, what will appear here, and the first action ("No assets yet · Add what you own and we'll work out which parts are zakatable." [Add an asset] [Copy from last year]).
- **Loading:** skeletons shaped like the content (shimmer off with reduced motion); never a full-page spinner.

## 11. Layout, spacing and motion

- **Spacing:** Tailwind's 4px steps only: 1 (4px) icon-to-label · 2 (8px) inside controls · 3 (12px) label-to-field · 4 (16px) between cards · 6 (24px) card padding on desktop (16px on mobile) · 8 (32px) between app sections · 12 (48px) page top · 24 (96px) between marketing sections.
- **Layout:** app sidebar 240px; app content max 1080px with 24px gutters (16px on mobile); marketing max 1200px with text at about 65ch. Breakpoints are Tailwind's 640 / 768 / 1024 / 1280.
- **Shape and depth:** 10px controls, 12px base radius, 16px cards. Use borders for cards; shadow only on overlays (`0 8px 24px rgb(16 41 43 / .12)`).
- **Motion:** 120ms ease-out for hover, press and focus; 200ms ease-out for toggles, tabs, view switches and tooltips; 320ms ease-in-out for drawers, dialogs and page transitions. Easing is `cubic-bezier(.2,.8,.2,1)` out (`ease-soft`) and `cubic-bezier(.65,0,.35,1)` in-out (`ease-soft-in-out`); durations are `--duration-fast|base|slow`. Charts draw in once (400ms) on first view. **Money never animates** (no count-ups), so figures are readable instantly. With `prefers-reduced-motion`, transitions become instant and shimmer stops.

## 12. Mobile

Below 768px:

- The sidebar becomes a **bottom tab bar**: Overview · Assets · Payments · History · More.
- Cards stack in one column, with 16px padding.
- The dashboard chart card opens on the **Donut** view; Flow scrolls sideways inside its card.
- Primary actions sit at the bottom of the screen in onboarding (Back + Continue, Continue wider).
- Touch targets are at least 44px.
- Toasts appear at the top.

## 13. Onboarding flow

One decision per screen, a five-part step bar, Back and Continue on every step, and "Save and finish later" in the corner. Every answer can be changed later in Settings.

1. **Where should we keep your numbers?** Connect Google Sheets (Excel on OneDrive coming soon) or "Try it without signing up". Copy: "Zakatfolio creates one spreadsheet in your Drive and only works with that file. We never see your bank accounts." *Confirm this wording matches the OAuth scope before launch.* Guests skip this step; their numbers stay in the browser until they connect a sheet.
2. **Which madhab do you follow?** Hanafi · Shafi'i · Maliki · Hanbali, each with its one-line consequence, plus "I'll decide later".
3. **When is your Zakat date?** "I know my date" (Hijri picker with the Gregorian date beside it) · "Use 1 Ramadan each year" · "I'm not sure" (a short guide: the date your wealth first reached nisab).
4. **Which nisab should we use?** Gold (87.48 g) or silver (612.36 g), each with today's value. Show the madhab's usual view first and explain plainly.
5. **What do you own?** Tick the types: Cash · Gold & silver · Stocks & funds · Retirement · Crypto · Money owed to you, and answer "Do you have debts due this year?". Amounts are entered on the dashboard.

**Finish:** land on the dashboard with an empty state for each chosen type, plus a card offering reminders ("Email me 14 days before my Zakat date" · "Add it to my calendar").

## 14. Files in this folder

```
docs/brand/
├── README.md          this guide
├── brand-guide.html   visual guide with specimens and mockups (open in a browser)
├── tokens.css         CSS variables (:root / .dark) + Tailwind v4 @theme for globals.css
├── name-clearance.md  domain and trademark findings for "Zakatfolio"
├── logo/              SVG mark, lockups, wordmark, app icons, favicon
└── png/               PNG app icons, favicon.ico and the social (Open Graph) image
```
