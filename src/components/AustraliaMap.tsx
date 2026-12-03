import { useEffect, useState, type CSSProperties, type ReactNode } from 'react';
import { useCampaign } from '../context/CampaignContext';
import { AUSTRALIA_STATE_SHAPES, projectLatLng } from '../data/australiaMapPaths';
import { AUSTRALIAN_STATES } from '../data/australianLocations';

interface AustraliaMapProps {
  compact?: boolean;
  showStateSummary?: boolean;
  showRecentDeeds?: boolean;
  mapAction?: ReactNode;
}

export function AustraliaMap({
  compact = false,
  showStateSummary = false,
  showRecentDeeds = false,
  mapAction,
}: AustraliaMapProps) {
  const { store, aggregates, stats, recentDeeds, isLiveFirebase, recentlyIlluminatedId } = useCampaign();
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const selected = aggregates.find((a) => a.localityId === selectedId) ?? null;
  const selectedDeedTypes = selected
    ? Array.from(
        new Set(
          recentDeeds
            .filter((d) => d.localityId === selected.localityId)
            .map((d) => d.category)
        )
      )
    : [];

  useEffect(() => {
    if (!selected) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setSelectedId(null);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [selected]);

  return (
    <div style={styles.wrapper}>
      {/* Data Mode Indicator (prototype only) & Centered Map Hint */}
      <div
        style={{
          ...styles.topRow,
          justifyContent: isLiveFirebase ? 'center' : 'space-between',
        }}
      >
        {!isLiveFirebase &&
          (store.demoMode ? (
            <span className="badge badge-demo">
              Prototype Demonstration Data Active (Illustrative Only)
            </span>
          ) : (
            <span className="badge badge-live">
              Clean Session Mode — Genuine Session Submissions Only
            </span>
          ))}
        <span style={styles.hintText}>
          Select or hover any point of light to view community participation
        </span>
      </div>

      {/* SVG Map Container */}
      <div style={styles.mapFrame}>
        <svg
          viewBox="0 0 800 680"
          role="group"
          aria-label={`Interactive map of Australia showing ${stats.totalDeeds} self-reported good deeds across ${stats.communitiesIlluminated} communities and ${stats.statesParticipating} states and territories.`}
          style={{
            width: '100%',
            height: 'auto',
            maxHeight: compact ? 440 : 540,
            display: 'block',
          }}
        >
          <defs>
            <radialGradient id="gdd-glow-core" cx="50%" cy="50%" r="50%">
              <stop offset="0%" stopColor="#FFF6D6" stopOpacity="1" />
              <stop offset="35%" stopColor="#F5AE13" stopOpacity="0.88" />
              <stop offset="70%" stopColor="#F5AE13" stopOpacity="0.28" />
              <stop offset="100%" stopColor="#F5AE13" stopOpacity="0" />
            </radialGradient>
            <radialGradient id="gdd-ambient-ocean" cx="52%" cy="48%" r="55%">
              <stop offset="0%" stopColor="#0E3C48" stopOpacity="0.55" />
              <stop offset="100%" stopColor="#08252D" stopOpacity="0" />
            </radialGradient>
            <pattern id="gdd-grid" width="40" height="40" patternUnits="userSpaceOnUse">
              <path d="M 40 0 L 0 0 0 40" fill="none" stroke="rgba(255,255,255,0.035)" strokeWidth="1" />
            </pattern>
          </defs>

          {/* Background atmosphere */}
          <rect width="800" height="680" fill="#08252D" />
          <rect width="800" height="680" fill="url(#gdd-grid)" />
          <rect width="800" height="680" fill="url(#gdd-ambient-ocean)" />

          {/* State & Territory Silhouette (outer coastline stroke + unified fill) */}
          <g>
            {AUSTRALIA_STATE_SHAPES.map((stateShape) => (
              <path
                key={`${stateShape.code}-coast`}
                d={stateShape.path}
                fill="none"
                stroke="rgba(173, 214, 222, 0.55)"
                strokeWidth={2.4}
                strokeLinejoin="round"
              />
            ))}
            {AUSTRALIA_STATE_SHAPES.map((stateShape) => (
              <path
                key={stateShape.code}
                d={stateShape.path}
                fill="#133D47"
                stroke="rgba(173, 214, 222, 0.08)"
                strokeWidth={0.7}
                strokeLinejoin="round"
              >
                <title>{stateShape.name}</title>
              </path>
            ))}
          </g>

          {/* Golden Points of Light */}
          <g>
            {aggregates.map((agg) => {
              const { x, y } = projectLatLng(agg.lat, agg.lng);
              const intensity = Math.min(1, Math.log10(agg.count + 1) / 2);
              const outerRing = 14 + intensity * 18;
              const midRing = 7 + intensity * 8;
              const coreRadius = 2.6 + intensity * 2.2;
              const isNew = recentlyIlluminatedId === agg.localityId;
              const isSelected = selected?.localityId === agg.localityId;

              return (
                <g
                  key={agg.localityId}
                  transform={`translate(${x}, ${y})`}
                  style={{ cursor: 'pointer' }}
                  tabIndex={0}
                  role="button"
                  aria-label={`${agg.suburb}, ${agg.state} (${agg.postcode}): ${agg.count} self-reported good deeds`}
                  onMouseEnter={() => setSelectedId(agg.localityId)}
                  onFocus={() => setSelectedId(agg.localityId)}
                  onClick={() => setSelectedId(agg.localityId)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault();
                      setSelectedId(agg.localityId);
                    }
                  }}
                >
                  {/* Outer atmospheric ring */}
                  <circle r={outerRing} fill="rgba(245, 174, 19, 0.14)" />

                  {/* Mid golden halo */}
                  <circle r={midRing} fill="rgba(245, 174, 19, 0.34)" />

                  {/* Soft radial glow */}
                  <circle r={outerRing * 0.9} fill="url(#gdd-glow-core)" opacity="0.7" />

                  {/* Pulse ring for newly logged deed */}
                  {isNew && (
                    <circle
                      r={outerRing * 1.15}
                      fill="none"
                      stroke="#FFF0C6"
                      strokeWidth="2"
                      className="gdd-pulse-ring"
                    />
                  )}

                  {/* Selection ring */}
                  {isSelected && (
                    <circle
                      r={coreRadius + 6}
                      fill="none"
                      stroke="#FFFFFF"
                      strokeWidth="1.5"
                      strokeDasharray="3 2"
                    />
                  )}

                  {/* Bright inner star */}
                  <circle r={coreRadius} fill="#FFF6D6" />
                </g>
              );
            })}
          </g>
        </svg>

        {/* Empty State Overlay */}
        {aggregates.length === 0 && (
          <div style={styles.emptyOverlay}>
            <p style={{ margin: 0, fontWeight: 600, color: '#FFF0C6' }}>
              Be the first to place a point of light on the map.
            </p>
            <p style={{ margin: '0.25rem 0 0', fontSize: '0.9rem', color: 'rgba(255,255,255,0.78)' }}>
              Log a completed good deed below to illuminate your Australian community.
            </p>
          </div>
        )}

        {/* Selected Locality Tooltip */}
        {selected && (
          <div style={styles.tooltip} role="status" aria-live="polite">
            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.4rem' }}>
              <strong style={{ color: '#FFF0C6' }}>
                {selected.suburb}, {selected.state} {selected.postcode}
              </strong>
              {selectedDeedTypes.length > 0 ? (
                <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: '0.4rem' }}>
                  {selectedDeedTypes.map((cat) => (
                    <span key={cat} className="badge badge-demo">
                      {cat}
                    </span>
                  ))}
                  {selected.count > 1 && (
                    <span style={{ fontSize: '0.82rem', color: 'rgba(255,255,255,0.78)' }}>
                      · {selected.count} deeds
                    </span>
                  )}
                </div>
              ) : (
                <div style={{ fontSize: '0.88rem', color: 'rgba(255,255,255,0.88)' }}>
                  {selected.count} {selected.count === 1 ? 'good deed' : 'good deeds'}
                  {selected.isDemo ? ' (demo seed)' : ''}
                </div>
              )}
            </div>
            <button
              type="button"
              onClick={() => setSelectedId(null)}
              aria-label="Close locality details"
              style={styles.tooltipClose}
            >
              ×
            </button>
          </div>
        )}
      </div>

      {mapAction}

      {/* National Participation Counters */}
      <div style={styles.statsGrid}>
        <div style={styles.statCard}>
          <div style={styles.statBar} />
          <div style={styles.statValue}>{stats.totalDeeds.toLocaleString('en-AU')}</div>
          <div style={styles.statLabel}>Good deeds logged</div>
        </div>
        <div style={styles.statCard}>
          <div style={styles.statBar} />
          <div style={styles.statValue}>{stats.communitiesIlluminated.toLocaleString('en-AU')}</div>
          <div style={styles.statLabel}>Communities illuminated</div>
        </div>
        <div style={styles.statCard}>
          <div style={styles.statBar} />
          <div style={styles.statValue}>
            {stats.statesParticipating} / 8
          </div>
          <div style={styles.statLabel}>States & territories participating</div>
        </div>
      </div>

      <p style={styles.footnote}>
        Every good deed makes a difference. Figures represent self-reported good deeds logged on Good Deed Day
        {store.demoMode ? ' (including illustrative prototype demonstration data).' : '.'}
      </p>

      {/* Recent Good Deeds Feed (with Deed Type selected from pulldown) */}
      {showRecentDeeds && (
        <div style={styles.summaryBox}>
          <h3 style={{ color: '#FFF0C6', fontSize: '1.05rem', marginBottom: '0.75rem' }}>
            Recent Good Deeds Logged Across Australia
          </h3>
          {recentDeeds.length === 0 ? (
            <p style={{ margin: 0, fontSize: '0.92rem', color: 'rgba(255,255,255,0.78)' }}>
              No good deeds logged yet — be the first to log a good deed and light up your community.
            </p>
          ) : (
            <div style={styles.deedFeedGrid}>
              {recentDeeds.slice(0, compact ? 6 : 12).map((deed) => (
                <div key={deed.id} style={styles.deedFeedCard}>
                  <span className="badge badge-demo" style={{ width: 'fit-content' }}>
                    {deed.category}
                  </span>
                  <div style={{ fontWeight: 600, color: '#FFFFFF', fontSize: '0.95rem' }}>
                    {deed.suburb}, {deed.state} {deed.postcode}
                  </div>
                  <div style={{ fontSize: '0.8rem', color: 'rgba(255,255,255,0.68)' }}>
                    {deed.createdAt ? new Date(deed.createdAt).toLocaleDateString('en-AU', { day: 'numeric', month: 'short', year: 'numeric' }) : 'Just now'}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Accessible Text Summary by State & Territory (non-competitive) */}
      {showStateSummary && (
        <div style={styles.summaryBox}>
          <h3 style={{ color: '#FFF0C6', fontSize: '1.05rem', marginBottom: '0.75rem' }}>
            Accessible Participation Summary by State & Territory
          </h3>
          <div style={styles.stateSummaryGrid}>
            {AUSTRALIAN_STATES.map((st) => (
              <div key={st.code} style={styles.stateSummaryItem}>
                <span style={{ color: 'rgba(255,255,255,0.85)' }}>{st.name}</span>
                <strong style={{ color: '#F5AE13' }}>
                  {stats.stateBreakdown[st.code].toLocaleString('en-AU')}
                </strong>
              </div>
            ))}
          </div>
        </div>
      )}

      <style>{`
        @keyframes gddPulse {
          0% { transform: scale(0.8); opacity: 0.95; }
          70% { transform: scale(1.65); opacity: 0; }
          100% { transform: scale(1.65); opacity: 0; }
        }
        .gdd-pulse-ring {
          transform-box: fill-box;
          transform-origin: center;
          animation: gddPulse 2.2s ease-out infinite;
        }
      `}</style>
    </div>
  );
}

const styles: Record<string, CSSProperties> = {
  wrapper: {
    display: 'flex',
    flexDirection: 'column',
    gap: '1.25rem',
  },
  topRow: {
    display: 'flex',
    flexWrap: 'wrap',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: '0.75rem',
  },
  hintText: {
    fontSize: '0.875rem',
    color: 'rgba(255, 255, 255, 0.78)',
    textAlign: 'center',
  },
  mapFrame: {
    position: 'relative',
    borderRadius: 'var(--radius-lg)',
    overflow: 'hidden',
    border: '1px solid rgba(255, 255, 255, 0.14)',
    backgroundColor: '#08252D',
    boxShadow: '0 20px 50px rgba(0, 0, 0, 0.32)',
  },
  emptyOverlay: {
    position: 'absolute',
    inset: 0,
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'center',
    justifyContent: 'center',
    textAlign: 'center',
    padding: '1.5rem',
    background: 'rgba(8, 37, 45, 0.55)',
    pointerEvents: 'none',
  },
  tooltip: {
    position: 'absolute',
    bottom: '1rem',
    left: '1rem',
    right: '1rem',
    maxWidth: 420,
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: '1rem',
    padding: '0.75rem 1rem',
    borderRadius: 'var(--radius-md)',
    backgroundColor: 'rgba(7, 62, 72, 0.94)',
    border: '1px solid rgba(245, 174, 19, 0.45)',
    boxShadow: '0 10px 28px rgba(0,0,0,0.35)',
  },
  tooltipClose: {
    background: 'transparent',
    border: 'none',
    color: '#FFFFFF',
    fontSize: '1.25rem',
    lineHeight: 1,
    cursor: 'pointer',
    padding: '0.2rem 0.4rem',
  },
  statsGrid: {
    display: 'grid',
    gridTemplateColumns: 'repeat(auto-fit, minmax(190px, 1fr))',
    gap: '1rem',
    marginTop: '0.25rem',
  },
  statCard: {
    backgroundColor: 'rgba(255, 255, 255, 0.05)',
    border: '1px solid rgba(255, 255, 255, 0.12)',
    borderRadius: 'var(--radius-md)',
    padding: '1.15rem 1.25rem',
    textAlign: 'center',
  },
  statBar: {
    width: 28,
    height: 3,
    backgroundColor: 'var(--golden-sunshine)',
    margin: '0 auto 0.65rem',
    borderRadius: 2,
  },
  statValue: {
    fontFamily: 'var(--font-heading)',
    fontSize: '2rem',
    fontWeight: 700,
    color: 'var(--pure-white)',
    lineHeight: 1.1,
  },
  statLabel: {
    fontSize: '0.9375rem',
    color: 'rgba(255, 255, 255, 0.82)',
    marginTop: '0.35rem',
  },
  footnote: {
    textAlign: 'center',
    fontSize: '0.9rem',
    color: 'rgba(255, 255, 255, 0.78)',
    margin: 0,
  },
  summaryBox: {
    backgroundColor: 'rgba(255, 255, 255, 0.04)',
    border: '1px solid rgba(255, 255, 255, 0.12)',
    borderRadius: 'var(--radius-md)',
    padding: '1.25rem',
  },
  stateSummaryGrid: {
    display: 'grid',
    gridTemplateColumns: 'repeat(auto-fit, minmax(210px, 1fr))',
    gap: '0.65rem 1.5rem',
  },
  stateSummaryItem: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    fontSize: '0.9375rem',
    borderBottom: '1px solid rgba(255, 255, 255, 0.08)',
    paddingBottom: '0.35rem',
  },
  deedFeedGrid: {
    display: 'grid',
    gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))',
    gap: '0.75rem',
  },
  deedFeedCard: {
    display: 'flex',
    flexDirection: 'column',
    gap: '0.35rem',
    padding: '0.85rem 1rem',
    borderRadius: 'var(--radius-sm)',
    backgroundColor: 'rgba(255, 255, 255, 0.05)',
    border: '1px solid rgba(255, 255, 255, 0.1)',
  },
};
