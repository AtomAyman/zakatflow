# Search and AI visibility: launch checklist

What the code already does is in `src/lib/seo.ts`, `src/lib/llms.ts`, `src/app/robots.ts` and `src/app/sitemap.ts`. This list is the part only Ayman can do, because it needs his accounts.

## Before launch (one-time, about an hour)

1. **Vercel env vars (Production only)**
   - `NEXT_PUBLIC_SITE_URL=https://zakatfolio.com`
   - `GOOGLE_SITE_VERIFICATION` and `BING_SITE_VERIFICATION` if you verify by meta tag (skip if you use DNS).
   - Leave `SEO_ALLOW_INDEXING` unset on Vercel. Previews and staging are noindexed automatically.
2. **Pick one host and redirect the other.** Make `zakatfolio.com` primary in Vercel Domains and redirect `www.zakatfolio.com` to it (308).
3. **Google Search Console** (search.google.com/search-console)
   - Add a *Domain* property for `zakatfolio.com` and verify with the TXT record in Cloudflare DNS.
   - Sitemaps: submit `https://zakatfolio.com/sitemap.xml`.
   - URL inspection: request indexing for `/`, `/try`, `/help`, `/about`.
   - After a few days, check Enhancements for FAQ, Breadcrumbs and Organization, and Pages for anything "Excluded".
4. **Bing Webmaster Tools** (bing.com/webmasters)
   - Choose "Import from Google Search Console". It copies the site and sitemap.
   - Bing also feeds ChatGPT search, Copilot and DuckDuckGo, so this one matters for AI answers.
5. **Cloudflare**: DNS is on Cloudflare. If you ever turn on the orange-cloud proxy, go to Security, then Bots, and make sure **"Block AI bots" is off** and AI Crawl Control allows the assistants listed in `robots.ts`. Otherwise Cloudflare silently blocks the crawlers we invited.
6. **Rich results test**: run `https://zakatfolio.com` and one `/help/...` page through search.google.com/test/rich-results.

## Entity presence (so assistants know Zakatfolio is a real company)

AI assistants recommend products they see described consistently in several independent places. For each profile you create, add its URL to `SITE.sameAs` in `src/components/marketing/site.ts`.

- [ ] LinkedIn company page "Zakatfolio" (same one-line description as the site)
- [ ] X / Instagram handle `@zakatfolio` (reserve now even if unused)
- [ ] GitHub organization `zakatfolio` (public link for the data repo later)
- [ ] Product Hunt launch, when the app is public
- [ ] Wikidata item (instance of: web application; official website: zakatfolio.com). Only once there is independent coverage
- [ ] Crunchbase company profile
- [ ] Listings: AlternativeTo, SaaSHub, and "zakat calculator" roundups on Muslim finance blogs
- [ ] Mentions where people ask: r/islam and r/MuslimLounge Zakat threads, Islamic finance newsletters, masjid newsletters. Answer honestly and disclose you built it

Use the same wording everywhere: "Zakatfolio is a free Zakat calculator and tracker. It follows your madhab and keeps your numbers in your own Google Sheet."

## Content that earns citations (next phase)

Assistants quote pages that answer one question well, with sources. Good next pages, each reviewed against the fiqh sources Ayman supplies:

- Zakat on 401(k), RRSP, TFSA and other retirement accounts
- Zakat on shares and ETFs (the 25% / zakatable-assets approaches)
- Gold vs silver nisab, and today's nisab value
- Zakat on crypto
- Hawl: choosing your Zakat date

## Ongoing

- Monthly: Search Console coverage and queries; Bing "AI Performance" report if available.
- Every few months, ask ChatGPT, Claude, Perplexity and Gemini "best Zakat calculator app" and "what is Zakatfolio", and note what they say.
- Keep `llms.txt` facts true: when reminders or the filings data ship, update the "Not yet available" line in `src/lib/llms.ts`.
- `public/.well-known/security.txt` expires 2027-12-08; renew before then.
