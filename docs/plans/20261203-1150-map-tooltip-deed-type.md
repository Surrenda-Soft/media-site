# Plan: Show Deed Type Badge in Map Tooltip

- **Status:** Complete
- **Date:** 2026-12-03
- **Feature:** `F-002` (`tests/acceptance/F-002-light-up-australia-map.md`)

## User Story

As a visitor hovering or clicking a point of light on the Australia map, I want the tooltip to display the deed type badge (e.g. `KINDNESS`, `GENEROSITY`) instead of `"1 self-reported good deed"`, so that I can immediately see what kind of good deed illuminated that community.

## Acceptance Criteria

- **2.1 / 2.2:** Given a selected locality on the SVG Australia map in `src/components/AustraliaMap.tsx`, when the tooltip renders, then it derives unique deed categories for that locality from `recentDeeds` and renders `.badge.badge-demo` pill(s).
- **2.2:** Given multiple deeds at a locality or a demo seed locality without individual records, when the tooltip renders, then multiple deeds show `{selected.count} deeds` alongside the badge(s) and demo seed localities fall back cleanly to `{count} good deeds (demo seed)`.

## Contract

- `src/components/AustraliaMap.tsx`: Locality tooltip category derivation from `recentDeeds` and `.badge.badge-demo` rendering

## Verification Commands

- `npm test` — passed
- `npm run lint` — passed
- `npm run build` — passed
