---
name: zakatfolio-design-tokens
description: Keep Zakatfolio's UI on its brand tokens. Use when building or editing any screen, component, chart or marketing page in this repo, when asked to audit or refactor hardcoded colours, spacing, radii or shadows, or when something looks off-brand (stray amber, slate or gray colours, hex codes in TSX, arbitrary Tailwind values). Not for backend, API or calculation code.
---

# Zakatfolio design tokens

Zakatfolio already has a design system. This skill makes sure new and existing UI uses it instead of raw values, so every screen looks like one product and dark mode is just a variable swap.

## Sources of truth (read before changing UI)

1. `docs/brand/README.md`: name, voice, colour roles, type, logo rules.
2. `docs/brand/tokens.css`: the canonical token values.
3. `src/app/globals.css`: the tokens the app actually loads (`:root` and `.dark`), mapped into Tailwind via `@theme`.

If `tokens.css` and `globals.css` disagree, stop and tell the user. Don't silently pick one.

## Rules for any UI you write

- **Colours:** only token classes: `bg-background`, `bg-card`, `bg-primary`, `bg-primary-soft`, `text-foreground`, `text-muted-foreground`, `text-brass-ink`, `border-border`, `border-input`, `text-destructive`, `text-success`, `text-warning`, and so on. Brass as text is always `brass-ink`; plain `brass` is for marks and fills, not text.
- **Charts (Recharts):** series colours come from `var(--chart-1)` … `var(--chart-5)` in their fixed order (cash, gold & silver, stocks & funds, retirement, crypto). Magnitude scales use `var(--seq-1)` … `var(--seq-6)`. Tooltip and axis colours use `var(--card)`, `var(--border)`, `var(--foreground)`, `var(--muted-foreground)`. Never branch on `isDark` with hex codes: the CSS variables already switch.
- **Spacing:** Tailwind's scale (`p-4`, `gap-6`), never `p-[23px]`.
- **Radius:** `rounded-lg` / `rounded-md` / `rounded-sm` (derived from `--radius`), `rounded-full` for pills and avatars.
- **Motion:** `duration-[var(--duration-fast)]` (hover, press, focus), `--duration-base` (toggles, tabs, tooltips), `--duration-slow` (drawers, dialogs). Respect `prefers-reduced-motion`. This is a finance tool: motion confirms an action, it never decorates numbers.
- **Icons:** `lucide-react` only.
- **Allowed exceptions:** brand swatches on `(marketing)/newsroom` (press kit shows literal colours), `themeColor` in `layout.tsx` metadata, OG/icon image generators. Leave a short comment on any other exception.

## Audit and refactor workflow

When asked to audit or clean up:

1. **Find stragglers.**
   ```bash
   grep -rnE '#[0-9a-fA-F]{3,8}\b|rgba?\(' src --include=*.tsx --include=*.ts
   grep -rnE '\b(bg|text|border|ring|fill|stroke)-(gray|slate|zinc|neutral|stone|amber|yellow|blue|red|green|emerald|teal)-[0-9]{2,3}\b' src --include=*.tsx
   grep -rnE '\b(p|m|px|py|mx|my|gap|w|h|top|left|rounded|text|shadow)-\[' src --include=*.tsx
   ```
2. **Classify each hit:** token exists → replace; no token fits but value recurs → propose a new token in `globals.css` (both `:root` and `.dark`) and `docs/brand/tokens.css`, and ask before adding it; documented exception → leave.
3. **Refactor in this order:** `src/components/ui/*` → shared components (`src/components/*`) → dashboard and flow screens → marketing pages. One area per commit.
4. **Check visual parity.** Token swaps should look identical, except where the old value was off-brand (for example leftover amber/slate chart colours): call those out as intentional visual changes rather than hiding them. Check both light and dark mode, and at phone width.
5. **Verify:** `npm run lint`, `npm test`, `npm run build`.

## Report format

End an audit with a short table: file, what was hardcoded, what it became, and whether it changes the look. Then a score out of 10 for token coverage and the three biggest remaining gaps.
