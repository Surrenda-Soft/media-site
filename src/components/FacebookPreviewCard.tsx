import { useState, type CSSProperties } from 'react';
import { ArrowRightIcon, ShareIcon } from './Icons';

export const FACEBOOK_PAGE_URL = 'https://www.facebook.com/gooddeedday26/';

/**
 * Browser-framed clickable preview thumbnail linking to the official
 * Good Deed Day Facebook page (used on HomePage and SocialsPage).
 */
export function FacebookPreviewCard() {
  const [imgFailed, setImgFailed] = useState(false);

  return (
    <a
      href={FACEBOOK_PAGE_URL}
      target="_blank"
      rel="noopener noreferrer"
      className="preview-card-link"
      data-testid="facebook-preview-card"
      aria-label="Visit Good Deed Day social community page (gooddeedday26) — opens in a new tab"
    >
      {/* Browser Window Chrome */}
      <div style={styles.previewChrome}>
        <div style={styles.previewDots} aria-hidden="true">
          <span style={styles.previewDot} />
          <span style={styles.previewDot} />
          <span style={styles.previewDot} />
        </div>
        <span style={styles.previewUrlPill}>{FACEBOOK_PAGE_URL}</span>
        <span style={{ fontSize: '0.8rem', color: 'var(--slate-teal)', fontWeight: 600 }} aria-hidden="true">
          Open Facebook ↗
        </span>
      </div>

      {/* Cropped Facebook Page Desktop Screenshot */}
      {!imgFailed ? (
        <img
          src="/images/facebook-gooddeedday26-preview.png"
          alt="Good Deed Day official Facebook page preview"
          style={styles.previewImg}
          onError={() => setImgFailed(true)}
        />
      ) : (
        <div style={styles.previewFallback}>
          <ShareIcon size={36} color="#F5AE13" />
          <strong style={{ color: '#FFFFFF', fontSize: '1.25rem', marginTop: '0.5rem' }}>
            Good Deed Day on Facebook
          </strong>
        </div>
      )}

      {/* Promotional Footer Bar */}
      <div style={styles.previewFooter}>
        <div style={{ display: 'flex', flexDirection: 'column', gap: '0.35rem' }}>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.45rem' }}>
            <span className="badge badge-provisional">Official Community Page</span>
            <span className="badge badge-provisional">14 December · Australia</span>
          </div>
          <span style={{ fontSize: '0.92rem', color: 'var(--slate-teal)' }}>
            Follow Good Deed Day on Facebook for community stories, videos, and national updates.
          </span>
        </div>
        <span className="btn btn-primary btn-sm" style={{ flexShrink: 0 }}>
          Visit Facebook Page
          <ArrowRightIcon size={15} />
        </span>
      </div>
    </a>
  );
}

const styles: Record<string, CSSProperties> = {
  previewChrome: {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: '0.75rem',
    padding: '0.6rem 0.9rem',
    backgroundColor: 'var(--warm-ivory)',
    borderBottom: '1px solid var(--border-subtle)',
  },
  previewDots: {
    display: 'flex',
    alignItems: 'center',
    gap: '0.35rem',
  },
  previewDot: {
    width: 9,
    height: 9,
    borderRadius: '50%',
    backgroundColor: 'rgba(7, 62, 72, 0.22)',
    display: 'inline-block',
  },
  previewUrlPill: {
    fontSize: '0.8rem',
    fontWeight: 600,
    color: 'var(--deep-teal)',
    backgroundColor: 'var(--pure-white)',
    border: '1px solid var(--border-subtle)',
    borderRadius: 'var(--radius-pill)',
    padding: '0.18rem 0.85rem',
  },
  previewImg: {
    width: '100%',
    height: 'auto',
    display: 'block',
  },
  previewFallback: {
    width: '100%',
    aspectRatio: '16 / 9',
    backgroundColor: 'var(--deep-teal)',
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'center',
    justifyContent: 'center',
  },
  previewFooter: {
    display: 'flex',
    flexWrap: 'wrap',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: '0.75rem',
    padding: '0.9rem 1.15rem',
    backgroundColor: 'var(--pure-white)',
    borderTop: '1px solid var(--border-subtle)',
  },
};

export default FacebookPreviewCard;
