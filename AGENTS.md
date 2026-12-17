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

All UI work across SKIS must preserve the warm Festive Maharashtrian Hospitality aesthetic (`@_shobhas_kitchen_ulwe`) and never revert to generic gray/neon styling.

### Brand Mark (`src/components/brand/ShobhasLogo.tsx`)
- `ShobhasEmblem`, `ShobhasWordmark`, and `ToranAccentRule` render the custom Shobha's Kitchen chef crest, espresso wood plaque styling, and crimson-saffron-turmeric toran accent rule.

### Typography (`src/app/layout.tsx` & `src/app/globals.css`)
- `--font-serif`: `Fraunces` (500, 600) chained with `Noto Sans Devanagari` for brand wordmark, page titles, calendar month headers, and hero rupee/summary figures (`font-serif`).
- `--font-sans`: `Plus Jakarta Sans` (400, 500, 600, 700) chained with `Noto Sans Devanagari` (`--font-devanagari`) for all UI copy, inputs, labels, and Marathi/Hindi dish names.
- Apply `tabular-nums` (`font-variant-numeric: tabular-nums`) to all rupee figures, dates, counts, and ledger balances.

### Color & Semantic Badge Tokens (Festive Maharashtrian Palette)
- Canvas / Surfaces: `--bg-canvas: #FBF6EE` (Warm Haldi-Ivory Cream), `--bg-surface: #FFFFFF` (Crisp Thali White), `--bg-subtle: #F4EAD9` (Warm Sandalwood), `--bg-wood: #2D1810` (Deep Espresso Teak Wood), `--border-hairline: #E8D9C3` (Warm Terracotta-Sand), `--border-divider: #F2E7D6` (Soft Parchment Divider).
- Ink: `--ink-primary: #24150E` (Deep Espresso Wood — never pure `#000000`), `--ink-secondary: #6E5141` (Roasted Cinnamon), `--ink-muted: #9E8271` (Warm Nutmeg).
- Brand: `--brand-primary: #A61C1C` (Storefront Sindoor Crimson), `--brand-primary-hover: #881515` (Deep Kumkum Crimson), `--brand-saffron: #DF6A18` (Logo Flame Saffron-Orange, hover `#C2570E`), `--brand-turmeric: #E5A01D` (Branch 1 Signboard Turmeric Gold).
- Soft Pastel Semantic Badges (no bright/neon hues):
  - Shop 69 / Pure Veg / Positive / Success: text `#1F5E3B`, bg `#EBF5EE`, border `#C9E4D2`.
  - Shop 118 / Veg+NV: text `#9B1C1C`, bg `#FCECEC`, border `#F3C8C8`.
  - Panchang / Upvas / Warning: text `#9C4E08`, bg `#FEF4DF`, border `#F5D594`.
  - Leak / Hard Lock / Danger: text `#991B1B`, bg `#FEEBEB`, border `#F3BDBD`.

### Structural & Anti-Clutter Rules
- Flat hierarchy: avoid card-inside-card nesting; use `rounded-2xl bg-white border border-[#E8D9C3] shadow-[0_1px_3px_rgba(36,21,14,0.05)]` cards with `divide-y divide-[#F2E7D6]` rows.
- Airy mobile spacing (`px-4 pt-5 pb-28`, `space-y-5`) and uppercase micro-labels (`text-[11px] font-semibold uppercase tracking-[0.09em] text-[#6E5141]`).
- Zero emojis in UI chrome, navigation, signals, or Canvas menu headers — use `lucide-react` icons at `strokeWidth={1.6}`.
- Tactile sheets (`rounded-t-3xl bg-[#FBF6EE]`, drag handle `w-10 h-1 rounded-full bg-[#DEC9AB]`) and subtle press physics (`transition-all duration-150 active:scale-[0.98]`).
