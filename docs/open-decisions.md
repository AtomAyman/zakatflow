# Open decisions and blockers

Things waiting on Ayman or the scholar, as of **12 Dec 2026**. Don't decide these in code. When one is settled, move it to [decisions.md](decisions.md) with the date and delete it here.

## For the scholar (Muftī)

A letter with 17 questions was drafted in Notion; some below came later. Ayman is collecting them in a Fiqh review doc.

| Question | Where it shows up | Current behaviour |
|---|---|---|
| Should interest not yet given away be deducted before the nisab test? | Interest tracker | Deducted (setting) |
| Do contract assets (billed later) count as receivables? | Stock filings (~160 companies) | Counted |
| TSP G Fund and stable-value funds | Workplace retirement funds | G Fund at 100%, stable value proposed at 100%, both labelled |
| Banks and insurers | Stock filings | Not supported |
| What's the fallback for a holding that can't be verified? | Long-term holdings | User's own figure, or 30% as an explicit "less precise" choice |
| Term deposits, CDs and interest receivable on company balance sheets | Stock verification | Left out, so those companies stay unverified |
| If wealth drops below nisab during the year, does the hawl restart, and what if it rises again before the Zakat date? | Planned "below nisab" check-in | Not built |
| Interest portion of monthly payments on long-term debt: excluded from the deductible amount? | Planned debt field | Not built |
| Dividend purification method and percentages | Planned Purification section | Not built |
| Joint accounts and joint debts (questions 11–14 in the accounts methodology) | Joint ownership | Your share only (default-off switch) |
| Inheritance rules, Hanafi handling of debts to Allah, bequests to heirs | Wasiyyah | Unverified |

## For Ayman

### Settings only he can change
- **Publish the stock dataset.** Repo variable `PUBLISH_DATASET=true` (Variables tab, not Secrets) and secret `DATA_REPO_TOKEN` scoped to `zakatfolio-data` on the backend repo, then run "Stock dataset" by hand and turn on Pages (`gh-pages` / root). Until then, filing look-ups fall back and the site must keep saying "being added". Details: `zakatfolio-backend/docs/publishing.md`.
- **Per-environment `NEXTAUTH_SECRET`** (32+ chars) and separate OAuth clients, before PR #26 merges.
- **Reminders env vars:** `TURSO_DATABASE_URL`, `TURSO_AUTH_TOKEN`, `RESEND_API_KEY`, `FROM_EMAIL` (verified domain), `CRON_SECRET`, optional `REMINDERS_SECRET`.
- **Google Picker:** enable the API and set `NEXT_PUBLIC_GOOGLE_PICKER_API_KEY` and `NEXT_PUBLIC_GOOGLE_APP_ID` for "Open a sheet shared with me".
- Attach zakatfolio.com in Vercel, rename the Vercel project from `zakatflow`, update OAuth redirect URLs.
- `SEC_USER_AGENT` on the backend: change to `Zakatfolio <contact address>`.
- Search Console (domain TXT), Bing import, keep Cloudflare "Block AI bots" off ([seo-launch-checklist.md](seo-launch-checklist.md)).
- GitHub: switch on Dependency graph so the dependency-review check can pass.
- Trademark searches (USPTO, CIPO) and a lawyer's view on "FOLIO" in class 36; app store and social handle checks.
- Legal entity, mailbox on the domain, Apple Developer account for Apple sign-in.

### Product choices
- Merge order for open PRs: #29 → #28 (reminders), then #26 (infra), then #31 (design skills). #22 is not on the launch list.
- Scholar question as its own sixth wizard step, or inside the Madhab step (current)?
- Overdue-instalment reminder emails for donation plans.
- Dividend purification: start with manual entry on the Interest page?
- Whether yearly Zakat should revalue foreign amounts at the Zakat date instead of the locked rate (backend supports `currencyValuation: 'zakat_date'`).
- Pro pricing model, if Pro ever ships.
- Post-launch gaps from the competitor review: equity compensation (RSU/ESPP/options), more presets with a named reviewing scholar, in-app giving, PWA/mobile app, more live FX currencies.
- When to start Vault (encryption and passkey groundwork first) and when to test-deploy on Cloudflare (needs an API token).
