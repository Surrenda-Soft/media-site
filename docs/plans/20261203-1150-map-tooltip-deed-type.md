# Plan — Show Deed Type Badge in Map Tooltip

**Date:** 2026-12-03  
**Status:** Complete

## User Story

As a visitor hovering or clicking a point of light on the Australia map,  
I want the tooltip to display the deed type badge (e.g. `KINDNESS`, `GENEROSITY`) instead of `"1 self-reported good deed"`,  
So that I can immediately see what kind of good deed illuminated that community.

## Acceptance Criteria

1. `src/components/AustraliaMap.tsx` derives unique deed categories for the selected locality from `recentDeeds` and renders `.badge.badge-demo` pill(s) in the tooltip.
2. When multiple deeds exist at a locality, a compact `{selected.count} deeds` label appears alongside the badge(s); demo seed localities without individual records fall back cleanly to `{count} good deeds (demo seed)`.
3. `npm test`, `npm run lint`, and `npm run build` pass with 0 errors, and Hosting is deployed and pushed to `main`.
