# Phase 2: redesign, onboarding and the backend hookup

This branch rebuilds how the app is organised around the job people come to
do (work out this year's Zakat and pay it) and connects the app to the
published backend: the stock dataset and the whole-wealth engine with
multi-currency.

## Navigation

Task-based instead of page-per-table:

- **Overview** (`/dashboard`): where this year stands, with the next step.
- **This Year's Zakat** (`/dashboard/zakat`): five steps, What I own, What I
  owe, Review, Pay, Finalize. The old Assets and Liabilities pages are the
  first two steps and highlight this item.
- **Payments** (`/dashboard/donations`) and **History**.
- Tools: Interest, Import. Then Settings, with companion modules above it.

On phones the four main places are a bottom tab bar, and More opens the full
menu as a sheet.

## Setup wizard

New users with no data go to `/dashboard/setup` first: where you live and
your base currency, madhab, Nisab, your Zakat date (Hijri or Gregorian, with
"Not sure? Use 1 Ramadan"), reminders and a checklist of what you own. People
who already have data are never forced through it; they get a "finish setup"
prompt instead. The logic is in `src/lib/onboarding.ts` (tested); every answer
can be changed later in Settings.

Reminders are not built yet, so the wizard says they're on the way and only
stores the opt-in.

## Try it without signing in

`/try` is a public calculator. It is exact for cash, gold and silver,
short-term investments, business stock and money owed, and shows long-term
investments as "plus up to…" because their share depends on each company's
balance sheet. Nothing is stored.

## No silent 30% guess

A long-term holding with no figure is **pending**: it counts as 0, the totals
say "at least", and Finalize stays blocked until it has a figure. The holding
lookup (`HoldingLookup`) offers, in order:

1. **From filings**: the dataset's balance-sheet figure, saved with its
   period end and accession number.
2. **Your own figure** (Manual).
3. The 30% estimate, only as an explicit "less precise" choice.

## Backend hookup

The backend repo is private, so the app loads the engine at run time from the
public dataset site, like the stock lookup. Contract for `engine.mjs` (browser
ESM, zod bundled):

- `DATASET_VERSION`, `getProfileFromDataset`, and optionally `mergeHistory`,
  `shardFor`, `normalizeTicker`
- optional `calculateZakat(input, fx)` and `snapshotFor(history, date)`

The manifest lists `files.engine` and `files.fxHistory`
(default `fx/history.json`).

`client.calculate(input)` returns `{ ok: true, result, fxDate }` or
`{ ok: false, code }` with `engine_missing`, `unavailable` or `invalid`. On
anything but `ok` the app falls back to its own engine, so it keeps working
until the engine is published.

`src/lib/zakat-data/adapter.ts` turns the user's sheet into the engine's
strict input. It sends only the allowed fields and never invents a share: a
pending holding, or Manual with no percent, is sent without one and comes
back as needing input.

`useWholeWealth(year)` runs it on the device (debounced). When it has a
result, that result decides the amount due, what still needs input, and what
is saved to History on Finalize.

## Multi-currency

- The base currency is chosen in setup.
- Rates come from the dataset's fx history, dated to the Zakat date.
- Where a currency has no published rate, the Review step asks for one
  ("1 PKR = [ ] USD"). It's saved in Settings as **My Exchange Rates**
  (`fxRates`, e.g. `PKR=0.0049; EGP=0.028`) and sent as `userRates`.
- `src/lib/zakat-data/currency.ts` stays the one place the app's own engine
  converts amounts. A currency with no rate is never treated as 1:1: it
  counts as 0, the Review step asks for a rate, and Finalize waits. The
  user's own rates count there too.

### Locked rates

An amount in another currency converts to the home currency **once, when it's
entered**, and keeps that rate. Opening the app later doesn't change its value.

- The lock is saved on the item (Assets and Liabilities sheet columns
  **Locked Rate**, **Locked Into**, **Rate Date**, **Rate Source**,
  **Official Rate**, **Rate Note**) and sent to
  the backend engine as `Money.locked`. `currencyValuation` isn't sent, so the
  engine uses its default, `locked`.
- It's set by the store on add, and on edit only when the amount or currency
  changed (`withRateLock`). Order: the user's own rate; then the backend's
  published rate via the engine's `lockRate` (Bank of Canada, ECB, central-bank
  pegs: official, with its source in **Rate Note**); then the app's live market
  feed, marked unofficial. No rate means no lock: the item asks for a rate,
  never 1:1.
- Re-locked automatically only when the home currency changes (at that day's
  rate) or the user changes their own rate for that currency. Items saved
  before locking existed are locked once, after the first load with live rates.
- Live rates that fail to load stay missing. The old hard-coded fallback rates
  (and their 1:1 default) are gone, because a lock would have kept the guess.
- Open question: whether the yearly Zakat calculation should revalue
  at the Zakat date instead. The backend supports it (`currencyValuation:
  'zakat_date'`); the app doesn't offer it yet.

## Brand-neutral

The name isn't picked yet, so the name and tagline live in `src/lib/brand.ts`
and colours are theme tokens in `globals.css`. Swapping the brand is one file
plus the token values.

## Wasiyyah

Off by default. See [modules.md](modules.md) for the flag and the page slots.
