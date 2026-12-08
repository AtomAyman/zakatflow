# Onboarding (plan, not built)

Most people don't know where scholars differ on Zakat. Onboarding should get them to a correct setup without needing to, and let anyone who wants to learn choose each rule themselves.

## Flow

1. **Welcome.** One line on what Zakatfolio does and that their data stays in their own Google Sheet.
2. **How do you want to set it up?** Three doors:
   - **Use the defaults** (recommended for most people): the Guide's positions plus their madhab. One screen to confirm, done.
   - **I follow a scholar:** pick a preset (AMJA, Sh. Joe Bradford, …). Show exactly what it sets, with sources, and what's still their choice; those remaining rules use the defaults unless they change them.
   - **Let me choose each rule:** a short step for each setting, below.
3. **Basics** (everyone): base currency, Zakat date (Hijri anniversary), country and state/province, age bracket for retirement penalties, income (for tax estimates). Explain why each is asked.
4. **Summary:** the chosen rules in plain words, each with "change". Then straight into adding the first assets.

## "Choose each rule" steps

One screen per rule. Each screen has: the question in plain words, why scholars differ (two or three sentences), each choice with who holds it, the recommended default marked, and "Not sure? Use the default".

| Step | Choices | Notes |
|---|---|---|
| Madhab | Hanafi · Shafi'i · Maliki · Hanbali · Not sure | Sets the defaults for jewelry and debts. "Not sure" uses Hanafi defaults and says so. |
| Nisab | Gold · Silver | Explain silver gives a lower threshold (more people pay). |
| Year | Hijri · Solar | Solar uses 2.577%. |
| Retirement: when | A · B · C | From accounts.md §2. |
| Retirement: on what | Holdings · Accessible cash value | Only shown if they have retirement accounts. |
| Worn jewelry | Zakatable · Exempt | Pre-selected from madhab. |
| Debts | 12 months · Due now | Pre-selected from madhab. |

## Contradictions

Rules are independent, but some combinations need a word:

- **Retirement B or C + "Accessible cash value":** fine; no warning.
- **A rule changed away from the chosen preset:** keep the preset label but show "Changed from [preset]" on that rule (already built in Settings).
- **Rule changed away from the madhab default** (e.g. Hanafi + jewelry exempt): allowed (many people follow a scholar on one issue), shown as "Your setting" instead of "Following Hanafi".
- **Silver Nisab with mostly gold assets, or the reverse:** no block; an info note on the Nisab screen.

There is no combination we block outright; the app explains, the user decides. If the scholar review finds a true contradiction, add it here and enforce it in `resolveRules()`.

## Already built that onboarding reuses

- `resolveRules()` and the independent settings (`src/lib/zakat-engine.ts`, `src/lib/types.ts`).
- Presets with sources and "still your choice" (`src/lib/presets.ts`, `src/components/CalculationRules.tsx`).
- Settings screen sections, which onboarding can show one at a time.

## Later

- Show which rules changed the result: "With silver Nisab you'd pay $X more".
- Ask whether they pay anyone else's Zakat and offer "Add someone you manage" or "Open a shared sheet".
