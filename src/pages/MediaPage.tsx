import { useEffect, useState, type CSSProperties } from 'react';
import {
  CalendarIcon,
  DownloadIcon,
  FileTextIcon,
  MailIcon,
  MapPinIcon,
  NewspaperIcon,
  ShareIcon,
  VideoIcon,
} from '../components/Icons';
import { MediaSlideshowSection } from '../components/MediaSlideshowSection';
import { useCampaign } from '../context/CampaignContext';
import { useRouter } from '../router';
import { trackEvent } from '../services/analytics';
import {
  getVisibleMediaCoverage,
  getVisibleMediaReleases,
  isSafeHttpUrl,
  normalizeHomeSlideshowImages,
  normalizeMediaPageVideos,
  resolveHomeSlideshowHeading,
  resolveMediaPageBottomBgs,
  resolveMediaPageVideosHeading,
} from '../services/campaignRepository';
import { getVideoThumbnailUrl, isPortraitVideoUrl, toEmbedVideoUrl } from '../services/mediaUpload';
import type { MediaRelease } from '../types/campaign';

export function MediaPage() {
  const { store } = useCampaign();
  const { navigate } = useRouter();
  const [activeRelease, setActiveRelease] = useState<MediaRelease | null>(null);
  const [coverageFilter, setCoverageFilter] = useState<string>('All');
  const [shareNote, setShareNote] = useState<string | null>(null);
  const [failedThumbs, setFailedThumbs] = useState<Record<string, boolean>>({});
  const activeSlideshowImages = normalizeHomeSlideshowImages(store.settings.homeSlideshowImages);
  const hasSlideshow = Boolean(store.settings.showHomeSlideshow && activeSlideshowImages.length > 0);
  const slideshowHeading = resolveHomeSlideshowHeading(store.settings.homeSlideshowHeading);
  const activeMediaVideos = normalizeMediaPageVideos(store.settings.mediaPageVideos)
    .map((item, index) => ({
      index,
      embedUrl: toEmbedVideoUrl(item.url),
      isPortrait: isPortraitVideoUrl(item.url),
      caption: (item.caption ?? '').trim(),
    }))
    .filter((item): item is { index: number; embedUrl: string; isPortrait: boolean; caption: string } =>
      Boolean(item.embedUrl)
    );
  const hasMediaVideos = activeMediaVideos.length > 0;
  const mediaVideosHeading = resolveMediaPageVideosHeading(store.settings.mediaPageVideosHeading);
  const { videosBg, slideshowBg } = resolveMediaPageBottomBgs(hasMediaVideos);

  useEffect(() => {
    if (!activeRelease) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setActiveRelease(null);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [activeRelease]);

  const releases = getVisibleMediaReleases(store.mediaReleases);
  const publishedCoverage = getVisibleMediaCoverage(store.mediaCoverage, 'All');
  const filteredCoverage = getVisibleMediaCoverage(store.mediaCoverage, coverageFilter);

  const isSafeReleasePdfUrl = (url?: string): url is string =>
    Boolean(url && (isSafeHttpUrl(url) || url.startsWith('data:application/pdf')));

  const handleShareRelease = async (rel: MediaRelease) => {
    const text = `${rel.title} — Good Deed Day Australia (14 December) #GoodDeedDay`;
    try {
      await navigator.clipboard.writeText(`${text} ${window.location.href}`);
      setShareNote(`Copied link for "${rel.title}".`);
      setTimeout(() => setShareNote(null), 3000);
    } catch {
      setShareNote('Ready to share.');
      setTimeout(() => setShareNote(null), 3000);
    }
  };

  return (
    <div>
      {/* Page Header */}
      <section className="section-ivory" style={{ padding: '3.5rem 0' }}>
        <div className="container">
          <span className="eyebrow">Good Deed Day</span>
          <h1>Good Deed Day — Media Centre</h1>
          <p className="section-lead" style={{ maxWidth: 720 }}>
            News, announcements, media releases and resources for the national Good Deed Day campaign.
          </p>
        </div>
      </section>

      {/* Official Media Releases */}
      <section className="section section-white">
        <div className="container">
          <div style={styles.sectionTop}>
            <div>
              <span className="eyebrow">Announcements</span>
              <h2>Official Media Releases</h2>
            </div>
            {shareNote && <span className="badge badge-provisional">{shareNote}</span>}
          </div>

          <div className="grid-2">
            {releases.map((rel) => (
              <article key={rel.id} className="card" style={styles.releaseCard}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', color: 'var(--slate-teal)', fontSize: '0.88rem' }}>
                  <NewspaperIcon size={16} />
                  <time dateTime={rel.publishedAt}>{rel.publishedAt}</time>
                </div>
                <h3 style={{ marginTop: '0.6rem' }}>{rel.title}</h3>
                <p style={{ flex: 1 }}>{rel.summary}</p>
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.65rem', marginTop: '0.75rem' }}>
                  {!rel.fullContent && isSafeReleasePdfUrl(rel.pdfUrl) ? (
                    <a
                      href={rel.pdfUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      onClick={() => trackEvent('media_release_open', { title: rel.title })}
                      className="btn btn-primary btn-sm"
                    >
                      <FileTextIcon size={15} />
                      Read Full Release (PDF)
                    </a>
                  ) : (
                    <button
                      type="button"
                      onClick={() => {
                        setActiveRelease(rel);
                        trackEvent('media_release_open', { title: rel.title });
                      }}
                      className="btn btn-primary btn-sm"
                    >
                      Read Full Release
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => handleShareRelease(rel)}
                    className="btn btn-secondary btn-sm"
                  >
                    <ShareIcon size={15} />
                    Share
                  </button>
                </div>
              </article>
            ))}
          </div>
        </div>
      </section>

      {/* National Media Launch */}
      {store.settings.showMediaPageLaunch !== false && (
        <section className="section section-ivory">
          <div className="container">
            <div className="card" style={{ padding: '2rem' }}>
              {store.settings.launchIsProvisional ? (
                <span className="badge badge-provisional">Provisional — Subject to Confirmation</span>
              ) : (
                <span className="badge badge-provisional">Confirmed Launch Details</span>
              )}
              <h2 style={{ marginTop: '0.85rem' }}>National Media Launch — Standing Together at Bondi</h2>
              <div style={styles.launchMeta}>
                <span style={styles.metaItem}>
                  <CalendarIcon size={18} color="#F5AE13" />
                  {store.settings.launchDateLabel} · {store.settings.launchTimeLabel}
                </span>
                <span style={styles.metaItem}>
                  <MapPinIcon size={18} color="#F5AE13" />
                  {store.settings.launchLocationLabel}
                </span>
              </div>
              <p style={{ marginTop: '1rem', maxWidth: 740 }}>
                Faith and community leaders standing together in remembrance, goodness and unity. Media outlets seeking
                accreditation, interview scheduling, or advance briefing packs are invited to contact the campaign team.
                {store.settings.launchIsProvisional
                  ? ' All launch arrangements remain provisional until confirmed by the organisers.'
                  : ''}
              </p>
              <a
                href="/contact?category=Media+enquiry"
                onClick={(e) => {
                  e.preventDefault();
                  navigate('/contact?category=Media+enquiry');
                }}
                className="btn btn-primary btn-sm"
              >
                Request Media Accreditation
              </a>
            </div>
          </div>
        </section>
      )}

      {/* Media Coverage & Interviews */}
      <section className="section section-white">
        <div className="container">
          <span className="eyebrow">Press & Broadcast</span>
          <h2>Media Coverage & Interviews</h2>

          <div style={styles.filterRow}>
            {['All', 'Television', 'Radio', 'Newspaper', 'Online', 'Video'].map((tab) => (
              <button
                key={tab}
                type="button"
                onClick={() => setCoverageFilter(tab)}
                className={coverageFilter === tab ? 'btn btn-primary btn-sm' : 'btn btn-secondary btn-sm'}
              >
                {tab}
              </button>
            ))}
          </div>

          {filteredCoverage.length === 0 ? (
            <div className="card-ivory" style={{ marginTop: '1.25rem', textAlign: 'center', padding: '2rem' }}>
              <VideoIcon size={32} color="#073E48" style={{ margin: '0 auto 0.6rem' }} />
              <h3 style={{ marginBottom: '0.35rem' }}>
                {publishedCoverage.length === 0
                  ? 'Awaiting Published Media Coverage'
                  : `No ${coverageFilter} Coverage Published Yet`}
              </h3>
              <p style={{ margin: 0 }}>
                Verified television, radio, newspaper, online articles, and video interviews will be listed here as
                they are published.
              </p>
            </div>
          ) : (
            <div className="grid-3" style={{ marginTop: '1.25rem' }}>
              {filteredCoverage.map((item) => {
                const videoThumb =
                  item.mediaType === 'Video' && !failedThumbs[item.id]
                    ? getVideoThumbnailUrl(item.externalUrl)
                    : null;
                return (
                  <article key={item.id} className="card">
                    {videoThumb && (
                      <div
                        style={{
                          aspectRatio: '16 / 9',
                          borderRadius: 'var(--radius-sm)',
                          overflow: 'hidden',
                          marginBottom: '0.85rem',
                          backgroundColor: 'var(--soft-sunlight)',
                        }}
                      >
                        <img
                          src={videoThumb}
                          alt={item.title}
                          onError={() => setFailedThumbs((prev) => ({ ...prev, [item.id]: true }))}
                          style={{ width: '100%', height: '100%', objectFit: 'cover', display: 'block' }}
                        />
                      </div>
                    )}
                    <span className="badge badge-provisional">{item.mediaType}</span>
                    <h3 style={{ marginTop: '0.65rem' }}>{item.title}</h3>
                    <p style={{ fontSize: '0.9rem' }}>
                      {item.organisation} · {item.publishedAt}
                    </p>
                    {isSafeHttpUrl(item.externalUrl) && (
                      <a
                        href={item.externalUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        onClick={() =>
                          trackEvent('media_coverage_click', {
                            media_type: item.mediaType,
                            organisation: item.organisation,
                          })
                        }
                        className="btn btn-secondary btn-sm"
                        style={{ marginTop: '0.5rem' }}
                      >
                        View Coverage
                      </a>
                    )}
                  </article>
                );
              })}
            </div>
          )}
        </div>
      </section>

      {/* Media Resources & Enquiries */}
      <section className="section section-ivory">
        <div className="container">
          <div className="grid-2">
            <div className="card">
              <FileTextIcon size={28} color="#073E48" />
              <h3 style={{ marginTop: '0.75rem' }}>Media Assets & Documents</h3>
              <p>
                Download the National Vision and Statement, official logos, and campaign information sheets free
                without registration.
              </p>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.65rem' }}>
                <a
                  href="/resources"
                  onClick={(e) => {
                    e.preventDefault();
                    navigate('/resources');
                  }}
                  className="btn btn-secondary btn-sm"
                >
                  <DownloadIcon size={16} />
                  Browse Media Resources
                </a>
                <a
                  href="/vision"
                  onClick={(e) => {
                    e.preventDefault();
                    navigate('/vision');
                  }}
                  className="btn btn-secondary btn-sm"
                >
                  Read National Statement
                </a>
              </div>
            </div>

            <div className="card">
              <MailIcon size={28} color="#073E48" />
              <h3 style={{ marginTop: '0.75rem' }}>Media Enquiries</h3>
              <p>
                For interview requests, launch attendance, or official comment from campaign organisers, please submit
                a media enquiry.
              </p>
              <a
                href="/contact?category=Media+enquiry"
                onClick={(e) => {
                  e.preventDefault();
                  navigate('/contact?category=Media+enquiry');
                }}
                className="btn btn-primary btn-sm"
              >
                Send Media Enquiry
              </a>
            </div>
          </div>
        </div>
      </section>

      {hasMediaVideos && (
        <section className={`section ${videosBg}`} data-testid="media-videos-section">
          <div className="container">
            <div className="section-header" style={{ marginBottom: '2rem' }}>
              <span className="eyebrow">Video Gallery</span>
              <h2 data-testid="media-videos-heading">{mediaVideosHeading}</h2>
            </div>
            <div className="grid-2" data-testid="media-videos-grid" style={{ gap: '1.75rem' }}>
              {activeMediaVideos.map((video) => (
                <div
                  key={`media-video-${video.index}`}
                  data-testid={`media-video-item-${video.index}`}
                  style={{ display: 'flex', flexDirection: 'column', alignItems: 'center' }}
                >
                  <div
                    style={
                      video.isPortrait
                        ? {
                            width: '100%',
                            maxWidth: 320,
                            aspectRatio: '9 / 16',
                            borderRadius: 'var(--radius-lg)',
                            overflow: 'hidden',
                            backgroundColor: 'var(--deep-teal)',
                            boxShadow: 'var(--shadow-card)',
                          }
                        : {
                            width: '100%',
                            aspectRatio: '16 / 9',
                            borderRadius: 'var(--radius-lg)',
                            overflow: 'hidden',
                            backgroundColor: 'var(--deep-teal)',
                            boxShadow: 'var(--shadow-card)',
                          }
                    }
                  >
                    <iframe
                      src={video.embedUrl}
                      title={`${mediaVideosHeading} — Video ${video.index + 1}`}
                      style={{ width: '100%', height: '100%', border: 'none' }}
                      allowFullScreen
                    />
                  </div>
                  {video.caption && (
                    <p
                      style={{
                        marginTop: '0.75rem',
                        marginBottom: 0,
                        textAlign: 'center',
                        whiteSpace: 'pre-line',
                        color: 'var(--slate-teal)',
                        fontSize: '0.95rem',
                        lineHeight: 1.55,
                        maxWidth: 520,
                      }}
                    >
                      {video.caption}
                    </p>
                  )}
                </div>
              ))}
            </div>
          </div>
        </section>
      )}

      {hasSlideshow && (
        <MediaSlideshowSection
          heading={slideshowHeading}
          images={activeSlideshowImages}
          intervalMs={store.settings.homeSlideshowIntervalMs}
          preventDownload={store.settings.homeSlideshowPreventDownload !== false}
          sectionClassName={slideshowBg}
          sectionTestId="media-slideshow-section"
        />
      )}

      {/* Full Media Release Modal */}
      {activeRelease && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="modal-release-title"
          style={styles.modalBackdrop}
          onClick={() => setActiveRelease(null)}
        >
          <div style={styles.modalCard} onClick={(e) => e.stopPropagation()}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: '1rem' }}>
              <div>
                <span className="eyebrow">Official Media Release · {activeRelease.publishedAt}</span>
                <h2 id="modal-release-title" style={{ fontSize: '1.6rem' }}>
                  {activeRelease.title}
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setActiveRelease(null)}
                aria-label="Close media release"
                style={styles.closeModalBtn}
              >
                ×
              </button>
            </div>
            <div style={{ whiteSpace: 'pre-line', marginTop: '1rem', lineHeight: 1.7 }}>
              {activeRelease.fullContent}
            </div>
            <div style={{ marginTop: '1.5rem', display: 'flex', justifyContent: 'flex-end', gap: '0.75rem' }}>
              {isSafeReleasePdfUrl(activeRelease.pdfUrl) && (
                <a
                  href={activeRelease.pdfUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="btn btn-secondary btn-sm"
                >
                  <FileTextIcon size={15} />
                  View PDF
                </a>
              )}
              <button type="button" onClick={() => window.print()} className="btn btn-secondary btn-sm">
                Print / Save PDF
              </button>
              <button type="button" onClick={() => setActiveRelease(null)} className="btn btn-primary btn-sm">
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

const styles: Record<string, CSSProperties> = {
  sectionTop: {
    display: 'flex',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: '1rem',
    marginBottom: '1.5rem',
  },
  releaseCard: {
    display: 'flex',
    flexDirection: 'column',
  },
  launchMeta: {
    display: 'flex',
    flexWrap: 'wrap',
    gap: '1.25rem',
    marginTop: '0.5rem',
    fontWeight: 600,
    color: 'var(--deep-teal)',
  },
  metaItem: {
    display: 'inline-flex',
    alignItems: 'center',
    gap: '0.4rem',
  },
  filterRow: {
    display: 'flex',
    flexWrap: 'wrap',
    gap: '0.5rem',
    marginTop: '1rem',
  },
  modalBackdrop: {
    position: 'fixed',
    inset: 0,
    backgroundColor: 'rgba(8, 37, 45, 0.72)',
    zIndex: 200,
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    padding: '1.25rem',
  },
  modalCard: {
    backgroundColor: 'var(--pure-white)',
    borderRadius: 'var(--radius-lg)',
    maxWidth: 720,
    width: '100%',
    maxHeight: '88vh',
    overflowY: 'auto',
    padding: '2rem',
    boxShadow: 'var(--shadow-lg)',
  },
  closeModalBtn: {
    background: 'transparent',
    border: '1px solid var(--border-subtle)',
    borderRadius: 'var(--radius-sm)',
    width: 36,
    height: 36,
    fontSize: '1.35rem',
    cursor: 'pointer',
    color: 'var(--deep-teal)',
  },
};
