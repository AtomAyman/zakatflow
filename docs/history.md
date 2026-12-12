# History: names, phases and pivots

A dated story of how the app got here. Written 12 Dec 2026 from the git history, the pull requests and the project's working threads. For the reasoning behind each choice see [decisions.md](decisions.md); for what went wrong along the way see [lessons-learnt.md](lessons-learnt.md).

## Names

| When | Name | Why it changed |
|---|---|---|
| Before Mar 2026 | ZakatFlow | First working name. The live Vercel project is still called `zakatflow`, at zakatflow.noornetwork.org. |
| Mar 2026 | NisabFlow | App renamed, along with light/dark theme fixes and a new logo. |
| Nov 2026 | ZakatFlow again in code and repo names | Repos were created as `zakatflow`, `zakatflow-backend`, `zakatflow-data`. |
| 8 Dec 2026 | **Zakatfolio** | Chosen from a longlist in the brand work (PR #20). Domains were free and no product used the name. |
| 9 Dec 2026 | ZakatFlow banned from public use | The competitor review found a live Zakat app called ZakatFlow (zakatflow.org) and zakatflow.com registered by someone else. Ayman approved removing every ZakatFlow/NisabFlow reference (PR #24). |
| 9–10 Dec 2026 | zakatfolio.com bought | Registered at Spaceship, DNS on Cloudflare. |
| 12 Dec 2026 | Repos renamed | `zakatfolio`, `zakatfolio-backend`, `zakatfolio-data`. `wasiyyah` kept its name. |

`src/lib/brand.ts` was introduced while the name was still open so a rename would be one file plus tokens. That paid off on 8 Dec.

## Phases

### Before November: the first app (V1)
A single Next.js app with Google sign-in, assets and liabilities, a Nisab card with live gold/silver prices, and data in the user's Google Sheet. An unsecured email reminder route existed but nothing scheduled it.

### 8–9 Nov: the filings engine, then a split
- 8 Nov: a stock Zakat engine that reads SEC EDGAR XBRL balance sheets was added inside the app repo, replacing the blanket 30% proxy for long-term holdings.
- 9 Nov: methodology docs for stocks, funds and account types, aligned with Muftī Wahaajuddin's *A Guide to Zakāt*. Tax-aware withdrawal estimates (all US states, all provinces).
- 9 Nov: **pivot: backend moved out** to its own private repo (`6d2eb0a`). The app would download a public, static dataset instead of calling a server, so the server never learns what anyone holds.

### 12–15 Nov: Pro plan and import
- The free/Pro line was written down: anything that changes the Zakat number is free forever ([pro-plan.md](pro-plan.md)).
- Account linking (Plaid, SnapTrade) was **deferred**; CSV import first.
- Import screen: CSV, old sheets, past Zakat years, screenshots.
- 15 Nov: **screenshots read on the device only** (Tesseract served from our own `/ocr`, no CDN, no AI reader). Ayman: "I wanna be privacy first".

### 17–21 Nov: Wasiyyah, Phase 0/1, donations
- 17 Nov: an Islamic will planner with a faraid engine was built on an app branch. When Ayman asked where its fiqh came from, the answer was model training data. That triggered the fiqh-sourcing rule ([fiqh-sourcing.md](fiqh-sourcing.md)) and the code **moved to its own repo** (`wasiyyah`). The app keeps only off-by-default hooks ([modules.md](modules.md)).
- 17–18 Nov: Phase 0 (secure the email route, persist settings and donations, engine tests) and Phase 1 (the `StorageProvider` layer, formatted sheet, batched saves, repair, backups).
- 21 Nov: donation plans with instalments, split payments, and an Interest tracker (interest is given away as its own category, never as Zakat).
- These were built as a stack of PRs (#14 → #15 → #16 → #17 …), each on top of the last.

### 2–3 Dec: Phase 2 redesign and backend hookup
- Task-based navigation (Overview, This Year's Zakat in five steps, Payments, History), setup wizard, `/try` public calculator ([phase2-redesign.md](phase2-redesign.md)).
- **No silent 30%:** a holding without a figure is *pending* and blocks Finalize.
- The backend's engine is loaded at run time from the public dataset, checked against the manifest's SHA-256.
- Multi-currency with **locked rates**: each foreign amount converts once, when entered. A currency with no rate is never treated as 1:1.

### 8 Dec: brand, joint ownership, V2 lands on main
- Brand identity (PR #20): zellige-tile mark, Lagoon & Brass palette, Instrument Serif + Hanken Grotesk, "Zakat, made clear."
- Joint accounts, real estate, "Whose Zakat?" switch, calculation rules one by one, AMJA and Sh. Joe Bradford presets (#19).
- #18 (redesign) and #19 (joint ownership) conflicted in 11 core files. Instead of untangling the stack, they were **combined on one integration branch** (`claude/zakatfolio-frontend`) with the brand and landing site, and merged as **PR #21**. #14–#19 were closed as superseded.
- A sixth "Do you follow a scholar?" wizard step was folded into the Madhab step to keep the brand's five steps.

### 9 Dec: competitor review and launch fixes
- Competitor review (SeeMyZakat, ZakatFlow/zakatflow.org, Zakah.com, ZakApp and more) found three launch gaps: stock look-ups promised but dataset never published, nisab silently using stale fallback prices, About page claiming reminders that didn't exist.
- PR #24 (+ #27): honest nisab prices (no fallback; Finalize and Summary writes blocked while prices are missing), copy matched to what works, old names removed. Dataset URL moved to `zakatfolio-data`.
- PR #25: SEO and AI-search foundation (`llms.txt`, per-answer help pages, AI summary links, Security page).
- Reminders (PR #28) built on Upstash, then **switched to Turso** the same day at Ayman's request, with Resend for sending. Review found bugs; fixes in PR #29. Both still open on 12 Dec.
- Production infrastructure (PR #26): CI gates, Dependabot, env guard, security headers, Sentry, rate limits, `/api/health`, Next 16.5.1. Still open, waiting on per-environment secrets.
- Own-database ("Vault") design: Google Sheets stays default; Vault is an optional, end-to-end encrypted Turso store with passkey unlock. Design only.
- Hosting: stay on Vercel's free plan through launch, move to Cloudflare Workers when users grow or Pro launches.
- AI Zakat guide scoped and **deferred** to late phase 1 or phase 2.
- Manzil's purification calculators analysed: we have interest purification, not dividend purification yet.

### 10–12 Dec
- Qaf MCP server (classical Arabic Islamic library) added to `.mcp.json` (PR #30).
- Design skills and a first short `CLAUDE.md` on `claude/add-design-skills` (PR #31, open).
- Repos renamed to the Zakatfolio names.
- New features queued for the backend thread: a "wealth dropped below nisab" check-in that feeds the hawl date, and entering the interest portion of monthly debt payments so it isn't deducted. Both depend on rulings that go to the scholar review doc first.

## Where things stand (12 Dec 2026)

On `main`: V2 app, marketing site, brand, pre-launch fixes, SEO. Open: #22 (Google sign-in message, Canadian tax sources), #26 (infra), #28 + #29 (reminders), #31 (design skills). The stock dataset has still never been published; see the backend repo's `docs/publishing.md`.
