<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

<!-- BEGIN:nextjs-agent-upgrade -->

## Next.js upgrade reminders

Upgrade reminders emitted by this project's installed Next.js CLI during `next dev` or `next build` are part of the `experimental.agentUpgrade` workflow. Follow these reminders' instructions while respecting user instructions declining upgrades.

<!-- END:nextjs-agent-upgrade -->


## Visual Design System

All UI work across SKIS must preserve the warm-editorial hospitality aesthetic and never revert to generic gray/neon styling.

### Typography (`src/app/layout.tsx` & `src/app/globals.css`)
- `--font-serif`: `Fraunces` (500, 600) chained with `Noto Sans Devanagari` for brand wordmark, page titles, calendar month headers, and hero rupee/summary figures (`font-serif`).
- `--font-sans`: `Plus Jakarta Sans` (400, 500, 600, 700) chained with `Noto Sans Devanagari` (`--font-devanagari`) for all UI copy, inputs, labels, and Marathi/Hindi dish names.
- Apply `tabular-nums` (`font-variant-numeric: tabular-nums`) to all rupee figures, dates, counts, and ledger balances.

### Color & Semantic Badge Tokens
- Canvas / Surfaces: `--bg-canvas: #F7F5F0` (Warm Alabaster), `--bg-surface: #FFFFFF`, `--bg-subtle: #EFECE4`, `--border-hairline: #E6E0D4`, `--border-divider: #F0ECE3`.
- Ink: `--ink-primary: #1C1917` (Espresso Charcoal — never pure `#000000`), `--ink-secondary: #6B655D`, `--ink-muted: #9C958B`.
- Brand: `--brand-primary: #1F4D3A` (Deep Botanical / Curry-Leaf Green), `--brand-primary-hover: #173B2C`, `--brand-accent: #C86D3B` (Muted Saffron Terracotta).
- Soft Pastel Semantic Badges (no bright/neon hues):
  - Shop 69 / Pure Veg: text `#1F4D3A`, bg `#EBF3EF`, border `#D3E4DC`.
  - Shop 118 / Veg+NV: text `#8C3B2B`, bg `#F9ECE9`, border `#EED3CD`.
  - Panchang / Upvas / Warning: text `#9A5B13`, bg `#FDF5E6`, border `#F2DFB8`.
  - Leak / Hard Lock / Danger: text `#A62C2B`, bg `#FDECEC`, border `#F4D0D0`.

### Structural & Anti-Clutter Rules
- Flat hierarchy: avoid card-inside-card nesting; use `rounded-2xl bg-white border border-[#E6E0D4] shadow-[0_1px_2px_rgba(28,25,23,0.04)]` cards with `divide-y divide-[#F0ECE3]` rows.
- Airy mobile spacing (`px-4 pt-5 pb-28`, `space-y-5`) and uppercase micro-labels (`text-[11px] font-semibold uppercase tracking-[0.09em] text-[#6B655D]`).
- Zero emojis in UI chrome, navigation, signals, or Canvas menu headers — use `lucide-react` icons at `strokeWidth={1.6}`.
- Tactile sheets (`rounded-t-3xl bg-[#F7F5F0]`, drag handle `w-10 h-1 rounded-full bg-[#D6CFC2]`) and subtle press physics (`transition-all duration-150 active:scale-[0.98]`).
