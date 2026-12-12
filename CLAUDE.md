# Zakatfolio

Zakat calculator and tracker. Next.js 16 (App Router), React 19, Tailwind 4, shadcn/ui, Zustand, Recharts, Vitest. Backend API lives in a separate repo, `AtomAyman/zakatfolio-backend`.

## Commands

```bash
npm run dev      # local dev server
npm run lint
npm test         # vitest run
npm run build    # also copies OCR assets (prebuild)
```

Before saying a change is done: `npm run lint` and `npm test` pass, and `npm run build` passes for anything touching routes, config or imports.

## Layout

- `src/app/(marketing)` public site · `src/app/dashboard` the app · `src/app/try` no-login calculator · `src/app/api` route handlers
- `src/lib` calculation and domain logic, with tests next to the code (`*.test.ts`)
- `src/lib/storage` user data in the user's own Google Sheet · `src/lib/import` statement import (CSV, OCR)
- `src/components/ui` shadcn primitives · `src/components/flow` step-by-step flows
- `docs/brand/` brand guide and tokens · `docs/modules.md` companion-module hooks (Wasiyyah is V2, off by default)

## Hard rules

- **Privacy is the product.** Users' finances live in their own spreadsheet. Don't add server-side storage of financial data, analytics on amounts, or bank linking.
- **Calculation changes need tests.** Any change to Zakat, nisab, hawl or madhab logic in `src/lib` comes with a test showing the before/after numbers. Don't change a religious ruling or madhab default without the user confirming the source.
- **Brand tokens only.** No hex codes or raw Tailwind colours in components; see the `zakatfolio-design-tokens` skill.
- **Name:** "Zakatfolio", one word, capital Z only. Never use the old working names in public copy.
- **No fake content:** no made-up testimonials, user counts, logos or scholar endorsements.
- **Secrets** stay in env vars (see README); never in code.

## Working across repos

API contract changes touch both this repo and `zakatfolio-backend`. Graphify has both indexed: check callers and impact on both sides before changing a request or response shape.
