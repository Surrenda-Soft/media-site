import { useMemo, useState } from 'react';
import {
  CURATED_GOOD_DEEDS,
  splitBubbleLanes,
  stepSpotlightIndex,
  type CuratedGoodDeedBubble,
} from '../data/curatedGoodDeeds';
import { ChevronLeftIcon, ChevronRightIcon, MapPinIcon } from './Icons';

export function GoodDeedBubblesSection() {
  const [selectedIndex, setSelectedIndex] = useState(0);
  const [isPaused, setIsPaused] = useState(false);

  const [laneA, laneB] = useMemo(() => splitBubbleLanes(CURATED_GOOD_DEEDS), []);
  const total = CURATED_GOOD_DEEDS.length;
  const activeDeed = CURATED_GOOD_DEEDS[selectedIndex] ?? CURATED_GOOD_DEEDS[0];

  const selectById = (id: string) => {
    const idx = CURATED_GOOD_DEEDS.findIndex((item) => item.id === id);
    if (idx !== -1) {
      setSelectedIndex(idx);
    }
  };

  const renderBubble = (item: CuratedGoodDeedBubble, copyIndex: number, isDuplicate: boolean) => {
    const isSelected = item.id === activeDeed.id;
    const bobDelay = `${-((copyIndex * 1.3) % 7)}s`;

    return (
      <div
        key={`${isDuplicate ? 'dup' : 'src'}-${item.id}`}
        className="gdd-bubble-slot"
        style={{ animationDelay: bobDelay }}
        aria-hidden={isDuplicate ? 'true' : undefined}
      >
        <button
          type="button"
          className={`gdd-thought-bubble${isSelected ? ' gdd-thought-bubble-active' : ''}`}
          data-testid={isDuplicate ? undefined : 'good-deed-bubble'}
          aria-pressed={isDuplicate ? undefined : isSelected}
          tabIndex={isDuplicate ? -1 : 0}
          onClick={() => selectById(item.id)}
        >
          <span className="gdd-bubble-category">{item.deedType}</span>
          <span className="gdd-bubble-quote">&ldquo;{item.comment}&rdquo;</span>
          <span className="gdd-bubble-location">
            <MapPinIcon size={16} color="#0D7A83" />
            <span>{item.location}</span>
          </span>
          <span className="gdd-thought-tail" aria-hidden="true">
            <span className="gdd-thought-dot gdd-thought-dot-lg" />
            <span className="gdd-thought-dot gdd-thought-dot-md" />
            <span className="gdd-thought-dot gdd-thought-dot-sm" />
          </span>
        </button>
      </div>
    );
  };

  return (
    <section
      className="section gdd-bubbles-section"
      data-testid="good-deed-bubbles-section"
      aria-labelledby="good-deed-bubbles-heading"
    >
      <div className="container">
        <div className="section-header" style={{ marginBottom: '2rem' }}>
          <span className="eyebrow" style={{ color: '#0D7A83' }}>
            Voices of Goodness
          </span>
          <h2 id="good-deed-bubbles-heading">Stories Behind the Lights</h2>
          <p className="section-lead">
            Real acts of kindness shared by Australians across the nation. Hover over any thought bubble to pause it,
            or click to spotlight it above.
          </p>
        </div>

        {/* Featured Spotlight Quote (inspired by screenshot) */}
        <div className="gdd-spotlight-row">
          <button
            type="button"
            className="gdd-circle-arrow"
            aria-label="Previous good deed"
            onClick={() => setSelectedIndex((prev) => stepSpotlightIndex(prev, -1, total))}
          >
            <ChevronLeftIcon size={20} color="#073E48" />
          </button>

          <div className="gdd-spotlight-card" aria-live="polite" data-testid="good-deed-spotlight">
            <div className="gdd-spotlight-category">{activeDeed.deedType}</div>
            <blockquote className="gdd-spotlight-quote">&ldquo;{activeDeed.comment}&rdquo;</blockquote>
            <div className="gdd-spotlight-location">
              <MapPinIcon size={18} color="#0D7A83" />
              <span>{activeDeed.location}</span>
            </div>
          </div>

          <button
            type="button"
            className="gdd-circle-arrow"
            aria-label="Next good deed"
            onClick={() => setSelectedIndex((prev) => stepSpotlightIndex(prev, 1, total))}
          >
            <ChevronRightIcon size={20} color="#073E48" />
          </button>
        </div>

        <div className="gdd-spotlight-controls">
          <span className="gdd-spotlight-counter" data-testid="good-deed-spotlight-counter">
            {selectedIndex + 1} / {total}
          </span>
          <button
            type="button"
            className="gdd-pause-btn"
            aria-pressed={isPaused}
            onClick={() => setIsPaused((prev) => !prev)}
          >
            {isPaused ? 'Play bubbles' : 'Pause bubbles'}
          </button>
        </div>
      </div>

      {/* Full-Width Flying Thought Bubbles Sky */}
      <div
        className={`gdd-bubbles-stage${isPaused ? ' gdd-bubbles-paused' : ''}`}
        data-testid="good-deed-bubbles-stage"
      >
        <div className="gdd-bubbles-lane gdd-bubbles-lane-a">
          <div className="gdd-bubbles-track" data-testid="good-deed-track-a">
            <div className="gdd-bubbles-group">{laneA.map((item, idx) => renderBubble(item, idx, false))}</div>
            <div className="gdd-bubbles-group" aria-hidden="true">
              {laneA.map((item, idx) => renderBubble(item, idx, true))}
            </div>
          </div>
        </div>

        <div className="gdd-bubbles-lane gdd-bubbles-lane-b">
          <div className="gdd-bubbles-track gdd-bubbles-track-reverse" data-testid="good-deed-track-b">
            <div className="gdd-bubbles-group">{laneB.map((item, idx) => renderBubble(item, idx, false))}</div>
            <div className="gdd-bubbles-group" aria-hidden="true">
              {laneB.map((item, idx) => renderBubble(item, idx, true))}
            </div>
          </div>
        </div>
      </div>

      <style>{`
        .gdd-bubbles-section {
          background: linear-gradient(180deg, #F4FAF9 0%, #FFF9EE 100%);
          overflow: hidden;
          padding-bottom: 4.5rem;
        }

        .gdd-spotlight-row {
          display: grid;
          grid-template-columns: auto minmax(0, 1fr) auto;
          align-items: center;
          gap: 1.25rem;
          max-width: 960px;
          margin: 0 auto;
        }

        .gdd-spotlight-card {
          text-align: center;
          padding: 1.75rem 2rem;
          border-radius: 28px;
          background: rgba(255, 255, 255, 0.82);
          border: 1px solid rgba(13, 122, 131, 0.14);
          box-shadow: 0 12px 34px rgba(7, 62, 72, 0.07);
          min-height: 170px;
          display: flex;
          flex-direction: column;
          justify-content: center;
          align-items: center;
          gap: 0.75rem;
        }

        .gdd-spotlight-category {
          font-family: var(--font-heading);
          font-size: 0.85rem;
          font-weight: 700;
          letter-spacing: 0.1em;
          text-transform: uppercase;
          color: #0D7A83;
        }

        .gdd-spotlight-quote {
          margin: 0;
          font-family: var(--font-heading);
          font-size: clamp(1.2rem, 2.2vw, 1.75rem);
          font-weight: 600;
          line-height: 1.38;
          color: var(--deep-teal);
          max-width: 720px;
        }

        .gdd-spotlight-location {
          display: inline-flex;
          align-items: center;
          gap: 0.4rem;
          font-family: var(--font-body);
          font-size: 1rem;
          font-weight: 600;
          color: #0D7A83;
        }

        .gdd-circle-arrow {
          width: 44px;
          height: 44px;
          flex-shrink: 0;
          border-radius: 999px;
          border: 1px solid rgba(7, 62, 72, 0.18);
          background-color: #FFFFFF;
          box-shadow: 0 6px 16px rgba(7, 62, 72, 0.08);
          display: inline-flex;
          align-items: center;
          justify-content: center;
          cursor: pointer;
          transition: transform 0.18s ease, box-shadow 0.18s ease, border-color 0.18s ease;
        }

        .gdd-circle-arrow:hover {
          transform: translateY(-1px);
          border-color: #0D7A83;
          box-shadow: 0 8px 22px rgba(7, 62, 72, 0.14);
        }

        .gdd-spotlight-controls {
          display: flex;
          align-items: center;
          justify-content: center;
          gap: 1rem;
          margin-top: 1.15rem;
          margin-bottom: 2.25rem;
        }

        .gdd-spotlight-counter {
          font-family: var(--font-heading);
          font-size: 0.9rem;
          font-weight: 600;
          color: var(--slate-teal);
        }

        .gdd-pause-btn {
          font-family: var(--font-heading);
          font-size: 0.875rem;
          font-weight: 600;
          color: var(--deep-teal);
          background-color: #FFFFFF;
          border: 1px solid rgba(7, 62, 72, 0.22);
          border-radius: 999px;
          padding: 0.42rem 1rem;
          cursor: pointer;
          transition: background-color 0.18s ease, border-color 0.18s ease;
        }

        .gdd-pause-btn:hover {
          background-color: #F4FAF9;
          border-color: #0D7A83;
        }

        .gdd-bubbles-stage {
          width: 100%;
          overflow: hidden;
          display: flex;
          flex-direction: column;
          gap: 2.1rem;
          padding: 0.75rem 0 2.25rem;
          mask-image: linear-gradient(90deg, transparent 0%, #000 5%, #000 95%, transparent 100%);
          -webkit-mask-image: linear-gradient(90deg, transparent 0%, #000 5%, #000 95%, transparent 100%);
        }

        .gdd-bubbles-lane {
          width: 100%;
          overflow: hidden;
          padding: 0.4rem 0 1.85rem;
        }

        .gdd-bubbles-track {
          display: flex;
          align-items: flex-start;
          width: max-content;
          animation: gddBubbleDriftLeft 110s linear infinite;
          will-change: transform;
        }

        .gdd-bubbles-group {
          display: flex;
          align-items: flex-start;
          gap: 1.75rem;
          padding-right: 1.75rem;
        }

        .gdd-bubbles-track-reverse {
          animation-name: gddBubbleDriftRight;
          animation-duration: 124s;
        }

        .gdd-bubbles-track:has(.gdd-thought-bubble:hover),
        .gdd-bubbles-track:has(.gdd-thought-bubble:focus-visible),
        .gdd-bubbles-paused .gdd-bubbles-track,
        .gdd-bubbles-track:has(.gdd-thought-bubble:hover) .gdd-bubble-slot,
        .gdd-bubbles-track:has(.gdd-thought-bubble:focus-visible) .gdd-bubble-slot,
        .gdd-bubbles-paused .gdd-bubble-slot {
          animation-play-state: paused;
        }

        .gdd-bubble-slot {
          flex-shrink: 0;
          animation: gddBubbleBob 6.5s ease-in-out infinite;
        }

        .gdd-thought-bubble {
          position: relative;
          width: clamp(320px, 34vw, 430px);
          padding: 1.35rem 1.6rem;
          border-radius: 28px;
          background-color: #FFFFFF;
          border: 1.5px solid rgba(13, 122, 131, 0.16);
          box-shadow: 0 12px 30px rgba(7, 62, 72, 0.09);
          display: flex;
          flex-direction: column;
          align-items: center;
          text-align: center;
          gap: 0.65rem;
          cursor: pointer;
          transition: transform 0.2s ease, box-shadow 0.2s ease, border-color 0.2s ease;
        }

        .gdd-thought-bubble:hover {
          transform: translateY(-4px);
          border-color: rgba(13, 122, 131, 0.42);
          box-shadow: 0 16px 36px rgba(7, 62, 72, 0.14);
        }

        .gdd-thought-bubble-active {
          border-color: var(--golden-sunshine);
          box-shadow: 0 0 0 3px rgba(245, 174, 19, 0.28), 0 16px 36px rgba(7, 62, 72, 0.14);
        }

        .gdd-bubble-category {
          font-family: var(--font-heading);
          font-size: 0.8rem;
          font-weight: 700;
          letter-spacing: 0.09em;
          text-transform: uppercase;
          color: #0D7A83;
        }

        .gdd-bubble-quote {
          font-family: var(--font-body);
          font-size: 1.03rem;
          font-weight: 500;
          line-height: 1.52;
          color: var(--deep-teal);
          white-space: normal;
          word-break: break-word;
        }

        .gdd-bubble-location {
          display: inline-flex;
          align-items: center;
          gap: 0.35rem;
          font-family: var(--font-body);
          font-size: 0.94rem;
          font-weight: 600;
          color: #0D7A83;
        }

        .gdd-thought-tail {
          position: absolute;
          bottom: -24px;
          left: 34px;
          display: flex;
          flex-direction: column;
          align-items: center;
          gap: 3px;
          pointer-events: none;
        }

        .gdd-thought-dot {
          display: block;
          border-radius: 999px;
          background-color: #FFFFFF;
          border: 1.5px solid rgba(13, 122, 131, 0.18);
          box-shadow: 0 4px 10px rgba(7, 62, 72, 0.08);
        }

        .gdd-thought-dot-lg {
          width: 14px;
          height: 14px;
        }

        .gdd-thought-dot-md {
          width: 9px;
          height: 9px;
          margin-left: -14px;
        }

        .gdd-thought-dot-sm {
          width: 5px;
          height: 5px;
          margin-left: -24px;
        }

        @keyframes gddBubbleDriftLeft {
          0% {
            transform: translateX(0);
          }
          100% {
            transform: translateX(-50%);
          }
        }

        @keyframes gddBubbleDriftRight {
          0% {
            transform: translateX(-50%);
          }
          100% {
            transform: translateX(0);
          }
        }

        @keyframes gddBubbleBob {
          0%, 100% {
            transform: translateY(0);
          }
          50% {
            transform: translateY(-7px);
          }
        }

        @media (max-width: 640px) {
          .gdd-spotlight-row {
            display: flex;
            flex-wrap: wrap;
            justify-content: center;
            gap: 0.85rem 1.25rem;
          }
          .gdd-spotlight-card {
            order: -1;
            flex: 0 0 100%;
            padding: 1.35rem 1.25rem;
          }
          .gdd-thought-bubble {
            width: min(82vw, 340px);
            padding: 1.15rem 1.25rem;
          }
        }

        @media (prefers-reduced-motion: reduce) {
          .gdd-bubbles-track,
          .gdd-bubble-slot {
            animation: none;
          }
          .gdd-bubbles-lane {
            overflow-x: auto;
          }
        }
      `}</style>
    </section>
  );
}
