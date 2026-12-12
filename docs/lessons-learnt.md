# Lessons learnt

Things that went wrong, or nearly did, and the rule we took from each. Most were found in review, not by users. Read this before touching calculations, prices, currencies, marketing copy, the PR flow or deployment.

## Accuracy

### 1. A fallback that looks like data is worse than no data
**What happened:** when the metal price feed failed, `price-service` fell back to hard-coded prices ($88/g gold, $1.05/g silver) and still stamped them as just updated. Nisab came out about 27% too low. Worse, Finalize, History and the Sheet's Summary tab could save **Nisab 0 and Zakat 0** when prices hadn't loaded, and Setup showed $0 for gold by weight. (Found 9 Dec in the competitor review by reading code; fixed in PRs #24 and #27.)
**Rule:** never substitute a guessed value for missing data. Show "prices unavailable", show the time the market actually set a price, and block anything that would persist a number derived from missing inputs. Test the "feed is down" path, not just the happy path.

### 2. The same mistake, three times: silent defaults
The 30% stock proxy, 1:1 currency conversion when no rate existed, and the stale metal prices were all the same bug: a convenient default that hid the fact that we didn't know. Each one was removed separately (2 Dec, 3 Dec, 9 Dec).
**Rule:** if a value is unknown, the item is *pending*, it counts as 0, totals say "at least", and Finalize waits until the user gives a figure. Search for other defaults of this kind whenever you add an input.

### 3. A lock is only as good as the rate it locks
Rate-locking foreign amounts made the old hard-coded fallback FX rates dangerous: a guessed rate would have been frozen into the user's data forever. They were deleted in the same change.
**Rule:** before you persist anything, check what it's derived from.

### 4. Copy drifted ahead of the product
The About page said reminders existed when nothing sent them. The site promised per-holding figures from filings when the dataset had never been published. The AMJA/Bradford presets read as complete when they only cover retirement accounts. Later the reverse happened: the reminders PR said reminders were live while `main`'s `llms.ts` said "not yet available".
**Rule:** claims ship in the same PR as the feature. Grep `llms.ts`, `help-articles.ts`, `faq.tsx`, `Landing.tsx` and the About page whenever a feature lands or is pulled.

### 5. Fiqh from the model is not fiqh
The first will planner (17 Nov) used inheritance rulings from the model's training. When Ayman asked for the source, there wasn't one. See [fiqh-sourcing.md](fiqh-sourcing.md).
**Rule:** every ruling needs a source Ayman supplied and a scholar's sign-off; otherwise it is marked unverified and listed for review.

## Reminders (PR #28 review, 9 Dec)

The first reminders build passed its tests and still had five real bugs:
- The Settings switch showed "on" when Turso, Resend or `CRON_SECRET` wasn't configured, so people could opt in to emails that would never come. Now reminders report "unavailable" and the switch is hidden or off.
- A late email (after a missed day) stated the wrong number of days. It now states the real count.
- A 06:00 UTC cron sends the "day of" email the evening before for people in the Americas. Moved to 14:00 UTC.
- Unsubscribe had no error handling: a database failure told the user they were unsubscribed. Now it shows an error.
- People who had opted in before the feature shipped weren't enrolled until they saved Settings again. Now they're enrolled when they next open the app.

**Rules:** a feature that depends on env vars must detect their absence and say so in the UI. Think about time zones for anything scheduled. Every write path a user trusts ("you're unsubscribed") needs a failure path.

## Process

### 6. Long PR stacks don't survive parallel work
#14 → #15 → #16 → #17 → #18 → #19 were each built on the one before, by different sessions. #18 (redesign) and #19 (joint ownership) ended up conflicting in 11 core files, and nobody could merge in order. The fix was one integration branch (`claude/zakatfolio-frontend`) that combined them with the brand and landing site, merged as #21.
**Rule:** keep branches short-lived and close to `main`. If work must stack, merge the base first. When two sessions touch the same core files, pick one integration branch and merge into it.

### 7. Merges can silently drop work
Merging #19 into the redesign missed joint shares and rules in the backend calculation and co-owner Zakat in the year total. They were caught and restored on 8 Dec.
**Rule:** after a big merge, re-run the feature's tests and click through its screens; search for the merged branch's key functions to check they're still called.

### 8. One PR containing another blocks both
The infra PR (#26) was branched from the reminders branch, so it carried #28's commits and couldn't merge until #28 did.
**Rule:** branch from `main` unless you truly depend on unmerged work, and say so in the PR if you do.

### 9. "Done" on a stand-in isn't done
Donations, reminders and the Sheet upgrades were tested against stand-in data and local databases; real Google sign-in, a real Sheet and real Resend emails were never exercised by an agent.
**Rule:** say exactly what was and wasn't tested with real services when reporting.

## Infrastructure

### 10. Shared secrets across environments
The live Vercel project used the same `NEXTAUTH_SECRET` and Google OAuth client for development, preview and production. A preview deploy could mint production-valid sessions.
**Rule:** every environment has its own secret (32+ chars), OAuth client, Turso database and Resend key. PR #26's `check-env` guard fails production and staging builds otherwise.

### 11. Noindex depends on the host
Non-production noindexing keys off `VERCEL_ENV`. On another host it falls back to `NODE_ENV=production`, which would make staging indexable.
**Rule:** on the Cloudflare move, set `APP_ENV` (or `SEO_ALLOW_INDEXING`) per environment explicitly.

### 12. Passkeys are tied to the domain
If Vault launched on one domain and moved, every Vault user would need their recovery key to get back in.
**Rule:** the domain (zakatfolio.com) is final before Vault ships. Don't change the RP ID casually.

### 13. The sandbox can't reach everything
The cloud environment's network allow-list blocks USPTO and CIPO search, US state tax sites and some competitor sites. Earlier sessions labelled things "estimate" or "couldn't check" because of this, which was right.
**Rule:** never fill a blocked lookup with a guess. Say what was blocked and use Ayman's desktop browser when it's connected.

## Licensing and naming

### 14. Open source isn't always free to copy
naheed/zakah (zakatflow.org) and we-promise/sure are AGPL-3.0. Copying their code would force Zakatfolio under AGPL. The WIA Islamic Will Template forbids commercial reuse of its wording.
**Rule:** read for ideas, write our own code and wording, and note in docs which ideas came from where.

### 15. Check the name before you build the brand
"ZakatFlow" turned out to be a live competitor's name after it had been in the repo names, code and copy for months.
**Rule:** name clearance (domains, existing products, trademark indexes) comes before brand work. The remaining trademark searches are on Ayman's list.
