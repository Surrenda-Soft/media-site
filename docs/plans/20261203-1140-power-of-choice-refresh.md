# Plan — Refresh Section 05 ("The Power of Choice / We Have a Choice")

**Date:** 2026-12-03  
**Status:** Complete

## User Story

As a visitor reading the Good Deed Day homepage,  
I want the "We Have a Choice" comparison section to present Darkness vs Light with crisp contrast, warm gold gradient cards, and subtle hover motion,  
So that the message of choosing love, forgiveness, kindness, unity, hope, and goodness stands out clearly.

## Acceptance Criteria

1. Section 05 in `src/pages/HomePage.tsx` uses the refreshed `.choice` layout, column headers (`Darkness` / `Light` with dot indicators), 6 comparison rows (`Hatred → Love`, `Resentment → Forgiveness`, `Cruelty → Kindness`, `Division → Unity`, `Fear → Hope`, `Harm → Goodness`), circular arrow indicators, and closing copy.
2. Scoped `.choice__card`, `.choice__card--dark`, `.choice__card--light`, and `.choice__arrow` classes in `src/index.css` prevent any collision with global `.card` styles, while preserving responsive mobile sizing and `prefers-reduced-motion` support.
3. `npm test`, `npm run lint`, and `npm run build` pass with 0 errors.
