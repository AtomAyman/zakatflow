# Fiqh sourcing rules

Zakatfolio tells people how much Zakat they owe. A wrong ruling is a religious harm, not just a bug. These rules apply to every agent and contributor, in all three repos. The same text lives in the backend and wasiyyah repos.

## The rule

Every religious ruling in the product (what counts as Zakatable, madhab defaults, nisab, presets, percentages, debt deductions, hawl handling, inheritance shares) must come from:

1. **A source Ayman has supplied**, and
2. **review by a qualified scholar** (the Muftī) before it's treated as settled.

Model training data and general web searches are **not** sources. Neither are competitor apps.

## Sources in use

| Topic | Source | Where |
|---|---|---|
| Zakat (all of it) | Muftī Mohammed Wahaajuddin, *A Guide to Zakāt* (Farmington Hills, May 2021). Never names a madhab; reviewed by Muftī Ahmed Rabbani per its foreword. | `A Guide to Zakat - To Send to Hazrat.pdf` in this repo's root |
| Presets | AMJA and Sh. Joe Bradford's published positions, retirement accounts only | `zakatfolio-backend/docs/methodology/presets.md` |
| Inheritance (Wasiyyah) | Hanafi: *Mukhtasar al-Quduri* (English), **not yet uploaded**. Other madhabs: left as-is, marked unverified, for the scholar. | `wasiyyah` repo |
| Classical references | The Qaf MCP server (classical Arabic library) is configured in `.mcp.json`. Use it to find and cite passages for the scholar to check, not to settle a question on its own. | `.mcp.json` |

## What to do when a ruling is missing

1. Don't pick an answer. Don't "use the common view".
2. Implement it as a **setting** (so a change later is one line), defaulting to the Guide's position if the Guide has one.
3. Label anything not in the Guide as **[Confirm with Muftī]** in the methodology doc and add it to the questions list at the end of that doc.
4. If it blocks a calculation, the item is *not calculated* with a reason, and the user can enter their own figure.
5. Add it to [open-decisions.md](open-decisions.md) and tell Ayman. His Fiqh review document collects these for the scholar.

## Wording in the product

- Say where scholars differ, and who holds each view. Mark the default.
- Never call something haram unless a supplied source says so, with its conditions.
- Don't present a preset as endorsed by its scholar or body unless they have endorsed Zakatfolio. Don't invent endorsements.
- Purification (interest, dividends) is never labelled Zakat.

## Known open rulings (Dec 2026)

Kept in full in [open-decisions.md](open-decisions.md). The big ones: interest not yet given away deducted before nisab; contract assets counted as receivables; TSP G Fund and stable-value funds; banks and insurers; the fallback for unverified holdings; a wealth-below-nisab event and the hawl; the interest portion of debt payments; dividend purification method.
