import { useState, type CSSProperties } from 'react';
import {
  BuildingIcon,
  DownloadIcon,
  FileTextIcon,
  ImageIcon,
  ShareIcon,
  SunIcon,
  UsersIcon,
  VideoIcon,
} from '../components/Icons';
import { useCampaign } from '../context/CampaignContext';
import { isSafeHttpUrl } from '../services/campaignRepository';
import { isSafeImageSrc } from '../services/mediaUpload';
import type { CampaignResource } from '../types/campaign';

const CATEGORIES = [
  'All',
  'Official Logos',
  'Social Media Resources',
  'Printable Resources',
  'National Campaign Documents',
  'Faith Community Resources',
  'Schools & Workplaces',
  'Videos',
] as const;

const HASHTAGS = ['#GoodDeedDay', '#BeTheLight', '#DoGood', '#LightUpAustralia', '#GoodDeedDayAustralia'];

function getCategoryIcon(category: CampaignResource['category']) {
  switch (category) {
    case 'Official Logos':
      return SunIcon;
    case 'Social Media Resources':
      return ImageIcon;
    case 'Printable Resources':
      return FileTextIcon;
    case 'National Campaign Documents':
      return FileTextIcon;
    case 'Faith Community Resources':
      return UsersIcon;
    case 'Schools & Workplaces':
      return BuildingIcon;
    case 'Videos':
      return VideoIcon;
  }
}

export function ResourcesPage() {
  const { store } = useCampaign();
  const [selectedCategory, setSelectedCategory] = useState<string>('All');
  const [copyFeedback, setCopyFeedback] = useState<string | null>(null);

  const visibleResources = store.resources.filter(
    (r) => r.status === 'published' && (selectedCategory === 'All' || r.category === selectedCategory)
  );

  const handleDownload = (res: CampaignResource) => {
    if (res.downloadUrl) {
      const a = document.createElement('a');
      a.href = res.downloadUrl;
      a.download = res.downloadFilename || 'good-deed-day-asset';
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      return;
    }

    if (res.generatedTextContent) {
      const blob = new Blob([res.generatedTextContent], { type: 'text/plain;charset=utf-8' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = res.downloadFilename || `${res.id}.txt`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
    }
  };

  const handleCopyHashtags = async () => {
    try {
      await navigator.clipboard.writeText(HASHTAGS.join(' '));
      setCopyFeedback('Campaign hashtags copied to clipboard.');
      setTimeout(() => setCopyFeedback(null), 3000);
    } catch {
      setCopyFeedback(HASHTAGS.join(' '));
    }
  };

  return (
    <div>
      {/* Header */}
      <section className="section-ivory" style={{ padding: '3.5rem 0' }}>
        <div className="container">
          <span className="eyebrow">Promotion & Resources</span>
          <h1>Help Spread the Good</h1>
          <p className="section-lead" style={{ maxWidth: 740 }}>
            Together, let's bring forth goodness and light across Australia. Download and share our Good Deed Day
            campaign resources and encourage your community to participate on 14 December. Free to access without
            registration.
          </p>
        </div>
      </section>

      {/* Filter & Resource Cards */}
      <section className="section section-white">
        <div className="container">
          <div style={styles.filterBar} role="tablist" aria-label="Resource categories">
            {CATEGORIES.map((cat) => (
              <button
                key={cat}
                type="button"
                role="tab"
                aria-selected={selectedCategory === cat}
                onClick={() => setSelectedCategory(cat)}
                className={selectedCategory === cat ? 'btn btn-primary btn-sm' : 'btn btn-secondary btn-sm'}
              >
                {cat}
              </button>
            ))}
          </div>

          {visibleResources.length === 0 ? (
            <div className="card-ivory" style={{ marginTop: '2rem', textAlign: 'center', padding: '2.5rem' }}>
              <VideoIcon size={36} color="#073E48" style={{ margin: '0 auto 0.75rem' }} />
              <h3>
                {selectedCategory === 'Videos' ? 'Videos Coming Soon' : `No ${selectedCategory} Published Yet`}
              </h3>
              <p style={{ margin: 0 }}>
                Official campaign and approved supporter resources will be published here once supplied.
              </p>
            </div>
          ) : (
            <div className="grid-3" style={{ marginTop: '2rem' }}>
              {visibleResources.map((res) => {
                const Icon = getCategoryIcon(res.category);
                return (
                  <article key={res.id} className="card" style={styles.resCard}>
                    <div
                      style={{
                        ...styles.previewBox,
                        ...(res.downloadUrl?.includes('Transparent-White')
                          ? { backgroundColor: 'var(--deep-teal)' }
                          : {}),
                      }}
                    >
                      {res.downloadUrl && isSafeImageSrc(res.downloadUrl) && ['SVG', 'PNG', 'JPG', 'WEBP'].includes(res.fileFormat.toUpperCase()) ? (
                        <img
                          src={res.downloadUrl}
                          alt={res.title}
                          style={{ maxHeight: 72, width: 'auto', objectFit: 'contain' }}
                        />
                      ) : (
                        <Icon size={34} color="#073E48" />
                      )}
                    </div>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '0.5rem' }}>
                      <span className="badge badge-provisional">{res.fileFormat}</span>
                      <span style={{ fontSize: '0.8rem', color: 'var(--slate-teal)' }}>{res.category}</span>
                    </div>
                    <h3 style={{ marginTop: '0.75rem', fontSize: '1.15rem' }}>{res.title}</h3>
                    <p style={{ fontSize: '0.95rem', flex: 1 }}>{res.description}</p>
                    {res.category === 'Videos' && res.downloadUrl && isSafeHttpUrl(res.downloadUrl) ? (
                      <a
                        href={res.downloadUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="btn btn-primary btn-sm"
                        style={{ width: '100%', marginTop: '0.5rem' }}
                      >
                        <VideoIcon size={16} />
                        Watch Video
                      </a>
                    ) : (
                      <button
                        type="button"
                        onClick={() => handleDownload(res)}
                        className="btn btn-primary btn-sm"
                        style={{ width: '100%', marginTop: '0.5rem' }}
                      >
                        <DownloadIcon size={16} />
                        Download
                      </button>
                    )}
                  </article>
                );
              })}
            </div>
          )}

          {/* Hashtag & Share Strip */}
          <div className="card-ivory" style={styles.hashtagStrip}>
            <div>
              <h3 style={{ marginBottom: '0.25rem' }}>Official Campaign Hashtags</h3>
              <p style={{ margin: 0, fontWeight: 600, color: 'var(--deep-teal)' }}>{HASHTAGS.join('  ')}</p>
            </div>
            <button type="button" onClick={handleCopyHashtags} className="btn btn-secondary btn-sm">
              <ShareIcon size={16} />
              Copy Hashtags
            </button>
          </div>
          {copyFeedback && (
            <p role="status" style={{ textAlign: 'right', fontSize: '0.9rem', marginTop: '0.5rem', color: 'var(--deep-teal)' }}>
              {copyFeedback}
            </p>
          )}
        </div>
      </section>
    </div>
  );
}

const styles: Record<string, CSSProperties> = {
  filterBar: {
    display: 'flex',
    flexWrap: 'wrap',
    gap: '0.5rem',
  },
  resCard: {
    display: 'flex',
    flexDirection: 'column',
  },
  previewBox: {
    height: 112,
    borderRadius: 'var(--radius-sm)',
    backgroundColor: 'var(--soft-sunlight)',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: '1rem',
    padding: '0.75rem',
  },
  hashtagStrip: {
    marginTop: '2.5rem',
    display: 'flex',
    flexWrap: 'wrap',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: '1rem',
  },
};
