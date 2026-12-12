# Zakatfolio (app)

Zakat calculator and tracker. Next.js 16 (App Router), React 19, Tailwind 4, shadcn/ui (Base UI), Zustand, Recharts, NextAuth (Google), Vitest. Users' data lives in **their own Google Sheet**, not in a Zakatfolio database.

This repo is **public**. Don't commit secrets, private strategy notes or anything about users.

Related repos (all `AtomAyman/…`):

| Repo | What it is | Default branch |
|---|---|---|
| `zakatfolio` (this) | The web app and marketing site | `main` |
| `zakatfolio-backend` (private) | Builds the stock/fund/FX dataset and the on-device engine (`engine.mjs`) | `claude/quirky-meitner-v7yuo3` (there is no `main`) |
| `zakatfolio-data` (public) | Where the backend publishes the dataset (GitHub Pages, `gh-pages`) | `gh-pages` |
| `wasiyyah` (private) | Islamic will planner, joins as a V2 module | `claude/import-from-zakatflow` |

Repos were renamed on 12 Dec 2026 (`zakatflow` → `zakatfolio`, `zakatflow-backend` → `zakatfolio-backend`). Old URLs redirect, but use the new names.

## Commands

```bash
npm install      # postinstall copies the OCR engine into public/ocr
npm run dev      # http://localhost:3000
npm run lint
npm test         # vitest run (src/**/*.test.ts)
npx tsc --noEmit # type check
npm run build    # prebuild copies OCR assets again
```

Before saying a change is done: lint, type check and `npm test` pass, and `npm run build` passes for anything touching routes, config, env or imports.

## Layout

- `src/app/(marketing)` public site (landing, help, about, legal, newsroom, security) · `src/app/dashboard` the signed-in app · `src/app/try` no-login calculator · `src/app/api` route handlers (auth, storage, prices, email)
- `src/lib` domain logic with tests beside it (`*.test.ts`):
  - `zakat-engine.ts` the app's own engine (`resolveRules`, `calculateNisab`, `calculateDashboard`), `presets.ts` scholar presets, `onboarding.ts` setup wizard logic, `zakat-year.ts`, `hijri-calendar.ts`
  - `zakat-data/` client for the backend's published dataset and engine (`client.ts`, `adapter.ts`, `currency.ts`, `use-whole-wealth.ts`)
  - `storage/` the `StorageProvider` seam; `storage/google` is the only provider today (Sheets)
  - `import/` CSV and on-device screenshot (Tesseract) import
  - `modules/` companion-module hooks and the `WealthSnapshot` contract for Wasiyyah
  - `plan.ts` free vs Pro feature catalogue · `brand.ts` name and tagline · `seo.ts`, `llms.ts` search and AI-crawler facts · `price-service.ts` metal prices
- `src/components/ui` shadcn primitives · `src/components/flow` step flows · `src/components/marketing` site
- `docs/` see [docs/README.md](docs/README.md) for the full index

## Hard rules

These come from decisions Ayman made. The reasons are in [docs/decisions.md](docs/decisions.md).

1. **Fiqh is never invented.** Rulings, madhab defaults, presets and Zakatable percentages come only from sources Ayman supplies (currently Muftī Mohammed Wahaajuddin's *A Guide to Zakāt*, the PDF in the repo root) plus scholar review. Not from model training data, not from a web search. If a ruling is missing, mark it as an open question for the scholar and stop. See [docs/fiqh-sourcing.md](docs/fiqh-sourcing.md).
2. **Nisab is exactly 87.48 g gold or 612.36 g silver.** Don't round, don't "correct" to 85 g or 595 g.
3. **Never guess silently.** No stale metal price shown as live, no 1:1 rate for a currency with no rate, no hidden 30% for a stock with no figure. Missing data shows as missing, totals say "at least", and Finalize waits. ([lessons-learnt.md](docs/lessons-learnt.md) has the incidents.)
4. **Privacy is the product.** Financial data stays in the user's Sheet (or, later, the end-to-end encrypted Vault). No server-side storage of amounts, no analytics on amounts, no bank linking by default. Screenshots are read on the device and never uploaded. The only server-side user data allowed today is the reminder opt-in (email + Hijri date) in Turso.
5. **Calculation changes need tests** showing before/after numbers. Any change to Zakat, nisab, hawl, currency or madhab logic.
6. **Claims must match what ships.** Marketing copy, help articles, `llms.ts` ("not yet available" line) and the About page say only what works on `main` today. Update them in the same PR that ships or removes a feature.
7. **Everything that changes the Zakat number is free.** Pro may only sell convenience (`plan.ts` throws at load if a core feature is set to Pro). Right now the whole product is free.
8. **Name:** "Zakatfolio", one word, capital Z only. Never use the old working names (ZakatFlow, NisabFlow) anywhere public: ZakatFlow is a live competitor's name.
9. **Brand tokens only.** No hex codes or raw Tailwind colours in components (see `docs/brand/` and the `zakatfolio-design-tokens` skill if present).
10. **No fake content:** no made-up testimonials, user counts, logos or scholar endorsements.
11. **Stay portable.** Hosting is Vercel Hobby until users grow or Pro launches, then Cloudflare Workers (OpenNext). Don't use Vercel-only features (KV, Blob, Edge Config, BotID). Turso + Resend are the chosen vendors.
12. **AGPL projects are for ideas only** (naheed/zakah a.k.a. zakatflow.org, we-promise/sure). Never copy their code.
13. **Secrets** live in env vars (README table), never in code. Each environment gets its own `NEXTAUTH_SECRET` (32+ chars) and OAuth client.

## How to work in this repo

- **PRs:** Ayman's standing rule is no PR unless he asks for one. Push to a branch and tell him. When he does ask, one PR per piece of work into `main`; avoid long stacks of PRs on top of each other (see lessons).
- **Cross-repo changes:** the dataset/engine contract (`zakat-data/types.ts`, `whole-wealth-types.ts`) mirrors the backend. A shape change touches both repos; bump versions and keep the app's fallback working until the backend publishes.
- **Wasiyyah stays out of V1.** Only the hooks in `docs/modules.md` live here, off by default.
- **Can't reach a site from the cloud sandbox?** (USPTO, CIPO, state tax sites, some competitor sites are blocked.) Say so and ask to use Ayman's desktop browser rather than guessing.
- **Open decisions** waiting on Ayman or the scholar are in [docs/open-decisions.md](docs/open-decisions.md). Don't decide them in code.
