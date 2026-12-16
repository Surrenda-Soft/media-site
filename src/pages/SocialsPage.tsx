import { useMemo, useState, type CSSProperties } from 'react';
import { FacebookPreviewCard } from '../components/FacebookPreviewCard';
import { DownloadIcon, ShareIcon } from '../components/Icons';
import { MediaSlideshowSection } from '../components/MediaSlideshowSection';
import { useCampaign } from '../context/CampaignContext';
import { trackEvent } from '../services/analytics';
import { normalizeHomeSlideshowImages, resolveHomeSlideshowHeading } from '../services/campaignRepository';
import {
  buildSocialShareLinks,
  DEFAULT_SOCIAL_CAPTION,
  getSocialSharePageUrl,
  renderSocialCardToPngDataUrl,
  SOCIAL_DESIGNS,
  SOCIAL_FORMATS,
  type SocialDesignId,
  type SocialFormatId,
} from '../services/socialsShare';

const DESIGN_LIST = Object.values(SOCIAL_DESIGNS);
const FORMAT_LIST = Object.values(SOCIAL_FORMATS);

export function SocialsPage() {
  const { store } = useCampaign();
  const [designId, setDesignId] = useState<SocialDesignId>('teal');
  const activeSlideshowImages = normalizeHomeSlideshowImages(store.settings.homeSlideshowImages);
  const hasSlideshow = Boolean(store.settings.showHomeSlideshow && activeSlideshowImages.length > 0);
  const slideshowHeading = resolveHomeSlideshowHeading(store.settings.homeSlideshowHeading);
  const [formatId, setFormatId] = useState<SocialFormatId>('square');
  const [copied, setCopied] = useState(false);
  const [downloading, setDownloading] = useState(false);
  const [downloadNote, setDownloadNote] = useState<string | null>(null);

  const design = SOCIAL_DESIGNS[designId];
  const format = SOCIAL_FORMATS[formatId];
  const sharePageUrl = getSocialSharePageUrl(designId);
  const platforms = useMemo(
    () => buildSocialShareLinks(DEFAULT_SOCIAL_CAPTION, sharePageUrl),
    [sharePageUrl]
  );

  const handleCopyCaption = async () => {
    try {
      await navigator.clipboard.writeText(DEFAULT_SOCIAL_CAPTION);
    } catch {
      // Fallback: still confirm copied state for user feedback in restricted contexts
    }
    setCopied(true);
    trackEvent('social_caption_copy');
    setTimeout(() => setCopied(false), 3000);
  };

  const handleDownloadImage = async () => {
    setDownloading(true);
    setDownloadNote(null);
    try {
      const dataUrl = await renderSocialCardToPngDataUrl(designId, formatId);
      const a = document.createElement('a');
      a.href = dataUrl;
      a.download = `good-deed-day-${designId}-${formatId}.png`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      trackEvent('social_card_download', { design: designId, format: formatId });
      setDownloadNote(`Downloaded ${format.name} (${design.name}).`);
    } catch {
      setDownloadNote('Unable to generate PNG image in this browser.');
    } finally {
      setDownloading(false);
    }
  };

  const handleNativeShareImage = async () => {
    try {
      const dataUrl = await renderSocialCardToPngDataUrl(designId, formatId);
      const blob = await (await fetch(dataUrl)).blob();
      const file = new File([blob], `good-deed-day-${designId}-${formatId}.png`, { type: 'image/png' });
      if (typeof navigator !== 'undefined' && typeof navigator.share === 'function' && navigator.canShare?.({ files: [file] })) {
        await navigator.share({
          files: [file],
          title: 'I did a good deed today — Good Deed Day',
          text: DEFAULT_SOCIAL_CAPTION,
        });
        trackEvent('social_platform_share', { platform: 'NativeShareFile' });
        return;
      }
    } catch {
      // User cancelled or file share unsupported; fall back to downloading PNG
    }
    await handleDownloadImage();
  };

  const tagFontSize = Math.max(12, Math.round(format.headPx * 0.45));

  return (
    <div>
      {/* Hero */}
      <section style={styles.hero}>
        <div className="container" style={styles.heroInner}>
          <p style={styles.heroEyebrow}>Be the Light. Do Good.</p>
          <h1 style={styles.heroTitle}>
            Done a good deed?
            <br />
            Let it shine.
          </h1>
          <p style={styles.heroLead}>
            Share the official Good Deed Day image on your socials, let your friends know you did a good deed, and
            inspire them to do one too.
          </p>
          <div style={styles.heroActions}>
            <a href="#studio" className="btn btn-primary btn-lg">
              Get my image
            </a>
            <span style={styles.hashtagPill}>#GoodDeedDay</span>
          </div>
        </div>
      </section>

      {/* Social Share Studio */}
      <section id="studio" className="section section-ivory">
        <div className="container" style={styles.studioLayout}>
          {/* Controls Column */}
          <div style={styles.controlsCol}>
            <div>
              <h2>Get your Good Deed image</h2>
              <p style={{ margin: 0, fontSize: '1.05rem' }}>
                Pick an image, choose where you&apos;re posting, and let everyone know.
              </p>
            </div>

            {/* Step 1: Choose an image */}
            <div style={styles.stepBlock}>
              <h3 style={styles.stepHeading}>
                <span style={styles.stepBadge}>1</span>
                Choose an image
              </h3>
              <div style={styles.designGrid}>
                {DESIGN_LIST.map((d) => {
                  const active = d.id === designId;
                  return (
                    <button
                      key={d.id}
                      type="button"
                      aria-pressed={active}
                      onClick={() => setDesignId(d.id)}
                      style={{
                        ...styles.designCard,
                        borderColor: active ? '#F5AE13' : '#EFE5CC',
                      }}
                    >
                      <span
                        style={{
                          ...styles.designThumb,
                          background: d.cssBackground,
                        }}
                      >
                        <img src={d.logo} alt="" style={{ width: '62%', height: 'auto', display: 'block' }} />
                      </span>
                      <span style={{ fontWeight: 700, fontSize: '0.95rem', color: 'var(--deep-teal)' }}>
                        {d.name}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Step 2: Where are you posting? */}
            <div style={styles.stepBlock}>
              <h3 style={styles.stepHeading}>
                <span style={styles.stepBadge}>2</span>
                Where are you posting?
              </h3>
              <div style={styles.formatRow}>
                {FORMAT_LIST.map((f) => {
                  const active = f.id === formatId;
                  return (
                    <button
                      key={f.id}
                      type="button"
                      aria-pressed={active}
                      onClick={() => setFormatId(f.id)}
                      style={active ? styles.formatBtnActive : styles.formatBtn}
                    >
                      {f.label}{' '}
                      <span style={{ opacity: active ? 0.8 : 1, color: active ? '#FFFFFF' : '#6B7A7E', fontWeight: 500 }}>
                        · {f.hint}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Step 3: Share it */}
            <div style={styles.stepBlock}>
              <h3 style={styles.stepHeading}>
                <span style={styles.stepBadge}>3</span>
                Share it
              </h3>
              <div style={styles.platformGrid}>
                {platforms.map((p) => (
                  <a
                    key={p.name}
                    href={p.href}
                    target="_blank"
                    rel="noopener noreferrer"
                    onClick={() => trackEvent('social_platform_share', { platform: p.name })}
                    style={styles.platformLink}
                  >
                    <span style={styles.platformDot} aria-hidden="true" />
                    {p.name}
                  </a>
                ))}
              </div>

              <div style={styles.actionButtons}>
                <button
                  type="button"
                  disabled={downloading}
                  onClick={handleDownloadImage}
                  className="btn btn-primary"
                  style={styles.actionBtn}
                >
                  <DownloadIcon size={18} />
                  {downloading ? 'Preparing PNG...' : 'Download image'}
                </button>
                <button
                  type="button"
                  onClick={handleCopyCaption}
                  className="btn btn-secondary"
                  style={styles.actionBtn}
                >
                  <ShareIcon size={18} />
                  {copied ? 'Caption copied' : 'Copy caption'}
                </button>
                {typeof navigator !== 'undefined' && typeof navigator.share === 'function' && (
                  <button
                    type="button"
                    onClick={handleNativeShareImage}
                    className="btn btn-secondary"
                    style={styles.actionBtn}
                  >
                    <ShareIcon size={18} />
                    Share image
                  </button>
                )}
              </div>

              {downloadNote && (
                <p role="status" style={{ margin: 0, fontSize: '0.9rem', fontWeight: 600, color: 'var(--deep-teal)' }}>
                  {downloadNote}
                </p>
              )}

              <div style={styles.captionBox}>
                <strong>Suggested caption:</strong> {DEFAULT_SOCIAL_CAPTION}
              </div>
              <span style={{ fontSize: '0.84rem', color: 'var(--slate-teal)' }}>
                Instagram and TikTok: download the image, then post it from the app and paste the caption.
              </span>
            </div>
          </div>

          {/* Live Preview Column */}
          <div style={styles.previewCol}>
            <div
              data-testid="social-preview-card"
              style={{
                ...styles.previewFrame,
                maxWidth: format.previewW,
                aspectRatio: `${format.previewW} / ${format.previewH}`,
                background: design.cssBackground,
              }}
            >
              <div
                style={{
                  ...styles.previewInner,
                  padding: format.padPx,
                  flexDirection: formatId === 'wide' ? 'row' : 'column',
                  gap: format.gapPx,
                }}
              >
                <img
                  src={design.logo}
                  alt="Good Deed Day, 14 December"
                  style={{ width: `${format.logoPct}%`, height: 'auto', display: 'block' }}
                />
                <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 10 }}>
                  <p
                    style={{
                      margin: 0,
                      maxWidth: '11ch',
                      fontFamily: 'var(--font-heading)',
                      fontWeight: 800,
                      lineHeight: 1.08,
                      fontSize: format.headPx,
                      color: design.ink,
                    }}
                  >
                    I did a good deed today
                  </p>
                  <span style={{ width: 64, height: 4, borderRadius: 4, backgroundColor: '#F5AE13' }} />
                  <p style={{ margin: 0, fontWeight: 700, fontSize: tagFontSize, color: design.sub }}>
                    #GoodDeedDay · gooddeed.day
                  </p>
                </div>
              </div>
            </div>
            <span style={{ fontSize: '0.88rem', color: 'var(--slate-teal)' }}>Preview · {format.name}</span>
          </div>
        </div>
      </section>

      {/* Facebook Page Preview Section */}
      <section className="section section-ivory" data-testid="socials-facebook-section" style={{ paddingTop: '3.5rem', paddingBottom: '3.5rem' }}>
        <div className="container">
          <div className="section-header" style={{ marginBottom: '2rem' }}>
            <span className="eyebrow">Official Community Page</span>
            <h2>Follow Good Deed Day on Facebook</h2>
            <p className="section-lead">
              Join our Facebook community for campaign updates, stories of kindness, and videos from across Australia.
            </p>
          </div>
          <div style={{ maxWidth: 860, margin: '0 auto' }}>
            <FacebookPreviewCard />
          </div>
        </div>
      </section>

      {/* Tips Section */}
      <section className="section section-white">
        <div className="container">
          <div className="grid-3">
            <div className="card-ivory">
              <h3>Use #GoodDeedDay</h3>
              <p style={{ margin: 0 }}>
                It&apos;s how we find your post and add it to the light spreading across the country.
              </p>
            </div>
            <div className="card-ivory">
              <h3>Say what you did</h3>
              <p style={{ margin: 0 }}>
                Add a line about your deed to the caption. A real story inspires others to act.
              </p>
            </div>
            <div className="card-ivory">
              <h3>Pass it on</h3>
              <p style={{ margin: 0 }}>
                Tag a friend and challenge them to do a good deed of their own.
              </p>
            </div>
          </div>
        </div>
      </section>

      {hasSlideshow && (
        <MediaSlideshowSection
          heading={slideshowHeading}
          images={activeSlideshowImages}
          intervalMs={store.settings.homeSlideshowIntervalMs}
          preventDownload={store.settings.homeSlideshowPreventDownload !== false}
          sectionClassName="section-ivory"
          sectionTestId="socials-slideshow-section"
        />
      )}
    </div>
  );
}

const styles: Record<string, CSSProperties> = {
  hero: {
    backgroundImage:
      "linear-gradient(180deg, rgba(7, 46, 54, 0.72) 0%, rgba(7, 46, 54, 0.85) 100%), url('/images/bondi-hero.jpg')",
    backgroundSize: 'cover',
    backgroundPosition: 'center',
    padding: '5.5rem 0 5rem',
    color: '#FFFFFF',
    textAlign: 'center',
  },
  heroInner: {
    maxWidth: 760,
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'center',
    gap: '1rem',
  },
  heroEyebrow: {
    margin: 0,
    fontFamily: 'var(--font-heading)',
    fontWeight: 700,
    fontSize: '1.15rem',
    letterSpacing: '0.04em',
    color: '#FFD25E',
  },
  heroTitle: {
    margin: 0,
    color: '#FFFFFF',
    fontSize: 'clamp(2.25rem, 5vw, 3.6rem)',
    lineHeight: 1.06,
    textShadow: '0 2px 12px rgba(0, 0, 0, 0.28)',
  },
  heroLead: {
    margin: 0,
    color: 'rgba(255, 255, 255, 0.92)',
    fontSize: '1.15rem',
    maxWidth: 600,
  },
  heroActions: {
    display: 'flex',
    flexWrap: 'wrap',
    gap: '0.75rem',
    justifyContent: 'center',
    marginTop: '0.5rem',
  },
  hashtagPill: {
    display: 'inline-flex',
    alignItems: 'center',
    padding: '0.85rem 1.4rem',
    borderRadius: '999px',
    backgroundColor: 'rgba(255, 255, 255, 0.16)',
    border: '1px solid rgba(255, 255, 255, 0.5)',
    color: '#FFFFFF',
    fontWeight: 700,
    fontSize: '1rem',
  },
  studioLayout: {
    display: 'flex',
    flexWrap: 'wrap',
    gap: '3rem',
    alignItems: 'flex-start',
  },
  controlsCol: {
    flex: '999 1 460px',
    minWidth: 0,
    display: 'flex',
    flexDirection: 'column',
    gap: '1.75rem',
  },
  stepBlock: {
    display: 'flex',
    flexDirection: 'column',
    gap: '0.75rem',
  },
  stepHeading: {
    margin: 0,
    fontSize: '1.05rem',
    color: 'var(--deep-teal)',
    display: 'flex',
    alignItems: 'center',
    gap: '0.6rem',
  },
  stepBadge: {
    display: 'inline-grid',
    placeItems: 'center',
    width: 28,
    height: 28,
    borderRadius: '50%',
    backgroundColor: 'var(--deep-teal)',
    color: '#FFFFFF',
    fontSize: '0.875rem',
    flexShrink: 0,
  },
  designGrid: {
    display: 'grid',
    gridTemplateColumns: 'repeat(3, minmax(0, 1fr))',
    gap: '0.75rem',
  },
  designCard: {
    display: 'flex',
    flexDirection: 'column',
    gap: '0.5rem',
    padding: '0.5rem 0.5rem 0.75rem',
    borderRadius: '16px',
    backgroundColor: 'var(--pure-white)',
    borderWidth: 3,
    borderStyle: 'solid',
    cursor: 'pointer',
    textAlign: 'center',
  },
  designThumb: {
    display: 'grid',
    placeItems: 'center',
    aspectRatio: '1 / 1',
    borderRadius: '10px',
  },
  formatRow: {
    display: 'flex',
    flexWrap: 'wrap',
    gap: '0.6rem',
  },
  formatBtn: {
    minHeight: 46,
    padding: '0.6rem 1.05rem',
    borderRadius: '12px',
    border: '2px solid #E2D6B8',
    backgroundColor: 'var(--pure-white)',
    color: 'var(--deep-teal)',
    fontFamily: 'var(--font-body)',
    fontWeight: 600,
    fontSize: '0.94rem',
    cursor: 'pointer',
  },
  formatBtnActive: {
    minHeight: 46,
    padding: '0.6rem 1.05rem',
    borderRadius: '12px',
    border: '2px solid var(--deep-teal)',
    backgroundColor: 'var(--deep-teal)',
    color: '#FFFFFF',
    fontFamily: 'var(--font-body)',
    fontWeight: 600,
    fontSize: '0.94rem',
    cursor: 'pointer',
  },
  platformGrid: {
    display: 'grid',
    gridTemplateColumns: 'repeat(3, minmax(0, 1fr))',
    gap: '0.6rem',
  },
  platformLink: {
    display: 'flex',
    alignItems: 'center',
    gap: '0.6rem',
    minHeight: 48,
    padding: '0.6rem 0.85rem',
    borderRadius: '12px',
    border: '2px solid #E2D6B8',
    backgroundColor: 'var(--pure-white)',
    textDecoration: 'none',
    color: 'var(--deep-teal)',
    fontWeight: 700,
    fontSize: '0.94rem',
  },
  platformDot: {
    width: 10,
    height: 10,
    borderRadius: '50%',
    backgroundColor: '#F5AE13',
    flexShrink: 0,
  },
  actionButtons: {
    display: 'flex',
    flexWrap: 'wrap',
    gap: '0.65rem',
  },
  actionBtn: {
    flex: '1 1 200px',
    minHeight: 48,
  },
  captionBox: {
    padding: '0.9rem 1rem',
    borderRadius: '12px',
    backgroundColor: '#FFF1CC',
    fontSize: '0.95rem',
    lineHeight: 1.5,
    color: '#3A2604',
  },
  previewCol: {
    flex: '1 1 420px',
    minWidth: 0,
    position: 'sticky',
    top: '6rem',
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'center',
    gap: '0.85rem',
  },
  previewFrame: {
    position: 'relative',
    overflow: 'hidden',
    borderRadius: '20px',
    boxShadow: '0 24px 48px -20px rgba(7, 62, 72, 0.45)',
    width: '100%',
  },
  previewInner: {
    position: 'absolute',
    inset: 0,
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    textAlign: 'center',
  },
};
