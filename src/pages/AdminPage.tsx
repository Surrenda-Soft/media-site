import type { CSSProperties } from 'react';
import { SettingsIcon, ShieldIcon } from '../components/Icons';
import { useCampaign } from '../context/CampaignContext';
import { AUSTRALIAN_LOCATIONS } from '../data/australianLocations';
import { isSafeHttpUrl } from '../services/campaignRepository';

export function AdminPage() {
  const { store, aggregates, stats, setDemoMode, resetPrototypeData, updateSettings, moderateSubmission } = useCampaign();

  return (
    <div>
      <section className="section-ivory" style={{ padding: '3rem 0' }}>
        <div className="container">
          <span className="badge badge-provisional">Prototype Admin Console</span>
          <h1 style={{ marginTop: '0.75rem' }}>Campaign Administration & CMS</h1>
          <p className="section-lead" style={{ maxWidth: 740 }}>
            Preview of the Firebase-backed administration interface. In Stage 05 production, this route is protected by
            Firebase Authentication with role-based custom claims (<code>admin</code> / <code>editor</code>).
          </p>
        </div>
      </section>

      <section className="section section-white">
        <div className="container" style={{ display: 'flex', flexDirection: 'column', gap: '2rem' }}>
          {/* Quick Controls */}
          <div className="grid-2">
            <div className="card">
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '0.75rem' }}>
                <ShieldIcon size={20} color="#073E48" />
                <h3 style={{ margin: 0 }}>Prototype Data Controls</h3>
              </div>
              <p style={{ fontSize: '0.95rem' }}>
                Current stats: <strong>{stats.totalDeeds}</strong> deeds across{' '}
                <strong>{stats.communitiesIlluminated}</strong> communities.
              </p>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.65rem' }}>
                <button
                  type="button"
                  onClick={() => setDemoMode(!store.demoMode)}
                  className="btn btn-primary btn-sm"
                >
                  {store.demoMode ? 'Disable Demo Seed Data' : 'Enable Demo Seed Data'}
                </button>
                <button type="button" onClick={resetPrototypeData} className="btn btn-secondary btn-sm">
                  Reset All Prototype Data
                </button>
              </div>
            </div>

            <div className="card">
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '0.75rem' }}>
                <SettingsIcon size={20} color="#073E48" />
                <h3 style={{ margin: 0 }}>Campaign Section Visibility</h3>
              </div>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '0.65rem', fontSize: '0.95rem' }}>
                <label style={styles.toggleRow}>
                  <input
                    type="checkbox"
                    checked={store.settings.showStoryVideo}
                    onChange={(e) => updateSettings({ showStoryVideo: e.target.checked })}
                  />
                  <span>Show Homepage §03 "The Good Deed Day Story" video section</span>
                </label>
                <label style={styles.toggleRow}>
                  <input
                    type="checkbox"
                    checked={store.settings.showSocialSection}
                    onChange={(e) => updateSettings({ showSocialSection: e.target.checked })}
                  />
                  <span>Show Homepage §13 "Goodness in Action" social section</span>
                </label>
                <label style={styles.toggleRow}>
                  <input
                    type="checkbox"
                    checked={store.settings.launchIsProvisional}
                    onChange={(e) => updateSettings({ launchIsProvisional: e.target.checked })}
                  />
                  <span>Mark National Media Launch as Provisional</span>
                </label>
              </div>
            </div>
          </div>

          {/* CMS Collections Overview */}
          <div className="card">
            <h3>Firestore CMS Collections (10 Collections)</h3>
            <div className="grid-3" style={{ marginTop: '1rem' }}>
              {[
                { name: 'GoodDeeds', count: store.userSubmissions.length, note: 'Session submissions' },
                { name: 'GeographicAggregates', count: aggregates.length, note: 'Active illuminated localities' },
                { name: 'GeographicLocations', count: AUSTRALIAN_LOCATIONS.length, note: 'AU reference localities' },
                { name: 'StatementsOfSupport', count: store.statements.length, note: 'Approved endorsements' },
                { name: 'SupportingOrganisations', count: store.organisations.length, note: 'Approved orgs' },
                { name: 'MediaReleases', count: store.mediaReleases.length, note: 'Published releases' },
                { name: 'MediaCoverage', count: store.mediaCoverage.length, note: 'Press & interviews' },
                { name: 'CampaignResources', count: store.resources.length, note: 'Downloadable assets' },
                { name: 'ContactEnquiries', count: store.enquiries.length, note: 'Received enquiries' },
                { name: 'CampaignSettings', count: 1, note: `Year ${store.settings.campaignYear}` },
              ].map((col) => (
                <div key={col.name} className="card-ivory" style={{ padding: '1rem' }}>
                  <div style={{ fontWeight: 700, color: 'var(--deep-teal)' }}>{col.name}</div>
                  <div style={{ fontSize: '1.35rem', fontWeight: 700, margin: '0.25rem 0' }}>{col.count}</div>
                  <div style={{ fontSize: '0.84rem', color: 'var(--slate-teal)' }}>{col.note}</div>
                </div>
              ))}
            </div>
          </div>

          {/* Good Deed Moderation Queue */}
          <div className="card">
            <h3>Recent Good Deed Submissions (Moderation Queue)</h3>
            {store.userSubmissions.length === 0 ? (
              <p style={{ margin: '0.5rem 0 0', fontSize: '0.95rem' }}>
                No user submissions logged in this session yet. Log one on Light Up Australia to test moderation.
              </p>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem', marginTop: '1rem' }}>
                {store.userSubmissions.map((sub) => (
                  <div key={sub.id} style={styles.queueItem}>
                    <div>
                      <strong>
                        {sub.suburb}, {sub.state} {sub.postcode}
                      </strong>{' '}
                      · <span>{sub.category}</span>
                      {sub.description && (
                        <p style={{ margin: '0.25rem 0 0', fontSize: '0.9rem', color: 'var(--slate-teal)' }}>
                          &ldquo;{sub.description}&rdquo;
                        </p>
                      )}
                    </div>
                    <div style={{ display: 'flex', gap: '0.4rem', alignItems: 'center' }}>
                      <span className="badge badge-provisional">{sub.moderationStatus}</span>
                      <button
                        type="button"
                        disabled={sub.moderationStatus === 'approved'}
                        onClick={() => moderateSubmission(sub.id, 'approved')}
                        className="btn btn-secondary btn-sm"
                      >
                        Approve
                      </button>
                      <button
                        type="button"
                        disabled={sub.moderationStatus === 'hidden'}
                        onClick={() => moderateSubmission(sub.id, 'hidden')}
                        className="btn btn-secondary btn-sm"
                      >
                        Hide
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Contact Enquiries Queue */}
          <div className="card">
            <h3>Received Contact Enquiries</h3>
            {store.enquiries.length === 0 ? (
              <p style={{ margin: '0.5rem 0 0', fontSize: '0.95rem' }}>
                No enquiries submitted yet in this session.
              </p>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem', marginTop: '1rem' }}>
                {store.enquiries.map((enq) => (
                  <div key={enq.id} style={styles.queueItem}>
                    <div>
                      <strong>{enq.fullName}</strong> ({enq.email}) ·{' '}
                      <span className="badge badge-provisional">{enq.category}</span>
                      {(enq.organisation || enq.position || enq.phone) && (
                        <div style={{ fontSize: '0.85rem', color: 'var(--slate-teal)', marginTop: '0.25rem' }}>
                          {[enq.position, enq.organisation, enq.phone].filter(Boolean).join(' · ')}
                        </div>
                      )}
                      <p style={{ margin: '0.35rem 0 0', fontSize: '0.92rem' }}>{enq.message}</p>
                      {enq.statementText && (
                        <p style={{ margin: '0.35rem 0 0', fontSize: '0.88rem', color: 'var(--deep-teal)' }}>
                          <strong>Proposed Statement:</strong> &ldquo;{enq.statementText}&rdquo;
                        </p>
                      )}
                      {enq.websiteUrl && isSafeHttpUrl(enq.websiteUrl) && (
                        <p style={{ margin: '0.25rem 0 0', fontSize: '0.85rem' }}>
                          <strong>Website:</strong>{' '}
                          <a href={enq.websiteUrl} target="_blank" rel="noopener noreferrer">
                            {enq.websiteUrl}
                          </a>
                        </p>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </section>
    </div>
  );
}

const styles: Record<string, CSSProperties> = {
  toggleRow: {
    display: 'flex',
    alignItems: 'center',
    gap: '0.5rem',
    cursor: 'pointer',
  },
  queueItem: {
    display: 'flex',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: '0.75rem',
    padding: '0.85rem 1rem',
    borderRadius: 'var(--radius-sm)',
    backgroundColor: 'var(--warm-ivory)',
    border: '1px solid var(--border-subtle)',
  },
};
