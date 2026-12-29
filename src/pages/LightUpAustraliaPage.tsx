import { useEffect, useMemo, useRef, useState, type CSSProperties, type FormEvent } from 'react';
import { AustraliaMap } from '../components/AustraliaMap';
import { GoodDeedBubblesSection } from '../components/GoodDeedBubblesSection';
import { CheckCircleIcon, MapPinIcon, ShareIcon, SparklesIcon } from '../components/Icons';
import { useCampaign } from '../context/CampaignContext';
import {
  AUSTRALIAN_STATES,
  loadFullAustralianLocations,
  searchLocations,
  type AustralianLocation,
  type AustralianState,
} from '../data/australianLocations';
import { GOOD_DEED_CATEGORIES, type GoodDeedCategory, type GoodDeedSubmission } from '../types/campaign';
import { trackEvent } from '../services/analytics';
import { containsProfanity, PROFANITY_ERROR_MESSAGE } from '../services/profanityFilter';

export function LightUpAustraliaPage() {
  const { store, isLiveFirebase, submitGoodDeed, setDemoMode, resetPrototypeData } = useCampaign();

  const [locationInput, setLocationInput] = useState('');
  const [selectedState, setSelectedState] = useState<AustralianState | ''>('');
  const [category, setCategory] = useState<GoodDeedCategory>('Kindness');
  const [description, setDescription] = useState('');
  const [honeypot, setHoneypot] = useState('');
  const [showSuggestions, setShowSuggestions] = useState(false);

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [confirmed, setConfirmed] = useState<GoodDeedSubmission | null>(null);
  const [isLogModalOpen, setIsLogModalOpen] = useState(false);
  const [shareNote, setShareNote] = useState<string | null>(null);
  const [locationsLoadedCount, setLocationsLoadedCount] = useState(0);
  const autocompleteRef = useRef<HTMLDivElement>(null);

  const openLogModal = () => {
    setError(null);
    setConfirmed(null);
    setIsLogModalOpen(true);
    trackEvent('deed_modal_open');
  };

  const closeLogModal = () => {
    setIsLogModalOpen(false);
    setShowSuggestions(false);
  };

  useEffect(() => {
    if (!isLogModalOpen) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const handleModalKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        if (showSuggestions) {
          setShowSuggestions(false);
        } else {
          setIsLogModalOpen(false);
        }
      }
    };
    window.addEventListener('keydown', handleModalKeyDown);

    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', handleModalKeyDown);
    };
  }, [isLogModalOpen, showSuggestions]);

  useEffect(() => {
    let cancelled = false;
    void loadFullAustralianLocations().then((count) => {
      if (!cancelled) {
        setLocationsLoadedCount(count);
      }
    });
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    if (!showSuggestions) return;
    const handleOutside = (e: MouseEvent | FocusEvent) => {
      if (autocompleteRef.current && !autocompleteRef.current.contains(e.target as Node)) {
        setShowSuggestions(false);
      }
    };
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setShowSuggestions(false);
      }
    };
    document.addEventListener('mousedown', handleOutside);
    document.addEventListener('focusin', handleOutside);
    window.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handleOutside);
      document.removeEventListener('focusin', handleOutside);
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [showSuggestions]);

  const suggestions = useMemo(
    () => {
      void locationsLoadedCount;
      return searchLocations(locationInput, selectedState);
    },
    [locationInput, selectedState, locationsLoadedCount]
  );

  const descriptionHasProfanity = useMemo(() => containsProfanity(description), [description]);

  const pickSuggestion = (loc: AustralianLocation) => {
    setLocationInput(`${loc.suburb} ${loc.postcode}`);
    setSelectedState(loc.state);
    setShowSuggestions(false);
    setError(null);
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    setSubmitting(true);

    const res = await submitGoodDeed({
      locationInput,
      state: selectedState,
      category,
      description,
      honeypot,
    });

    setSubmitting(false);

    if (!res.ok) {
      setError(res.error);
      return;
    }

    setConfirmed(res.submission);
    trackEvent('deed_logged', {
      state: res.submission.state,
      category: res.submission.category,
    });
    setLocationInput('');
    setSelectedState('');
    setDescription('');
  };

  const handleShareDeed = async () => {
    const text = `I just logged a good deed for Good Deed Day (14 December) and added a point of light in ${confirmed?.suburb ?? 'Australia'}! Be the Light. Do Good. #GoodDeedDay #LightUpAustralia`;
    if (navigator.share) {
      try {
        await navigator.share({ title: 'Light Up Australia — Good Deed Day', text, url: window.location.href });
        return;
      } catch {
        // Fall through
      }
    }
    try {
      await navigator.clipboard.writeText(`${text} ${window.location.origin}/light-up-australia`);
      setShareNote('Share message copied to clipboard.');
      setTimeout(() => setShareNote(null), 3500);
    } catch {
      setShareNote('Share #GoodDeedDay #LightUpAustralia');
    }
  };

  return (
    <div>
      {/* Flagship Midnight Teal Dashboard */}
      <section className="section section-midnight" style={{ paddingTop: '3rem', paddingBottom: '4rem' }}>
        <div className="container">
          <div className="section-header" style={{ marginBottom: '2rem' }}>
            <span className="eyebrow eyebrow-gold">Goodness Across Australia</span>
            <h1 style={{ color: '#FFFFFF' }}>Light Up Australia</h1>
            <p className="section-lead">
              Let the Light Grow Across Australia. Every good deed makes a difference.
            </p>
          </div>

          {/* Prototype Data Control Bar (hidden on live Firebase site) */}
          {!isLiveFirebase && (
            <div style={styles.demoBar}>
              <div style={{ fontSize: '0.9rem', color: 'rgba(255,255,255,0.88)' }}>
                <strong>Prototype Mode:</strong>{' '}
                {store.demoMode
                  ? 'Showing illustrative demonstration data + your logged deeds.'
                  : 'Clean Slate — showing only genuine deeds logged in this session.'}
              </div>
              <div style={styles.demoBarActions}>
                <button
                  type="button"
                  onClick={() => setDemoMode(!store.demoMode)}
                  className="btn btn-ghost-light btn-sm"
                >
                  {store.demoMode ? 'Switch to Clean Slate (0)' : 'Show Demo Seed Data'}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    resetPrototypeData();
                    setConfirmed(null);
                  }}
                  className="btn btn-ghost-light btn-sm"
                >
                  Reset Prototype
                </button>
              </div>
            </div>
          )}

          <AustraliaMap
            showStateSummary
            showRecentDeeds
            mapAction={
              <div style={styles.mapActionRow}>
                <button type="button" onClick={openLogModal} className="btn btn-primary btn-lg">
                  <SparklesIcon size={18} />
                  Log My Good Deed &amp; Light Up Australia
                </button>
              </div>
            }
          />
        </div>
      </section>

      {/* Flying Good Deed Thought Bubbles (F-026) */}
      <GoodDeedBubblesSection />

      {/* Good Deed Logging Modal */}
      {isLogModalOpen && (
        <div style={styles.modalBackdrop} onClick={closeLogModal}>
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="log-deed-modal-title"
            style={styles.modalPanel}
            onClick={(e) => e.stopPropagation()}
          >
            <button
              type="button"
              onClick={closeLogModal}
              aria-label="Close modal"
              style={styles.modalCloseBtn}
            >
              ×
            </button>
            {confirmed ? (
              <div style={styles.confirmCard} role="status" aria-live="polite">
                <CheckCircleIcon size={44} color="#073E48" />
                <h2 id="log-deed-modal-title" style={{ marginTop: '0.75rem' }}>
                  Thank you for being the light!
                </h2>
                <p style={{ fontSize: '1.125rem', fontWeight: 600, color: 'var(--deep-teal)' }}>
                  Your good deed has been logged for {confirmed.suburb}, {confirmed.state} ({confirmed.postcode}).
                </p>
                <p>
                  Together, we can let the light of goodness shine ever brighter across Australia.
                </p>
                <p style={{ fontWeight: 700, color: 'var(--deep-teal)' }}>
                  One good deed. One point of light.
                </p>

                <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'center', gap: '0.85rem', marginTop: '1.5rem' }}>
                  <button type="button" onClick={handleShareDeed} className="btn btn-secondary">
                    <ShareIcon size={18} />
                    Share Good Deed Day
                  </button>
                  <button
                    type="button"
                    onClick={() => setConfirmed(null)}
                    className="btn btn-secondary"
                  >
                    <SparklesIcon size={18} />
                    Log Another Good Deed
                  </button>
                  <button type="button" onClick={closeLogModal} className="btn btn-primary">
                    Close & View Map
                  </button>
                </div>
                {shareNote && (
                  <p style={{ marginTop: '0.75rem', fontSize: '0.9rem', color: 'var(--deep-teal)' }}>{shareNote}</p>
                )}
              </div>
            ) : (
              <div style={styles.formCard}>
                <div style={{ textAlign: 'center', marginBottom: '1.75rem', paddingRight: '1.5rem' }}>
                  <span className="eyebrow">Participate</span>
                  <h2 id="log-deed-modal-title">Be the Light. Log Your Good Deed.</h2>
                  <p style={{ margin: 0 }}>
                    Participation is free and requires no membership, login, or personal contact details.
                  </p>
                </div>

              <form onSubmit={handleSubmit} style={styles.form} noValidate>
                {/* Honeypot anti-bot field */}
                <div style={{ position: 'absolute', left: '-9999px' }} aria-hidden="true">
                  <label htmlFor="gdd-website-hp">Leave blank</label>
                  <input
                    id="gdd-website-hp"
                    type="text"
                    tabIndex={-1}
                    autoComplete="off"
                    value={honeypot}
                    onChange={(e) => setHoneypot(e.target.value)}
                  />
                </div>

                {/* Suburb or Postcode */}
                <div style={styles.fieldGroup}>
                  <label htmlFor="deed-location" style={styles.label}>
                    Australian suburb or postcode <span style={styles.req}>*</span>
                  </label>
                  <div ref={autocompleteRef} style={{ position: 'relative' }}>
                    <input
                      id="deed-location"
                      type="text"
                      required
                      role="combobox"
                      aria-expanded={showSuggestions && suggestions.length > 0}
                      aria-autocomplete="list"
                      aria-controls="location-suggestions"
                      placeholder="e.g. Bondi Beach 2026, Melbourne 3000, Perth 6000"
                      value={locationInput}
                      onFocus={() => setShowSuggestions(true)}
                      onChange={(e) => {
                        setLocationInput(e.target.value);
                        setShowSuggestions(true);
                      }}
                      style={styles.input}
                      autoComplete="off"
                    />
                    {showSuggestions && suggestions.length > 0 && (
                      <ul
                        id="location-suggestions"
                        style={styles.suggestionsList}
                        role="listbox"
                        aria-label="Australian localities"
                      >
                        {suggestions.map((loc) => (
                          <li key={loc.id}>
                            <button
                              type="button"
                              onClick={() => pickSuggestion(loc)}
                              style={styles.suggestionBtn}
                            >
                              <MapPinIcon size={15} color="#F5AE13" />
                              <span>
                                <strong>{loc.suburb}</strong>, {loc.state} {loc.postcode}
                              </span>
                            </button>
                          </li>
                        ))}
                      </ul>
                    )}
                  </div>
                  <span style={styles.helper}>
                    Only approximate suburb/postcode area is displayed on the public map — never street addresses.
                  </span>
                </div>

                {/* State or Territory */}
                <div style={styles.fieldGroup}>
                  <label htmlFor="deed-state" style={styles.label}>
                    State or territory (optional unless disambiguating)
                  </label>
                  <select
                    id="deed-state"
                    value={selectedState}
                    onChange={(e) => setSelectedState(e.target.value as AustralianState | '')}
                    style={styles.input}
                  >
                    <option value="">Auto-detect from suburb/postcode</option>
                    {AUSTRALIAN_STATES.map((st) => (
                      <option key={st.code} value={st.code}>
                        {st.name} ({st.code})
                      </option>
                    ))}
                  </select>
                </div>

                {/* Good Deed Category */}
                <div style={styles.fieldGroup}>
                  <label htmlFor="deed-category" style={styles.label}>
                    Type of completed good deed <span style={styles.req}>*</span>
                  </label>
                  <select
                    id="deed-category"
                    value={category}
                    onChange={(e) => setCategory(e.target.value as GoodDeedCategory)}
                    style={styles.input}
                    required
                  >
                    {GOOD_DEED_CATEGORIES.map((cat) => (
                      <option key={cat} value={cat}>
                        {cat}
                      </option>
                    ))}
                  </select>
                </div>

                {/* Optional Description */}
                <div style={styles.fieldGroup}>
                  <label htmlFor="deed-desc" style={styles.label}>
                    Tell us about your good deed (optional)
                  </label>
                  <textarea
                    id="deed-desc"
                    rows={3}
                    maxLength={280}
                    placeholder="Optional short note. Please do not include names, phone numbers, or identifying personal information."
                    value={description}
                    onChange={(e) => setDescription(e.target.value)}
                    style={styles.textarea}
                  />
                  <div style={{ display: 'flex', justifyContent: 'space-between', gap: '0.75rem', alignItems: 'baseline' }}>
                    <span style={styles.helper}>
                      Privacy safeguard: optional notes are private for campaign review and are never shown publicly on the map.
                    </span>
                    <span style={{ ...styles.helper, flexShrink: 0 }}>{description.length} / 280</span>
                  </div>
                  {descriptionHasProfanity && (
                    <div role="alert" style={styles.errorBox}>
                      {PROFANITY_ERROR_MESSAGE}
                    </div>
                  )}
                </div>

                {error && (
                  <div role="alert" style={styles.errorBox}>
                    {error}
                  </div>
                )}

                <button
                  type="submit"
                  disabled={submitting || descriptionHasProfanity}
                  className="btn btn-primary btn-lg"
                  style={{ width: '100%' }}
                >
                  {submitting ? 'Logging Your Good Deed...' : 'Log My Good Deed & Light Up Australia'}
                </button>

                <p style={{ textAlign: 'center', fontSize: '0.9rem', margin: 0 }}>
                  No membership or login required.
                </p>
              </form>
            </div>
          )}
        </div>
      </div>
      )}

      {/* Soft Sunlight Footer Banner */}
      <section className="section-sunlight" style={{ padding: '2.75rem 0', textAlign: 'center' }}>
        <div className="container-narrow">
          <h2 style={{ marginBottom: '0.35rem' }}>One Good Deed. One Point of Light.</h2>
          <p style={{ margin: 0, fontSize: '1.1rem' }}>
            Collective good deeds can change a city and a nation.
          </p>
        </div>
      </section>
    </div>
  );
}

const styles: Record<string, CSSProperties> = {
  demoBar: {
    display: 'flex',
    flexWrap: 'wrap',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: '0.75rem',
    padding: '0.85rem 1.1rem',
    borderRadius: 'var(--radius-md)',
    backgroundColor: 'rgba(255, 255, 255, 0.06)',
    border: '1px solid rgba(255, 255, 255, 0.14)',
    marginBottom: '1.5rem',
  },
  demoBarActions: {
    display: 'flex',
    flexWrap: 'wrap',
    gap: '0.5rem',
  },
  mapActionRow: {
    display: 'flex',
    justifyContent: 'center',
    margin: '1.5rem 0 0.25rem',
  },
  modalBackdrop: {
    position: 'fixed',
    inset: 0,
    zIndex: 1000,
    backgroundColor: 'rgba(7, 30, 36, 0.78)',
    backdropFilter: 'blur(4px)',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    padding: '1.25rem',
    overflowY: 'auto',
  },
  modalPanel: {
    position: 'relative',
    width: '100%',
    maxWidth: 640,
    maxHeight: '90vh',
    overflowY: 'auto',
    backgroundColor: 'var(--pure-white)',
    borderRadius: 'var(--radius-lg)',
    boxShadow: '0 24px 60px rgba(0, 0, 0, 0.35)',
  },
  modalCloseBtn: {
    position: 'absolute',
    top: '0.9rem',
    right: '0.9rem',
    width: 36,
    height: 36,
    borderRadius: '999px',
    border: '1px solid var(--border-subtle)',
    backgroundColor: 'var(--pure-white)',
    color: 'var(--deep-teal)',
    fontSize: '1.35rem',
    lineHeight: 1,
    cursor: 'pointer',
    display: 'inline-flex',
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: 2,
  },
  formCard: {
    padding: '2rem',
  },
  confirmCard: {
    textAlign: 'center',
    padding: '2.75rem 1.75rem',
    backgroundColor: 'var(--warm-ivory)',
    borderRadius: 'var(--radius-lg)',
  },
  form: {
    display: 'flex',
    flexDirection: 'column',
    gap: '1.25rem',
  },
  fieldGroup: {
    display: 'flex',
    flexDirection: 'column',
    gap: '0.4rem',
  },
  label: {
    fontFamily: 'var(--font-heading)',
    fontWeight: 600,
    fontSize: '0.975rem',
    color: 'var(--deep-teal)',
  },
  req: {
    color: '#B45309',
  },
  input: {
    width: '100%',
    padding: '0.8rem 0.95rem',
    borderRadius: 'var(--radius-sm)',
    border: '1px solid var(--border-strong)',
    fontSize: '1rem',
    fontFamily: 'var(--font-body)',
    color: 'var(--deep-teal)',
    backgroundColor: 'var(--pure-white)',
  },
  textarea: {
    width: '100%',
    padding: '0.8rem 0.95rem',
    borderRadius: 'var(--radius-sm)',
    border: '1px solid var(--border-strong)',
    fontSize: '1rem',
    fontFamily: 'var(--font-body)',
    color: 'var(--deep-teal)',
    backgroundColor: 'var(--pure-white)',
    resize: 'vertical',
  },
  helper: {
    fontSize: '0.84rem',
    color: 'var(--slate-teal)',
  },
  suggestionsList: {
    position: 'absolute',
    top: '100%',
    left: 0,
    right: 0,
    zIndex: 40,
    listStyle: 'none',
    margin: '0.25rem 0 0',
    padding: '0.35rem',
    backgroundColor: 'var(--pure-white)',
    border: '1px solid var(--border-strong)',
    borderRadius: 'var(--radius-sm)',
    boxShadow: 'var(--shadow-md)',
    maxHeight: 240,
    overflowY: 'auto',
  },
  suggestionBtn: {
    width: '100%',
    display: 'flex',
    alignItems: 'center',
    gap: '0.5rem',
    padding: '0.55rem 0.7rem',
    background: 'transparent',
    border: 'none',
    borderRadius: '6px',
    cursor: 'pointer',
    textAlign: 'left',
    fontSize: '0.95rem',
    color: 'var(--deep-teal)',
  },
  errorBox: {
    padding: '0.8rem 1rem',
    borderRadius: 'var(--radius-sm)',
    backgroundColor: '#FEF2F2',
    border: '1px solid #FECACA',
    color: '#991B1B',
    fontSize: '0.95rem',
  },
};
