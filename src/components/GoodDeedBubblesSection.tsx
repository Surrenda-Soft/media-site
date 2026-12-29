import { useMemo, useState, type CSSProperties } from 'react';
import {
  CURATED_GOOD_DEEDS,
  getBubbleMotionProfile,
  splitBubbleLanes,
  stepSpotlightIndex,
  type CuratedGoodDeedBubble,
} from '../data/curatedGoodDeeds';
import { ChevronLeftIcon, ChevronRightIcon, MapPinIcon } from './Icons';

export function GoodDeedBubblesSection() {
  const [selectedIndex, setSelectedIndex] = useState(0);
  const [isPaused, setIsPaused] = useState(false);
  const [motionSeed] = useState(() => Math.floor(Math.random() * 100000));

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
    const motion = getBubbleMotionProfile(item.id, copyIndex, motionSeed);
    const slotStyle = {
      animationDuration: `${motion.waveDurationSec}s`,
      animationDelay: `${motion.waveDelaySec}s`,
      '--gdd-wave-amp': `${motion.waveAmpPx}px`,
      '--gdd-wave-base': `${motion.baselineOffsetPx}px`,
      '--gdd-wave-tilt': `${motion.waveTiltDeg}deg`,
    } as CSSProperties;

    return (
      <div
        key={`${isDuplicate ? 'dup' : 'src'}-${item.id}`}
        className="gdd-bubble-slot"
        style={slotStyle}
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
          <svg
            className="gdd-thought-cloud-svg"
            viewBox="0 0 420 220"
            preserveAspectRatio="none"
            aria-hidden="true"
          >
            {/* Offset soft sunlight fill */}
            <path
              d="M48,194 Q10,186 16,132 Q6,68 44,36 Q78,8 144,18 Q214,4 282,18 Q350,8 378,38 Q414,68 404,130 Q412,186 368,194 Q306,208 244,194 Q180,210 122,194 Q80,206 48,194 Z"
              transform="translate(5, 6)"
              fill="#FFF0C6"
            />
            {/* Primary crisp white sketch body */}
            <path
              className="gdd-thought-cloud-body"
              d="M48,194 Q10,186 16,132 Q6,68 44,36 Q78,8 144,18 Q214,4 282,18 Q350,8 378,38 Q414,68 404,130 Q412,186 368,194 Q306,208 244,194 Q180,210 122,194 Q80,206 48,194 Z"
              fill="#FFFFFF"
              stroke="#073E48"
              strokeWidth="2"
              strokeLinejoin="round"
              vectorEffect="non-scaling-stroke"
            />
            {/* Secondary loose ink echo line */}
            <path
              d="M54,189 Q18,182 23,131 Q14,72 50,42 Q82,15 145,24 Q214,11 280,24 Q344,15 372,44 Q405,72 396,129 Q404,181 364,189 Q304,201 244,189 Q180,203 124,189"
              fill="none"
              stroke="#073E48"
              strokeOpacity="0.28"
              strokeWidth="1.2"
              strokeDasharray="6 4"
              vectorEffect="non-scaling-stroke"
            />
          </svg>
          <svg
            className="gdd-thought-sparkle"
            width="22"
            height="22"
            viewBox="0 0 24 24"
            fill="none"
            aria-hidden="true"
          >
            <path d="M12 2L14 9L21 11L14 13L12 20L10 13L3 11L10 9Z" fill="#F5AE13" />
          </svg>
          <span className="gdd-bubble-inner">
            <span className="gdd-bubble-category">{item.deedType}</span>
            <span className="gdd-bubble-quote">&ldquo;{item.comment}&rdquo;</span>
            <span className="gdd-bubble-location">
              <MapPinIcon size={16} color="#0D7A83" />
              <span>{item.location}</span>
            </span>
          </span>
          <span className="gdd-thought-tail" aria-hidden="true">
            <svg width="58" height="44" viewBox="0 0 58 44" fill="none">
              <ellipse cx="38" cy="10" rx="10" ry="8.5" fill="#FFF0C6" transform="translate(2, 2)" />
              <ellipse cx="38" cy="10" rx="10" ry="8.5" fill="#FFFFFF" stroke="#073E48" strokeWidth="1.8" />
              <ellipse cx="22" cy="24" rx="7" ry="6" fill="#FFFFFF" stroke="#073E48" strokeWidth="1.6" />
              <circle cx="10" cy="36" r="4" fill="#F5AE13" stroke="#073E48" strokeWidth="1.3" />
            </svg>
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
          padding: 3.75rem 0 5.25rem;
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
          gap: 3.5rem;
          padding-right: 3.5rem;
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
        .gdd-bubbles-paused .gdd-bubble-slot,
        .gdd-bubbles-track:has(.gdd-thought-bubble:hover) .gdd-thought-sparkle,
        .gdd-bubbles-track:has(.gdd-thought-bubble:focus-visible) .gdd-thought-sparkle,
        .gdd-bubbles-paused .gdd-thought-sparkle {
          animation-play-state: paused;
        }

        .gdd-bubble-slot {
          flex-shrink: 0;
          animation: gddBubbleWave 5.6s ease-in-out infinite;
          will-change: transform;
        }

        .gdd-thought-bubble {
          position: relative;
          width: clamp(370px, 38vw, 470px);
          padding: 2.35rem 3rem 2.25rem;
          background: transparent;
          border: none;
          box-shadow: none;
          display: flex;
          flex-direction: column;
          align-items: center;
          text-align: center;
          cursor: pointer;
          filter: drop-shadow(0 10px 22px rgba(7, 62, 72, 0.08));
          transition: transform 0.2s ease, filter 0.2s ease;
        }

        .gdd-thought-bubble:hover {
          transform: translateY(-4px);
          filter: drop-shadow(0 14px 28px rgba(7, 62, 72, 0.14));
        }

        .gdd-thought-bubble:focus-visible {
          outline: 3px solid var(--golden-sunshine);
          outline-offset: 6px;
          border-radius: 28px;
        }

        .gdd-thought-bubble-active {
          filter: drop-shadow(0 0 12px rgba(245, 174, 19, 0.5)) drop-shadow(0 14px 28px rgba(7, 62, 72, 0.14));
        }

        .gdd-thought-bubble-active .gdd-thought-cloud-body {
          stroke: var(--golden-sunshine);
          stroke-width: 2.5;
        }

        .gdd-thought-cloud-svg {
          position: absolute;
          inset: -16px -22px;
          width: calc(100% + 44px);
          height: calc(100% + 32px);
          pointer-events: none;
          z-index: 0;
        }

        .gdd-thought-sparkle {
          position: absolute;
          top: -20px;
          right: 12px;
          z-index: 2;
          pointer-events: none;
          animation: gddSparkleTwinkle 2.8s ease-in-out infinite;
        }

        .gdd-bubble-inner {
          position: relative;
          z-index: 1;
          display: flex;
          flex-direction: column;
          align-items: center;
          gap: 0.55rem;
          width: 100%;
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
          bottom: -44px;
          left: 56px;
          display: block;
          line-height: 0;
          pointer-events: none;
          z-index: 1;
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

        @keyframes gddBubbleWave {
          0% {
            transform: translateY(var(--gdd-wave-base, 0px)) rotate(calc(var(--gdd-wave-tilt, 1.2deg) * -0.6));
          }
          25% {
            transform: translateY(calc(var(--gdd-wave-base, 0px) - var(--gdd-wave-amp, 18px))) rotate(var(--gdd-wave-tilt, 1.2deg));
          }
          50% {
            transform: translateY(var(--gdd-wave-base, 0px)) rotate(calc(var(--gdd-wave-tilt, 1.2deg) * 0.4));
          }
          75% {
            transform: translateY(calc(var(--gdd-wave-base, 0px) + var(--gdd-wave-amp, 18px))) rotate(calc(var(--gdd-wave-tilt, 1.2deg) * -1));
          }
          100% {
            transform: translateY(var(--gdd-wave-base, 0px)) rotate(calc(var(--gdd-wave-tilt, 1.2deg) * -0.6));
          }
        }

        @keyframes gddBubbleWaveMobile {
          0% {
            transform: translateY(calc(var(--gdd-wave-base, 0px) * 0.55)) rotate(calc(var(--gdd-wave-tilt, 1.2deg) * -0.35));
          }
          25% {
            transform: translateY(calc((var(--gdd-wave-base, 0px) - var(--gdd-wave-amp, 18px)) * 0.55)) rotate(calc(var(--gdd-wave-tilt, 1.2deg) * 0.55));
          }
          50% {
            transform: translateY(calc(var(--gdd-wave-base, 0px) * 0.55)) rotate(calc(var(--gdd-wave-tilt, 1.2deg) * 0.25));
          }
          75% {
            transform: translateY(calc((var(--gdd-wave-base, 0px) + var(--gdd-wave-amp, 18px)) * 0.55)) rotate(calc(var(--gdd-wave-tilt, 1.2deg) * -0.55));
          }
          100% {
            transform: translateY(calc(var(--gdd-wave-base, 0px) * 0.55)) rotate(calc(var(--gdd-wave-tilt, 1.2deg) * -0.35));
          }
        }

        @keyframes gddSparkleTwinkle {
          0%, 100% {
            opacity: 0.6;
            transform: scale(1);
          }
          50% {
            opacity: 1;
            transform: scale(1.16);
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
          .gdd-bubble-slot {
            animation-name: gddBubbleWaveMobile;
          }
          .gdd-thought-bubble {
            width: min(84vw, 350px);
            padding: 2rem 2.35rem 1.9rem;
          }
          .gdd-thought-cloud-svg {
            inset: -12px -16px;
            width: calc(100% + 32px);
            height: calc(100% + 24px);
          }
        }

        @media (prefers-reduced-motion: reduce) {
          .gdd-bubbles-track,
          .gdd-bubble-slot,
          .gdd-thought-sparkle {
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
