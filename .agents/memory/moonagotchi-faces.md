---
name: Moonagotchi face system
description: How MoonFace type, shop catalog, DB columns, and SVG rendering connect.
---

## Rule
`MoonFace = 'default' | 'countryball' | 'realistic' | 'anime'` is the source of truth in `Moonagotchi.tsx`. DB columns `current_face` (text, default 'default') and `owned_faces` (text[], default ['default']) accept any string — no migration needed when adding new faces.

**Why:** Face data is free-text in Postgres; only the TS layer needs updating. Forgetting to restart the API server after `db push` caused silent Drizzle set() errors in the past.

**How to apply:** When adding a new face:
1. Extend `MoonFace` type in `Moonagotchi.tsx`
2. Add SVG block (`face === 'newFace' && ...`) covering all 5 expressions: exhausted/sad/neutral/happy/blissful
3. Add entry to `FACES` array in `ShopPage.tsx` with price/labelKey/descKey
4. Add `faceX` + `faceXDesc` to both `en` and `ua` in `translations.ts`
5. No DB migration needed
