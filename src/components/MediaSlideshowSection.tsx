import { useCallback, useEffect, useRef, useState, type CSSProperties } from 'react';
import { ArrowRightIcon } from './Icons';
import { DEFAULT_HOME_SLIDESHOW_INTERVAL_MS } from '../services/campaignRepository';
import type { SlideshowImageItem } from '../types/campaign';

interface MediaSlideshowSectionProps {
  heading: string;
  images: SlideshowImageItem[];
  intervalMs?: number;
  preventDownload?: boolean;
  sectionClassName?: 'section-ivory' | 'section-white';
  sectionTestId?: string;
}

/**
 * Cyclic right-to-left homepage image slideshow with layered download deterrence.
 * Uses a cloned first slide at the end of the track so wrapping from the last slide
 * to the first continues sliding smoothly right-to-left without rewinding.
 */
export function MediaSlideshowSection({
  heading,
  images,
  intervalMs = DEFAULT_HOME_SLIDESHOW_INTERVAL_MS,
  preventDownload = true,
  sectionClassName = 'section-ivory',
  sectionTestId = 'home-slideshow-section',
}: MediaSlideshowSectionProps) {
  const total = images.length;
  const [trackIndex, setTrackIndex] = useState(0);
  const [transitionEnabled, setTransitionEnabled] = useState(true);
  const [paused, setPaused] = useState(false);
  const [reducedMotion, setReducedMotion] = useState(() =>
    typeof window !== 'undefined' && typeof window.matchMedia === 'function'
      ? window.matchMedia('(prefers-reduced-motion: reduce)').matches
      : false
  );
  const resetTimerRef = useRef<number | null>(null);

  useEffect(() => {
    if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') return;
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    const handler = (e: MediaQueryListEvent) => setReducedMotion(e.matches);
    mq.addEventListener('change', handler);
    return () => mq.removeEventListener('change', handler);
  }, []);

  useEffect(() => {
    return () => {
      if (resetTimerRef.current !== null) {
        window.clearTimeout(resetTimerRef.current);
      }
    };
  }, []);

  const activeIndex = total > 0 ? trackIndex % total : 0;

  const goNext = useCallback(() => {
    if (total <= 1) return;
    setTransitionEnabled(true);
    setTrackIndex((prev) => {
      const next = prev + 1;
      if (next >= total) {
        if (resetTimerRef.current !== null) {
          window.clearTimeout(resetTimerRef.current);
        }
        resetTimerRef.current = window.setTimeout(() => {
          setTransitionEnabled(false);
          setTrackIndex(0);
        }, 520);
        return total;
      }
      return next;
    });
  }, [total]);

  const goPrev = useCallback(() => {
    if (total <= 1) return;
    if (resetTimerRef.current !== null) {
      window.clearTimeout(resetTimerRef.current);
      resetTimerRef.current = null;
    }
    setTransitionEnabled(true);
    setTrackIndex((prev) => (prev <= 0 ? total - 1 : prev - 1));
  }, [total]);

  const goToSlide = useCallback(
    (idx: number) => {
      if (total <= 0) return;
      if (resetTimerRef.current !== null) {
        window.clearTimeout(resetTimerRef.current);
        resetTimerRef.current = null;
      }
      setTransitionEnabled(true);
      setTrackIndex(idx % total);
    },
    [total]
  );

  useEffect(() => {
    if (total <= 1 || paused || reducedMotion) return;
    const safeInterval = Math.max(1000, intervalMs);
    const id = window.setInterval(goNext, safeInterval);
    return () => window.clearInterval(id);
  }, [total, paused, reducedMotion, intervalMs, goNext]);

  if (total === 0) return null;

  const slidesToRender = total > 1 ? [...images, { ...images[0], id: `${images[0].id}-clone` }] : images;
  const blockContextMenu = (e: { preventDefault: () => void }) => {
    if (preventDownload) {
      e.preventDefault();
    }
  };

  return (
    <section
      className={`section ${sectionClassName}`}
      data-testid={sectionTestId}
      style={{ paddingTop: '4rem', paddingBottom: '4rem' }}
    >
      <div className="container">
        <div className="section-header" style={{ marginBottom: '2rem' }}>
          <span className="eyebrow">Community Gallery · Highlights</span>
          <h2 data-testid="home-slideshow-heading">{heading}</h2>
        </div>

        <div
          style={styles.viewport}
          onMouseEnter={() => setPaused(true)}
          onMouseLeave={() => setPaused(false)}
          onFocusCapture={() => setPaused(true)}
          onBlurCapture={() => setPaused(false)}
          onContextMenu={blockContextMenu}
          role="region"
          aria-roledescription="carousel"
          aria-label={heading}
        >
          <div
            data-testid="slideshow-track"
            data-active-index={activeIndex}
            style={{
              ...styles.track,
              transform: `translateX(-${trackIndex * 100}%)`,
              transition: transitionEnabled && !reducedMotion ? 'transform 500ms ease-in-out' : 'none',
            }}
          >
            {slidesToRender.map((slide, idx) => (
              <div key={`${slide.id}-${idx}`} style={styles.slide}>
                <img
                  src={slide.url}
                  alt={slide.alt || 'Good Deed Day community photo'}
                  draggable={!preventDownload}
                  onContextMenu={blockContextMenu}
                  onDragStart={(e) => {
                    if (preventDownload) e.preventDefault();
                  }}
                  style={{
                    ...styles.image,
                    ...(preventDownload ? styles.protectedImage : undefined),
                  }}
                />
              </div>
            ))}
          </div>

          {preventDownload && (
            <div
              data-testid="slideshow-shield"
              aria-hidden="true"
              onContextMenu={blockContextMenu}
              onDragStart={(e) => e.preventDefault()}
              style={styles.shield}
            />
          )}

          {total > 1 && (
            <>
              <button
                type="button"
                aria-label="Previous slide"
                onClick={goPrev}
                style={{ ...styles.navBtn, left: '0.85rem' }}
              >
                <span style={{ display: 'inline-flex', transform: 'rotate(180deg)' }}>
                  <ArrowRightIcon size={18} />
                </span>
              </button>
              <button
                type="button"
                aria-label="Next slide"
                onClick={goNext}
                style={{ ...styles.navBtn, right: '0.85rem' }}
              >
                <ArrowRightIcon size={18} />
              </button>
            </>
          )}
        </div>

        {total > 1 && (
          <div style={styles.dotsRow} role="tablist" aria-label="Slideshow navigation">
            {images.map((slide, idx) => {
              const isActive = idx === activeIndex;
              return (
                <button
                  key={slide.id}
                  type="button"
                  role="tab"
                  aria-selected={isActive}
                  aria-label={`Go to slide ${idx + 1}`}
                  data-testid={`slideshow-dot-${idx}`}
                  onClick={() => goToSlide(idx)}
                  style={isActive ? styles.dotActive : styles.dot}
                />
              );
            })}
          </div>
        )}
      </div>
    </section>
  );
}

const styles: Record<string, CSSProperties> = {
  viewport: {
    position: 'relative',
    maxWidth: 960,
    margin: '0 auto',
    borderRadius: 'var(--radius-lg)',
    overflow: 'hidden',
    backgroundColor: '#073E48',
    boxShadow: 'var(--shadow-lg)',
    aspectRatio: '16 / 9',
  },
  track: {
    display: 'flex',
    width: '100%',
    height: '100%',
  },
  slide: {
    flex: '0 0 100%',
    width: '100%',
    height: '100%',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#073E48',
  },
  image: {
    width: '100%',
    height: '100%',
    objectFit: 'cover',
    display: 'block',
  },
  protectedImage: {
    userSelect: 'none',
    WebkitUserSelect: 'none',
    WebkitTouchCallout: 'none',
    pointerEvents: 'none',
  } as CSSProperties,
  shield: {
    position: 'absolute',
    inset: 0,
    zIndex: 2,
    backgroundColor: 'transparent',
    userSelect: 'none',
    WebkitUserSelect: 'none',
    WebkitTouchCallout: 'none',
  } as CSSProperties,
  navBtn: {
    position: 'absolute',
    top: '50%',
    transform: 'translateY(-50%)',
    zIndex: 3,
    width: 40,
    height: 40,
    borderRadius: '50%',
    border: '1px solid rgba(255, 255, 255, 0.35)',
    backgroundColor: 'rgba(7, 62, 72, 0.72)',
    color: '#FFFFFF',
    display: 'inline-flex',
    alignItems: 'center',
    justifyContent: 'center',
    cursor: 'pointer',
  },
  dotsRow: {
    display: 'flex',
    justifyContent: 'center',
    alignItems: 'center',
    gap: '0.5rem',
    marginTop: '1.15rem',
  },
  dot: {
    width: 10,
    height: 10,
    borderRadius: '50%',
    border: 'none',
    padding: 0,
    backgroundColor: 'rgba(7, 62, 72, 0.25)',
    cursor: 'pointer',
  },
  dotActive: {
    width: 24,
    height: 10,
    borderRadius: 999,
    border: 'none',
    padding: 0,
    backgroundColor: 'var(--deep-teal)',
    cursor: 'pointer',
  },
};

export default MediaSlideshowSection;
