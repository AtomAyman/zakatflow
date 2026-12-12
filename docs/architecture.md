# Architecture

How data moves through Zakatfolio today, and where the seams are for what's planned.

```
                    ┌──────────────────────────────┐
 zakatfolio-backend │ nightly GitHub Action         │  SEC EDGAR, N-PORT, iShares,
 (private)          │ builds dataset + engine.mjs   │◄─ ECB, Bank of Canada, COMEX…
                    └──────────────┬───────────────┘
                                   │ publish (gh-pages)
                                   ▼
 zakatfolio-data (public) ── atomayman.github.io/zakatfolio-data/dataset/
                                   │ manifest.json, stocks-latest.json,
                                   │ history/<A–Z>.json, fx/*, engine.mjs (+SHA-256)
                                   ▼
 ┌──────────────────────── browser (this app) ────────────────────────┐
 │ zakat-data/client.ts downloads the whole dataset (never names a     │
 │ holding), imports engine.mjs after a SHA-256 check, runs the        │
 │ whole-wealth calculation on the device. Falls back to the app's own │
 │ zakat-engine.ts if the engine is missing.                           │
 │ Zustand store holds the user's data in memory only.                 │
 └──────────┬─────────────────────────────────────────────┬───────────┘
            │ /api/storage/* (batched change ops)          │ /api/prices
            ▼                                              ▼
   User's own Google Sheet (drive.file scope)       Metal prices (no fallback)
```

## Storage

- `src/lib/storage/types.ts` defines `UserData` (settings, assets, liabilities, history, donations, donation plans, interest) and `ChangeOp`. Changes are coalesced on the client and sent in batches.
- `storage/google` is the only `StorageProvider`. It formats the sheet, upgrades older sheets on load (new tabs and columns), repairs and backs up. The human-readable **Summary** tab is written by the app.
- Nothing is written to browser storage. Data is loaded once per session.
- **Vault (planned):** a second `StorageProvider` backed by Turso, with data encrypted in the browser (per-person keys, passkey via WebAuthn PRF, recovery key). Users move between Sheets and Vault one way at a time; there's no live sync.

## People and sharing

"Whose Zakat?" switches between your own sheet, people you manage (their data in your sheet) and sheets shared with you (Google Picker, needs the Picker API key). Joint ownership counts only your share by default, with an option to pay a co-owner's Zakat.

## Calculation

1. `resolveRules()` turns settings (madhab, retirement approach and basis, jewellery, debts) plus any preset into concrete rules.
2. `zakat-data/adapter.ts` converts the sheet to the engine's strict input. It never invents a share: pending holdings go without one and come back as needing input.
3. The engine returns `due`, `below_nisab` or `incomplete`, with bounds and per-line working. `useWholeWealth(year)` runs it, debounced.
4. Finalize writes the year to History and the Summary tab, and is blocked while anything is pending, a rate is missing or metal prices haven't loaded.

## Currencies

Each foreign amount is locked to a rate when entered (user's own rate → backend's official published rate → live market rate, labelled). Lock details are stored on the row. `zakat-data/currency.ts` is the one place the app's own engine converts. See [phase2-redesign.md](phase2-redesign.md).

## Prices

`/api/prices` serves gold and silver per gram. If the feed fails, `MetalPricesUnavailableError` propagates and the UI says so. There is no hard-coded fallback.

## Reminders (PR #28/#29, not on `main` yet)

- Opt-in stored in Turso (`users` table that reminders hang off, so it can grow into Vault): email + Hijri date. Opt-outs stored as a hash.
- A daily cron (`vercel.json`, 14:00 UTC) calls a `CRON_SECRET`-protected route; emails at 30 days, 7 days and on the day; never twice; catches up after a missed day.
- Signed one-click unsubscribe (`REMINDERS_SECRET`, falling back to `NEXTAUTH_SECRET`).
- If Turso, Resend or `CRON_SECRET` is missing, reminders report "unavailable".
- On the Cloudflare move, the Vercel cron becomes a Cron Trigger calling the same route.

## Import

`src/lib/import`: CSV/TSV parsing with header detection and number-format handling, type guessing from account names, a review table with duplicate detection, past Zakat years into History. Screenshots are OCR'd in the browser with Tesseract served from `/ocr` (copied from npm by `scripts/copy-ocr-assets.mjs`). Nothing is uploaded.

## Modules

`src/lib/modules`: registry, sidebar and page slots, and the versioned read-only `WealthSnapshot` (v2, joint ownership). Off unless `NEXT_PUBLIC_MODULE_WASIYYAH` is set. See [modules.md](modules.md).

## Marketing, SEO and AI search

`src/lib/seo.ts` (indexing rules, AI crawler list, JSON-LD), `src/lib/llms.ts` (`/llms.txt` facts, including the "not yet available" line), help answer pages under `/help/[article]`, `AskAI.tsx` prefilled-prompt links. Canonical host from `NEXT_PUBLIC_SITE_URL`. Non-production is noindexed via `VERCEL_ENV` (set `APP_ENV`/`SEO_ALLOW_INDEXING` on other hosts).

## Environment variables

See the README table and, once PR #26 lands, `docs/infrastructure.md`.
