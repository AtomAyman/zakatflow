# Decision log

Decisions Ayman made (or approved) that shape the code. Newest first within each area. Each entry says what was decided, when, and why, so nobody reopens it by accident. If you think one should change, ask Ayman; don't change it in code.

Status: **Decided** (Ayman said so), **Recommended** (proposed, not contradicted, being followed), **Open** (see [open-decisions.md](open-decisions.md)).

## Religious rulings

| Decision | When | Status | Why |
|---|---|---|---|
| Fiqh comes only from sources Ayman supplies, plus scholar review. Never from model training or web search. | Nov 2026 | Decided | The first will planner's rulings turned out to come from training data, with no book or scholar behind them. See [fiqh-sourcing.md](fiqh-sourcing.md). |
| Source of truth for Zakat: Muftī Mohammed Wahaajuddin, *A Guide to Zakāt* (2021). | Nov 2026 | Decided | The Guide Ayman supplied; the backend methodology cites it section by section. |
| Nisab is exactly 87.48 g of gold or 612.36 g of silver. | Nov–Dec 2026 | Decided | Ayman's figures. The brand doc was corrected to match on 8 Dec. |
| Zakat rate: 2.5% on a Hijri year, 2.577% on a Gregorian year. | Nov 2026 | Decided | From the methodology. |
| No fiqh choice behind a paywall; every rule setting is free. | Nov 2026 | Decided | Gating a fiqh choice behind payment is wrong ([pro-plan.md](pro-plan.md)). |
| Rules are independent settings, with presets (AMJA, Sh. Joe Bradford) that fill them and show "Changed from [preset]". No combination is blocked; the app explains, the user decides. | 8 Dec 2026 | Decided | People often follow a scholar on one issue. AMJA and Bradford presets cover retirement accounts only, and the copy says so. |
| Interest not yet given away is deducted before the nisab test. | 21 Nov 2026 | Built, ruling open | That's how the Interest tracker works today, but it still needs the Muftī's confirmation. |

## Product

| Decision | When | Status | Why |
|---|---|---|---|
| Everything is free for now. Pro, if it comes, sells time saved, never accuracy. | Nov–Dec 2026 | Decided | "Everything needed to calculate Zakat correctly is free, forever." |
| Reminders stay free even though `plan.ts` lists them as Pro. | 9 Dec 2026 | Recommended | Product is free; Ayman hasn't asked to gate them. |
| V1 ships the Zakat app only. Wasiyyah joins as a V2 module, off by default, linked rather than merged. | 18 Nov 2026 | Decided | A family of tools that connect, not one app that does everything. Will rules need scholar review first. |
| Account linking (Plaid/SnapTrade): not yet. CSV import first; SnapTrade first if it ever comes. | 12 Nov 2026 | Recommended | Zakat needs one snapshot a year; every brokerage exports CSV; aggregators break "we never see your data" and cost money per user. |
| Screenshots are read on the device only. No AI reader, ours or the user's key. | 15 Nov 2026 | Decided | "I wanna be privacy first." |
| No silent 30% estimate for long-term holdings. Order: from filings, your own figure, then 30% only as an explicit "less precise" choice. | 2 Dec 2026 | Decided | A guess shown as a result is wrong Zakat. |
| Multi-currency: each foreign amount locks its rate when entered. No rate means ask, never 1:1. | 3 Dec 2026 | Decided | Values shouldn't drift each time the app opens; a guessed rate would be locked in. |
| Metal prices: no hard-coded fallback. If prices fail, say so and block Finalize. | 9 Dec 2026 | Decided | The fallback ($88/g gold, $1.05/g silver) made nisab ~27% too low with a fresh timestamp. |
| Setup wizard keeps five steps; "Do you follow a scholar?" sits inside the Madhab step. | 8 Dec 2026 | Recommended | Brand guide has five steps. Ayman may still prefer a sixth step. |
| Mobile tabs: Overview · Assets · Payments · History · More. | 8 Dec 2026 | Decided | |
| Claims on the site match what ships; "being added" / "on the way" for anything not live. | 9 Dec 2026 | Decided | Competitor review found claims ahead of the product. |
| AI Zakat guide: deferred to late phase 1 or phase 2. When built: general questions only, never reads account data, answers only from a vetted corpus, no fatwas. | 9 Dec 2026 | Decided | Not needed for launch. Scoped at about $1/month per 1k questions on Haiku. |
| Dividend purification: proposed (manual entry on the Interest page first, fund factors next, per-stock after scholar sign-off). | 9 Dec 2026 | Open | Manzil has it as a simple fixed-percentage calculator. |

## Data and storage

| Decision | When | Status | Why |
|---|---|---|---|
| Google Sheets is the default store. The user owns the sheet; the app holds data only in memory. | Before Nov 2026 | Decided | Privacy is the product. |
| An own database ("Vault") as a **second** option: Turso, encrypted in the browser so we can never read it (Option B), passkey unlock plus a printable recovery key, one-way Move to Vault / Move to Sheets, no live two-way sync. Vault is free. | 9–10 Dec 2026 | Decided (design), not built | Ayman: "Option B has to be the way." Encrypted blobs are cheap: $0 up to ~50k Vault users. |
| Every person gets their own encryption key from day one. Family: managed under one login (phase 1), hand-over invite (phase 1 if cheap), cross-account sharing later. | 9 Dec 2026 | Decided | Avoids a redesign when sharing comes. |
| Borrow from zakatflow.org (naheed/zakah): privacy blur, full account deletion, share links, PDF report. Ideas only (AGPL). | 9 Dec 2026 | Decided | |
| Reminders store only an email and a Hijri date, in Turso. Opt-outs are stored as a hash. Turning reminders off deletes the row. | 9 Dec 2026 | Decided | Upstash was built first; Ayman asked for Turso so reminders and Vault share one vendor. Upstash's free tier is also one database per account. |
| Stock dataset is static and public, downloaded whole, so the request never names a holding. | 9 Nov 2026 | Decided | The server never learns what anyone holds. |
| The backend engine (`engine.mjs`) runs in the browser, loaded from the dataset and checked against the manifest SHA-256. The app falls back to its own engine when the engine is missing. | 2–3 Dec 2026 | Decided | Backend repo is private; the app keeps working before a publish. |

## Sign-in

| Decision | When | Status | Why |
|---|---|---|---|
| Launch with Google, Apple and email sign-in. Only people who choose Sheets are asked for Drive access. | 9 Dec 2026 | Decided | Needed for app stores. Apple needs a $99/yr developer account. |
| Google scope is `drive.file` only. | Before Nov 2026 | Decided | The app sees only files it created or the user picked. |

## Hosting, vendors and cost

| Decision | When | Status | Why |
|---|---|---|---|
| Domain: zakatfolio.com (Spaceship, DNS on Cloudflare). | 9–10 Dec 2026 | Decided | Passkeys are tied to the domain, so it had to be fixed before Vault. |
| Stay on Vercel Hobby through launch; move to Cloudflare Workers (via OpenNext, $5/mo paid plan) when users grow or Pro launches. About a weekend of work. | 9 Dec 2026 | Decided | Vercel's free plan is non-commercial only; Workers is a quarter of Vercel Pro and allows commercial use. |
| Avoid Vercel-only features. The reminder cron becomes a Cloudflare Cron Trigger on the move. | 9 Dec 2026 | Decided | Keeps the move small. |
| Email: Resend. Free tier is 3,000/month and 100/day; Pro ($20/mo) when reminders outgrow it. | 9 Dec 2026 | Decided | |
| Keep running costs as close to $0 as possible. | Nov–Dec 2026 | Decided | "If we are providing for free our runtime costs should also be minimal to none." |
| Monitoring: Sentry free, Better Stack free (uptime + status page), Cloudflare Web Analytics (cookieless). Rate limits in Turso. No Upstash, no Vercel BotID. Turnstile only on the first public signed-out form. | 9 Dec 2026 | Recommended (PR #26) | All $0 and portable. |
| One repo per product, not per environment. Environments: production (`main`, zakatfolio.com), staging (`staging`), preview (PRs), local; each with its own secrets, OAuth client and Turso database. | 9 Dec 2026 | Recommended (PR #26) | Shared secrets across environments were found on the live project. |

## Process

| Decision | When | Status | Why |
|---|---|---|---|
| No PR in this repo unless Ayman asks. | Dec 2026 | Decided | His standing rule. Push to a branch and report. |
| Integrate on one branch and open one PR to `main`, instead of long PR stacks. | 8 Dec 2026 | Decided in practice | The #14–#19 stack conflicted and was replaced by #21. |
| The repos get renamed by Ayman, not by an agent. | 9 Dec 2026 | Decided | Done 12 Dec. |
