# Plan: Refresh Section 05 ("The Power of Choice / We Have a Choice")

- **Status:** Complete
- **Date:** 2026-12-03
- **Feature:** `F-001` (`tests/acceptance/F-001-campaign-site-and-branding.md`)

## User Story

As a visitor reading the Good Deed Day homepage, I want the "We Have a Choice" comparison section to present Darkness vs Light with crisp contrast, warm gold gradient cards, and subtle hover motion, so that the message of choosing love, forgiveness, kindness, unity, hope, and goodness stands out clearly.

## Acceptance Criteria

- **1.1 / 1.2 (Homepage Section 05):** Given Section 05 in `src/pages/HomePage.tsx`, when rendered, then it displays the refreshed `.choice` layout with `Darkness` / `Light` column headers and dot indicators, 6 comparison rows (`Hatred → Love`, `Resentment → Forgiveness`, `Cruelty → Kindness`, `Division → Unity`, `Fear → Hope`, `Harm → Goodness`), circular arrow indicators, and closing copy.
- **1.2 (Scoped Styling & Accessibility):** Given `src/index.css`, when `.choice__card`, `.choice__card--dark`, `.choice__card--light`, and `.choice__arrow` styles are applied, then they avoid collision with global `.card` styles while preserving responsive mobile sizing and `prefers-reduced-motion` support.

## Contract

- `src/pages/HomePage.tsx`: Section 05 `.choice` comparison layout and 6 Darkness → Light rows
- `src/index.css`: Scoped `.choice__card`, `.choice__card--dark`, `.choice__card--light`, `.choice__arrow` classes and `prefers-reduced-motion` media query

## Verification Commands

- `npm test` — passed
- `npm run lint` — passed
- `npm run build` — passed
