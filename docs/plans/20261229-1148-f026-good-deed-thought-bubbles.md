---
name: f026-good-deed-thought-bubbles
overview: Add a readable flying thought bubbles section below Recent Good Deeds on HomePage and LightUpAustraliaPage featuring all 40 curated spreadsheet deeds and spotlight styling inspired by the attached screenshot.
status: complete
approvedAt: 2026-12-29
branch: feat/f026-good-deed-thought-bubbles
shipped: none
version: none
features:
  - F-026
bugs: []
todos:
  - id: data-and-icons
    content: Create src/data/curatedGoodDeeds.ts with all 40 spreadsheet deeds and add ChevronLeftIcon/ChevronRightIcon to src/components/Icons.tsx.
    status: done
  - id: component-and-pages
    content: Build src/components/GoodDeedBubblesSection.tsx and render it below Recent Good Deeds on HomePage.tsx and LightUpAustraliaPage.tsx.
    status: done
  - id: tests
    content: Add unit and Playwright UAT tests covering data integrity, placement, readability, spotlight navigation, pause toggle, and mobile overflow.
    status: done
  - id: verify
    content: Run npm test, npm run test:integ, npm run lint, npm run build, and npm run test:uat.
    status: done
isProject: false
---

# f026-good-deed-thought-bubbles

## User story

As a Good Deed Day visitor, I want to read inspiring real good deeds floating across the page in large, calm thought bubbles (with a centered spotlight quote card and arrow controls) directly below Recent Good Deeds, so that I can see the stories, deed types, and Australian locations behind the lights on the map without extra database reads.

## Acceptance criteria

1. Given `src/data/curatedGoodDeeds.ts`, when loaded, then `CURATED_GOOD_DEEDS` contains all 40 entries from the attached spreadsheet with exact `deedType`, `comment`, and `location`, starting with `Bentleigh, VIC` (`Went to my local small business and bought 6 strangers a coffee!`).
2. Given `HomePage` (`/`) and `LightUpAustraliaPage` (`/light-up-australia`), when rendered, then `<GoodDeedBubblesSection />` (`data-testid="good-deed-bubbles-section"`) appears directly below `Recent Good Deeds Logged Across Australia` with zero extra Firestore reads.
3. Given the Spotlight Quote area, when displayed, then it mirrors the attached screenshot with uppercase teal `deedType`, centered large quoted `comment`, teal `MapPinIcon` + `location`, circular `Previous good deed` / `Next good deed` chevron buttons, `1 / 40` counter, and a `Pause bubbles` / `Play bubbles` toggle (`aria-pressed`).
4. Given the 2-lane flying thought bubbles stage (`data-testid="good-deed-bubbles-stage"`), when displayed, then each bubble renders large readable text (no truncation, desktop width `>= 280px`, font-size `>= 15px`), classic 3-dot thought-bubble puff tail, pauses on hover/focus or toggle, honors `prefers-reduced-motion`, and selects into the spotlight when clicked.
5. Given a mobile viewport (`390x844`), when rendered, then `document.documentElement.scrollWidth <= document.documentElement.clientWidth` (zero horizontal page overflow).
6. Given `npm test`, `npm run test:integ`, `npm run lint`, `npm run build`, and `npm run test:uat` run, then all pass with 0 errors.
7. Given the two drifting bubble lanes, when displayed, then Lane A drifts right-to-left (`gddBubbleDriftLeft`), Lane B drifts left-to-right (`gddBubbleDriftRight`), hovering empty space in the section does NOT pause either lane, and hovering or focusing directly over a thought bubble pauses only that lane's track while the other lane keeps flying (with the `Pause bubbles` toggle pausing both).

## Shared Contract

- `src/data/curatedGoodDeeds.ts`:
  - `CuratedGoodDeedBubble`: `{ id: string; deedType: GoodDeedCategory; comment: string; location: string }`
  - `CURATED_GOOD_DEEDS`: 40-item readonly array (Row 41 Bentleigh first, then Rows 2–40 verbatim)
  - `splitBubbleLanes(items)` -> `[laneA, laneB]` (alternating split: 20 & 20)
  - `stepSpotlightIndex(current, delta, total)` -> cyclic index

## Verification Commands

- `npm test`
- `npm run test:integ`
- `npm run lint`
- `npm run build`
- `npm run test:uat`
