---
name: f026-hand-drawn-ink-thought-bubbles
overview: Upgrade F-026 flying thought bubbles in GoodDeedBubblesSection to Option B (Hand-Drawn Organic Ink Cloud) with offset #FFF0C6 warm sunlight fill, double-stroke deep teal ink outline, golden sparkle, and sketch puff tail.
status: complete
approvedAt: 2026-12-29
branch: feat/f026-thought-bubbles-hand-drawn-ink
shipped: none
version: none
features:
  - F-026
bugs: []
todos:
  - id: component
    content: Upgrade renderBubble and scoped CSS in src/components/GoodDeedBubblesSection.tsx to Option B Hand-Drawn Organic Ink Cloud.
    status: done
  - id: unit-tests
    content: Update tests/unit/f-026-good-deed-bubbles.test.ts to assert Option B SVG markers.
    status: done
  - id: verify
    content: Run npm test, npm run test:integ, npm run lint, npm run build, and npm run test:uat.
    status: done
  - id: pr
    content: Commit, push feat/f026-thought-bubbles-hand-drawn-ink, and open PR targeting develop.
    status: done
isProject: false
---

# f026-hand-drawn-ink-thought-bubbles

## User story

As a Good Deed Day visitor, I want the flying thought bubbles in "Stories Behind the Lights" styled as hand-drawn organic ink clouds (Option B) with a warm sunlight offset fill, deep teal sketch stroke, golden sparkle, and sketch puff tail, so that the section feels heartfelt, human, and aligned with the handwritten logo identity while preserving full readability and accessibility.

## Acceptance criteria

1. Given `GoodDeedBubblesSection.tsx`, when rendered, then every thought bubble uses an inline SVG cloud backdrop (`gdd-thought-cloud-svg`, `preserveAspectRatio="none"`, `vector-effect="non-scaling-stroke"`) with an offset `#FFF0C6` warm fill, primary `#FFFFFF` body with `#073E48` stroke, and loose dashed secondary ink echo stroke.
2. Given each thought bubble, when rendered, then it displays a top-right golden 4-point sparkle SVG (`gdd-thought-sparkle`, `#F5AE13`) and a hand-drawn 3-puff sketch tail SVG inside `.gdd-thought-tail` (offset `#FFF0C6` shadow puff, white ink puffs, small golden dot).
3. Given existing F-026 behavior and contracts, when interacted with, then all `data-testid` attributes, ARIA attributes, opposite drift animations (`gddBubbleDriftLeft` / `gddBubbleDriftRight`), bubble-only hover pause (`.gdd-bubbles-track:has(.gdd-thought-bubble:hover)`), active spotlight highlight (`#F5AE13` stroke + golden drop-shadow), `prefers-reduced-motion` handling, and absence of `role="status"` and `.gdd-bubbles-stage:hover` remain preserved.
4. Given desktop (`1280x900`) and mobile (`390x844`) viewports, when rendered on `/` and `/light-up-australia`, then bubble width is `>= 280px`, quote font-size is `>= 15px`, sparkles and sketch tails do not clip inside `.gdd-bubbles-lane`, and horizontal page overflow is zero.
5. Given `npm test`, `npm run test:integ`, `npm run lint`, `npm run build`, and `npm run test:uat` run, then all pass with 0 errors.

## Shared Contract

- Preserves `src/data/curatedGoodDeeds.ts` unchanged.
- Preserves all public selectors in `src/components/GoodDeedBubblesSection.tsx`:
  - `data-testid="good-deed-bubbles-section"`, `good-deed-spotlight`, `good-deed-spotlight-counter`, `good-deed-bubbles-stage`, `good-deed-track-a`, `good-deed-track-b`, `good-deed-bubble`
  - Class hooks: `gdd-thought-bubble`, `gdd-thought-bubble-active`, `gdd-bubble-category`, `gdd-bubble-quote`, `gdd-bubble-location`, `gdd-thought-tail`
  - New Option B visual hooks: `gdd-thought-cloud-svg`, `gdd-thought-cloud-body`, `gdd-thought-sparkle`, `gdd-bubble-inner`

## Verification Commands

- `npm test`
- `npm run test:integ`
- `npm run lint`
- `npm run build`
- `npm run test:uat`
