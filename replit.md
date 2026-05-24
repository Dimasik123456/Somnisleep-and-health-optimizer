# Somni: Sleep & Health

A mobile-first React SPA for tracking sleep, nutrition, and building healthy habits — with a virtual moon pet (Moonagotchi), XP/coin economy, gamified badges, and full EN/UA bilingual support.

## Run & Operate

- `pnpm --filter @workspace/somni run dev` — run the frontend (Vite, port from env)
- `pnpm run typecheck` — full typecheck across all packages
- `pnpm run build` — typecheck + build all packages

## Stack

- pnpm workspaces, Node.js 24, TypeScript 5.9
- Frontend: React 18 + Vite + Tailwind CSS v4
- Auth + DB: Supabase (Postgres + Row-Level Security)
- Charts: Recharts
- Routing: Wouter
- State: React Context (AppContext, AuthContext)

## Where things live

- `artifacts/somni/src/pages/` — all page components (LogPage, DashboardPage, RelaxPage, CyclesPage, NutritionPage, ShopPage, BadgesPage, AuthPage)
- `artifacts/somni/src/contexts/` — AuthContext (Supabase auth), AppContext (profile, language)
- `artifacts/somni/src/i18n/translations.ts` — all EN/UA strings (source of truth for translation keys)
- `artifacts/somni/src/components/Moonagotchi.tsx` — SVG virtual pet that reacts to sleep hours
- `artifacts/somni/src/hooks/useLanguage.ts` — translation hook (uses AppContext)
- `artifacts/somni/src/index.css` — dark space theme, glass-panel utility, starfield animations

## Architecture decisions

- Auth is handled entirely by Supabase; `AuthContext` should not be modified.
- Language state lives in `AppContext` and is persisted in `localStorage` as `somni_lang`. `AuthPage` manages its own language state since it renders outside `AppDataProvider`.
- All text strings must go through `translations.ts`; never hardcode UI strings.
- The `TranslationKey` type is auto-derived from `translations['en']` — always add new keys to both `en` and `ua` objects.
- `StarBackground` renders with `position: fixed; inset: 0` in CSS, so it fills the viewport regardless of its parent.
- The app uses `max-w-md mx-auto` mobile-first centering with dark background on the outer wrapper.

## Product

- **Log** — daily sleep entry form (hours, quality, mood, stress, water, caffeine, screen time)
- **Stats** — 7-day sleep chart, streak counter, smart AI-like tips
- **Relax** — 4-7-8 breathing exercise + ambient sound generator (Web Audio API)
- **Cycles** — bedtime calculator based on 90-min sleep cycles
- **Nutrition** — 7-day water, caffeine, and screen time stats with bar charts
- **Shop** — buy themes and Moonagotchi accessories with Moon Coins
- **Badges** — achievement system with 10 unlockable badges + XP/level progress

## User preferences

- Mobile-first layout: `max-w-md mx-auto` centered shell.
- Dark space glassmorphism theme — never use light backgrounds.
- All buttons must be functional; no placeholder interactions.
- Bilingual EN/UA — every string must use translation keys.

## Gotchas

- Supabase tables `profiles` and `sleep_logs` must exist for full functionality. The app handles `PGRST205` (table not found) and `PGRST116` (row not found) errors gracefully.
- `useLanguage()` requires `AppDataProvider` to be in the tree. Use raw `translations[lang]` lookups on the auth page.
- `process.env` is not available in Vite — use `import.meta.env.VITE_*`.
- Do not use `pnpm dev` at the workspace root; use workflows or `--filter`.

## Pointers

- See the `pnpm-workspace` skill for workspace structure, TypeScript setup, and package details.
