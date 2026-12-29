---
name: f026-bubble-text-clearance-and-wave
overview: Reshape the Option B hand-drawn SVG thought cloud with generous padding and spacing so text and neighboring clouds never overlap, and add randomized organic wavey up-and-down motion per bubble.
status: complete
approvedAt: 2026-12-29
branch: fix/f026-bubble-text-clearance-and-wave
shipped: none
version: none
features:
  - F-026
bugs: []
todos:
  - id: motion-helper
    content: Add pure seeded getBubbleMotionProfile helper to src/data/curatedGoodDeeds.ts.
    status: done
  - id: cloud-and-wave
    content: Reshape SVG cloud path, enlarge text clearance padding and lane gap, and add randomized gddBubbleWave keyframes in src/components/GoodDeedBubblesSection.tsx.
    status: done
  - id: tests
    content: Extend unit and Playwright UAT tests to assert motion helper bounds/randomization, inner text clearance, non-overlapping adjacent clouds, and wave motion.
    status: done
  - id: verify
    content: Run npm test, npm run test:integ, npm run lint, npm run build, and npm run test:uat.
    status: done
isProject: false
---

# f026-bubble-text-clearance-and-wave

## User story

As a Good Deed Day visitor, I want every word inside the hand-drawn thought bubbles to sit cleanly inside the cloud outline without overlapping the border or neighboring bubbles, and I want the two opposing rows to float in a gentle, organically randomized wave, so that the section looks playful and stays effortless to read.

## Acceptance criteria

1. Given `GoodDeedBubblesSection.tsx`, when rendered on desktop (`1280x900`), then `.gdd-bubble-inner` for both short (`Bentleigh, VIC`) and long (`Blacktown, NSW`) bubbles sits strictly inside `.gdd-thought-cloud-svg` with comfortable clearance (`>= 38px` left/right, `>= 28px` top/bottom).
2. Given adjacent bubbles in Lane A, when rendered, then their `.gdd-thought-cloud-svg` bounding boxes do not overlap horizontally (`bubble0Svg.right <= bubble1Svg.left`).
3. Given `getBubbleMotionProfile(id, index, seed)` in `src/data/curatedGoodDeeds.ts`, when called, then it returns bounded deterministic values (`waveAmpPx` in `[14, 26]`, `baselineOffsetPx` in `[-10, 10]`, `waveDurationSec` in `[4.6, 7.4]`, `|waveTiltDeg|` in `[0.8, 2.0]`, `waveDelaySec` in `[-7.2, -0.2]`) that vary across consecutive bubbles and seeds while remaining identical for a bubble's marquee duplicate.
4. Given `.gdd-bubble-slot`, when rendered, then it uses `gddBubbleWave` (and gentler `gddBubbleWaveMobile` on `<= 640px`), pauses only the hovered/focused bubble's lane (or both on `Pause bubbles`), disables animations under `prefers-reduced-motion`, and causes zero horizontal page overflow on `390x844`.
5. Given `npm test`, `npm run test:integ`, `npm run lint`, `npm run build`, and `npm run test:uat` run, then all pass with 0 errors.

## Shared Contract

- `src/data/curatedGoodDeeds.ts`:
  - `BubbleMotionProfile`: `{ waveAmpPx: number; baselineOffsetPx: number; waveTiltDeg: number; waveDurationSec: number; waveDelaySec: number }`
  - `getBubbleMotionProfile(id: string, index: number, seed?: number): BubbleMotionProfile`
- `src/components/GoodDeedBubblesSection.tsx`:
  - SVG `viewBox="0 0 420 220"` outer/shadow and dashed echo paths kept strictly outside safe box `x ∈ [52, 368]`, `y ∈ [26, 190]`.
  - CSS variables on `.gdd-bubble-slot`: `--gdd-wave-amp`, `--gdd-wave-base`, `--gdd-wave-tilt`.

## Verification Commands

- `npm test`
- `npm run test:integ`
- `npm run lint`
- `npm run build`
- `npm run test:uat`
