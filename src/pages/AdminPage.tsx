import { useState, type CSSProperties, type FormEvent } from 'react';
import {
  LockIcon,
  PlusIcon,
  SettingsIcon,
  ShieldIcon,
  TrashIcon,
  UnlockIcon,
  UploadIcon,
} from '../components/Icons';
import { useCampaign } from '../context/CampaignContext';
import { getAllLoadedLocations } from '../data/australianLocations';
import { PROTOTYPE_ADMIN_PASSCODE } from '../services/adminAuth';
import { isSafeHttpUrl } from '../services/campaignRepository';
import { getFirebaseConfig } from '../services/firebaseSnapshotAdapter';
import { toEmbedVideoUrl, uploadCmsAsset } from '../services/mediaUpload';
import type { CampaignResource, MediaCoverageItem, PublicationStatus } from '../types/campaign';

type AdminTab = 'settings' | 'supporters' | 'media' | 'resources' | 'deeds' | 'enquiries';

const TABS: ReadonlyArray<{ id: AdminTab; label: string }> = [
  { id: 'settings', label: 'Settings & Video' },
  { id: 'supporters', label: 'Logos & Supporters' },
  { id: 'media', label: 'Media & Press' },
  { id: 'resources', label: 'Resources & Videos' },
  { id: 'deeds', label: 'Good Deeds' },
  { id: 'enquiries', label: 'Enquiries' },
];

const RESOURCE_CATEGORIES: readonly CampaignResource['category'][] = [
  'Official Logos',
  'Social Media Resources',
  'Printable Resources',
  'National Campaign Documents',
  'Faith Community Resources',
  'Schools & Workplaces',
  'Videos',
];

const COVERAGE_TYPES: readonly MediaCoverageItem['mediaType'][] = [
  'Television',
  'Radio',
  'Newspaper',
  'Online',
  'Video',
];

export function AdminPage() {
  const {
    store,
    aggregates,
    stats,
    isLiveFirebase,
    adminSession,
    signIn,
    signOut,
    setDemoMode,
    resetPrototypeData,
    updateSettings,
    moderateSubmission,
    deleteSubmission,
    addStatement,
    setStatementStatus,
    deleteStatement,
    addOrganisation,
    setOrganisationStatus,
    deleteOrganisation,
    addMediaRelease,
    setMediaReleaseStatus,
    deleteMediaRelease,
    addMediaCoverage,
    setMediaCoverageStatus,
    deleteMediaCoverage,
    addResource,
    setResourceStatus,
    deleteResource,
    publishLiveSnapshot,
  } = useCampaign();

  const [activeTab, setActiveTab] = useState<AdminTab>('settings');
  const [loginEmail, setLoginEmail] = useState('');
  const [loginPassword, setLoginPassword] = useState('');
  const [loginError, setLoginError] = useState<string | null>(null);
  const [loggingIn, setLoggingIn] = useState(false);

  const [publishStatus, setPublishStatus] = useState<string | null>(null);
  const [publishing, setPublishing] = useState(false);
  const [formNotice, setFormNotice] = useState<string | null>(null);

  // Organisation form state
  const [orgName, setOrgName] = useState('');
  const [orgCategory, setOrgCategory] = useState('Community Organisation');
  const [orgWebsite, setOrgWebsite] = useState('');
  const [orgLogoUrl, setOrgLogoUrl] = useState('');
  const [orgStatus, setOrgStatus] = useState<PublicationStatus>('published');
  const [orgUploading, setOrgUploading] = useState(false);

  // Statement of Support form state
  const [stmtName, setStmtName] = useState('');
  const [stmtPosition, setStmtPosition] = useState('');
  const [stmtOrg, setStmtOrg] = useState('');
  const [stmtText, setStmtText] = useState('');
  const [stmtPhotoUrl, setStmtPhotoUrl] = useState('');
  const [stmtStatus, setStmtStatus] = useState<PublicationStatus>('published');
  const [stmtUploading, setStmtUploading] = useState(false);

  // Media Release form state
  const [relTitle, setRelTitle] = useState('');
  const [relDate, setRelDate] = useState('2026-12-03');
  const [relSummary, setRelSummary] = useState('');
  const [relContent, setRelContent] = useState('');
  const [relStatus, setRelStatus] = useState<PublicationStatus>('published');

  // Media Coverage form state
  const [covTitle, setCovTitle] = useState('');
  const [covOrg, setCovOrg] = useState('');
  const [covDate, setCovDate] = useState('2026-12-03');
  const [covType, setCovType] = useState<MediaCoverageItem['mediaType']>('Television');
  const [covUrl, setCovUrl] = useState('');
  const [covStatus, setCovStatus] = useState<PublicationStatus>('published');

  // Resource / Video form state
  const [resTitle, setResTitle] = useState('');
  const [resCategory, setResCategory] = useState<CampaignResource['category']>('Videos');
  const [resDesc, setResDesc] = useState('');
  const [resFormat, setResFormat] = useState('Video');
  const [resUrl, setResUrl] = useState('');
  const [resFilename, setResFilename] = useState('');
  const [resStatus, setResStatus] = useState<PublicationStatus>('published');
  const [resUploading, setResUploading] = useState(false);

  const isFirebaseConfigured = Boolean(getFirebaseConfig());

  const notify = (msg: string) => {
    setFormNotice(msg);
    setTimeout(() => setFormNotice(null), 4000);
  };

  const handleLogin = async (e: FormEvent) => {
    e.preventDefault();
    setLoginError(null);
    setLoggingIn(true);
    const res = await signIn(loginEmail, loginPassword);
    setLoggingIn(false);
    if (!res.ok) {
      setLoginError(res.error);
      return;
    }
    setLoginPassword('');
  };

  const handlePublishSnapshot = async () => {
    setPublishing(true);
    setPublishStatus(null);
    const res = await publishLiveSnapshot();
    setPublishing(false);
    setPublishStatus(res.ok ? 'Published publicSnapshots/site-content.' : res.error);
  };

  const handleOrgLogoUpload = async (file: File | undefined) => {
    if (!file) return;
    setOrgUploading(true);
    const res = await uploadCmsAsset(file, 'logos', adminSession);
    setOrgUploading(false);
    if (!res.ok) {
      notify(res.error);
      return;
    }
    setOrgLogoUrl(res.url);
    notify(`Uploaded logo (${res.fileFormat}).`);
  };

  const handleStmtPhotoUpload = async (file: File | undefined) => {
    if (!file) return;
    setStmtUploading(true);
    const res = await uploadCmsAsset(file, 'photos', adminSession);
    setStmtUploading(false);
    if (!res.ok) {
      notify(res.error);
      return;
    }
    setStmtPhotoUrl(res.url);
    notify(`Uploaded photo (${res.fileFormat}).`);
  };

  const handleResourceUpload = async (file: File | undefined) => {
    if (!file) return;
    setResUploading(true);
    const res = await uploadCmsAsset(file, 'resources', adminSession);
    setResUploading(false);
    if (!res.ok) {
      notify(res.error);
      return;
    }
    setResUrl(res.url);
    setResFormat(res.fileFormat);
    setResFilename(file.name);
    notify(`Uploaded asset (${res.fileFormat}).`);
  };

  // Signed-Out Gate
  if (!adminSession) {
    return (
      <div>
        <section className="section-ivory" style={{ padding: '3.5rem 0' }}>
          <div className="container-narrow" style={{ textAlign: 'center' }}>
            <div style={styles.lockBadge}>
              <LockIcon size={24} color="#073E48" />
            </div>
            <h1 style={{ marginTop: '0.75rem' }}>Campaign Administration</h1>
            <p className="section-lead">
              Sign in with an authorised campaign administrator account to manage website content, logos, videos, and
              moderation.
            </p>
          </div>
        </section>

        <section className="section section-white">
          <div className="container-narrow" style={{ maxWidth: 480 }}>
            <form onSubmit={handleLogin} className="card" style={styles.form} noValidate>
              <div style={styles.fieldGroup}>
                <label htmlFor="admin-email" style={styles.label}>
                  Email address
                </label>
                <input
                  id="admin-email"
                  type="email"
                  required
                  autoComplete="username"
                  placeholder="admin@gooddeedday.org.au"
                  value={loginEmail}
                  onChange={(e) => setLoginEmail(e.target.value)}
                  style={styles.input}
                />
              </div>

              <div style={styles.fieldGroup}>
                <label htmlFor="admin-password" style={styles.label}>
                  {isFirebaseConfigured ? 'Password' : 'Prototype Passcode'}
                </label>
                <input
                  id="admin-password"
                  type="password"
                  required
                  autoComplete="current-password"
                  value={loginPassword}
                  onChange={(e) => setLoginPassword(e.target.value)}
                  style={styles.input}
                />
              </div>

              {!isFirebaseConfigured && (
                <p style={styles.helper}>
                  Local Prototype Mode active (Firebase env vars unset). Demo passcode:{' '}
                  <code>{PROTOTYPE_ADMIN_PASSCODE}</code>
                </p>
              )}

              {loginError && (
                <div role="alert" style={styles.errorBox}>
                  {loginError}
                </div>
              )}

              <button type="submit" disabled={loggingIn} className="btn btn-primary" style={{ width: '100%' }}>
                <UnlockIcon size={16} />
                {loggingIn ? 'Signing In...' : 'Sign In to Admin'}
              </button>
            </form>
          </div>
        </section>
      </div>
    );
  }

  const embedPreview = toEmbedVideoUrl(store.settings.storyVideoUrl);

  return (
    <div>
      {/* Signed-In Header */}
      <section className="section-ivory" style={{ padding: '2.5rem 0' }}>
        <div className="container">
          <div style={styles.adminTopBar}>
            <div>
              <span className="badge badge-provisional">
                {adminSession.mode === 'firebase' ? 'Live Admin Console' : 'Local Admin Console'}
              </span>
              <h1 style={{ marginTop: '0.6rem', marginBottom: '0.25rem' }}>Campaign Content & Moderation</h1>
              <p style={{ margin: 0, fontSize: '0.95rem', color: 'var(--slate-teal)' }}>
                Signed in as <strong>{adminSession.email}</strong> ({adminSession.role})
              </p>
            </div>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.65rem', alignItems: 'center' }}>
              {adminSession.mode === 'firebase' && (
                <button
                  type="button"
                  disabled={publishing}
                  onClick={handlePublishSnapshot}
                  className="btn btn-primary btn-sm"
                >
                  {publishing ? 'Publishing...' : 'Save & Publish changes'}
                </button>
              )}
              <button type="button" onClick={signOut} className="btn btn-secondary btn-sm">
                <LockIcon size={15} />
                Sign Out
              </button>
            </div>
          </div>
          {publishStatus && (
            <p role="status" style={{ marginTop: '0.75rem', fontWeight: 600, color: 'var(--deep-teal)' }}>
              {publishStatus}
            </p>
          )}
          {formNotice && (
            <p role="status" style={{ marginTop: '0.75rem', fontWeight: 600, color: 'var(--deep-teal)' }}>
              {formNotice}
            </p>
          )}

          {/* Navigation Tabs */}
          <div style={styles.tabBar} role="tablist" aria-label="Admin sections">
            {TABS.map((tab) => (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={activeTab === tab.id}
                onClick={() => setActiveTab(tab.id)}
                className={activeTab === tab.id ? 'btn btn-primary btn-sm' : 'btn btn-secondary btn-sm'}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>
      </section>

      <section className="section section-white" style={{ paddingTop: '2.5rem' }}>
        <div className="container" style={{ display: 'flex', flexDirection: 'column', gap: '2rem' }}>
          {/* TAB 1: SETTINGS & VIDEO */}
          {activeTab === 'settings' && (
            <>
              <div className="grid-2">
                <div className="card">
                  <div style={styles.cardTitleRow}>
                    <SettingsIcon size={20} color="#073E48" />
                    <h3 style={{ margin: 0 }}>Launch & Section Visibility</h3>
                  </div>
                  <div style={styles.form}>
                    <label style={styles.toggleRow}>
                      <input
                        type="checkbox"
                        checked={store.settings.showUnderConstructionBanner}
                        onChange={(e) => updateSettings({ showUnderConstructionBanner: e.target.checked })}
                      />
                      <span>Show &ldquo;Under Construction&rdquo; banner across top of site</span>
                    </label>
                    <label style={styles.toggleRow}>
                      <input
                        type="checkbox"
                        checked={store.settings.launchIsProvisional}
                        onChange={(e) => updateSettings({ launchIsProvisional: e.target.checked })}
                      />
                      <span>Mark National Media Launch as Provisional</span>
                    </label>
                    <div className="grid-2">
                      <div style={styles.fieldGroup}>
                        <label htmlFor="set-launch-date" style={styles.label}>
                          Launch Date
                        </label>
                        <input
                          id="set-launch-date"
                          type="text"
                          value={store.settings.launchDateLabel}
                          onChange={(e) => updateSettings({ launchDateLabel: e.target.value })}
                          style={styles.input}
                        />
                      </div>
                      <div style={styles.fieldGroup}>
                        <label htmlFor="set-launch-time" style={styles.label}>
                          Launch Time
                        </label>
                        <input
                          id="set-launch-time"
                          type="text"
                          value={store.settings.launchTimeLabel}
                          onChange={(e) => updateSettings({ launchTimeLabel: e.target.value })}
                          style={styles.input}
                        />
                      </div>
                    </div>
                    <div style={styles.fieldGroup}>
                      <label htmlFor="set-launch-loc" style={styles.label}>
                        Launch Location
                      </label>
                      <input
                        id="set-launch-loc"
                        type="text"
                        value={store.settings.launchLocationLabel}
                        onChange={(e) => updateSettings({ launchLocationLabel: e.target.value })}
                        style={styles.input}
                      />
                    </div>
                    <div style={styles.fieldGroup}>
                      <label htmlFor="set-attribution" style={styles.label}>
                        Footer Attribution
                      </label>
                      <input
                        id="set-attribution"
                        type="text"
                        value={store.settings.initiatingAttribution}
                        onChange={(e) => updateSettings({ initiatingAttribution: e.target.value })}
                        style={styles.input}
                      />
                    </div>
                  </div>
                </div>

                <div className="card">
                  <div style={styles.cardTitleRow}>
                    <ShieldIcon size={20} color="#073E48" />
                    <h3 style={{ margin: 0 }}>Homepage Video & Social Links</h3>
                  </div>
                  <div style={styles.form}>
                    <label style={styles.toggleRow}>
                      <input
                        type="checkbox"
                        checked={store.settings.showStoryVideo}
                        onChange={(e) => updateSettings({ showStoryVideo: e.target.checked })}
                      />
                      <span>Show Homepage §03 "The Good Deed Day Story" video section</span>
                    </label>
                    <div style={styles.fieldGroup}>
                      <label htmlFor="set-video-url" style={styles.label}>
                        YouTube or Vimeo URL
                      </label>
                      <input
                        id="set-video-url"
                        type="url"
                        placeholder="https://www.youtube.com/watch?v=... or https://vimeo.com/..."
                        value={store.settings.storyVideoUrl}
                        onChange={(e) => updateSettings({ storyVideoUrl: e.target.value })}
                        style={styles.input}
                      />
                      <span style={styles.helper}>
                        {store.settings.storyVideoUrl.trim()
                          ? embedPreview
                            ? `Valid embed detected: ${embedPreview}`
                            : 'Please enter a valid YouTube or Vimeo link.'
                          : 'Paste any standard YouTube or Vimeo link; it converts to an embed automatically.'}
                      </span>
                    </div>

                    <label style={styles.toggleRow}>
                      <input
                        type="checkbox"
                        checked={store.settings.showSocialSection}
                        onChange={(e) => updateSettings({ showSocialSection: e.target.checked })}
                      />
                      <span>Show Homepage §13 "Goodness in Action" social section</span>
                    </label>
                    <div className="grid-2">
                      {(['facebook', 'instagram', 'linkedin', 'youtube'] as const).map((net) => (
                        <div key={net} style={styles.fieldGroup}>
                          <label htmlFor={`set-social-${net}`} style={styles.label}>
                            {net.charAt(0).toUpperCase() + net.slice(1)} URL
                          </label>
                          <input
                            id={`set-social-${net}`}
                            type="url"
                            placeholder={`https://${net}.com/...`}
                            value={store.settings.socialLinks[net]}
                            onChange={(e) =>
                              updateSettings({
                                socialLinks: { ...store.settings.socialLinks, [net]: e.target.value },
                              })
                            }
                            style={styles.input}
                          />
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              </div>

              <div className="card">
                <h3>{isLiveFirebase ? 'Live Campaign & Firestore Overview' : 'Local Data & Firestore Overview (10 Collections)'}</h3>
                <p style={{ fontSize: '0.95rem' }}>
                  Current map stats: <strong>{stats.totalDeeds}</strong> deeds across{' '}
                  <strong>{stats.communitiesIlluminated}</strong> communities.
                </p>
                {!isLiveFirebase && (
                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.65rem', marginBottom: '1.25rem' }}>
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
                )}
                <div className="grid-3">
                  {[
                    { name: 'GoodDeeds', count: store.userSubmissions.length, note: isLiveFirebase ? 'Recorded deeds' : 'Session submissions' },
                    { name: 'GeographicAggregates', count: aggregates.length, note: 'Active illuminated localities' },
                    { name: 'GeographicLocations', count: getAllLoadedLocations().length, note: 'Static AU localities (0 reads)' },
                    { name: 'StatementsOfSupport', count: store.statements.length, note: 'Endorsements' },
                    { name: 'SupportingOrganisations', count: store.organisations.length, note: 'Partner organisations' },
                    { name: 'MediaReleases', count: store.mediaReleases.length, note: 'Releases' },
                    { name: 'MediaCoverage', count: store.mediaCoverage.length, note: 'Press & interviews' },
                    { name: 'CampaignResources', count: store.resources.length, note: 'Assets & videos' },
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
            </>
          )}

          {/* TAB 2: LOGOS & SUPPORTERS */}
          {activeTab === 'supporters' && (
            <div className="grid-2">
              {/* Supporting Organisations */}
              <div className="card">
                <h3>Add Supporting Organisation</h3>
                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    if (!orgName.trim()) {
                      notify('Organisation name is required.');
                      return;
                    }
                    addOrganisation({
                      name: orgName.trim(),
                      category: orgCategory.trim() || 'Community',
                      website: orgWebsite.trim() || undefined,
                      logoUrl: orgLogoUrl.trim() || undefined,
                      status: orgStatus,
                    });
                    setOrgName('');
                    setOrgWebsite('');
                    setOrgLogoUrl('');
                    notify('Supporting organisation added.');
                  }}
                  style={styles.form}
                >
                  <div style={styles.fieldGroup}>
                    <label htmlFor="org-name" style={styles.label}>
                      Organisation Name *
                    </label>
                    <input
                      id="org-name"
                      type="text"
                      required
                      value={orgName}
                      onChange={(e) => setOrgName(e.target.value)}
                      style={styles.input}
                    />
                  </div>
                  <div className="grid-2">
                    <div style={styles.fieldGroup}>
                      <label htmlFor="org-cat" style={styles.label}>
                        Category
                      </label>
                      <input
                        id="org-cat"
                        type="text"
                        value={orgCategory}
                        onChange={(e) => setOrgCategory(e.target.value)}
                        style={styles.input}
                      />
                    </div>
                    <div style={styles.fieldGroup}>
                      <label htmlFor="org-status" style={styles.label}>
                        Status
                      </label>
                      <select
                        id="org-status"
                        value={orgStatus}
                        onChange={(e) => setOrgStatus(e.target.value as PublicationStatus)}
                        style={styles.input}
                      >
                        <option value="published">Published</option>
                        <option value="draft">Draft</option>
                      </select>
                    </div>
                  </div>
                  <div style={styles.fieldGroup}>
                    <label htmlFor="org-website" style={styles.label}>
                      Website URL (optional)
                    </label>
                    <input
                      id="org-website"
                      type="url"
                      placeholder="https://example.org.au"
                      value={orgWebsite}
                      onChange={(e) => setOrgWebsite(e.target.value)}
                      style={styles.input}
                    />
                  </div>
                  <div style={styles.fieldGroup}>
                    <label htmlFor="org-logo-file" style={styles.label}>
                      Upload Logo (PNG, SVG, JPG, WebP) or Paste URL
                    </label>
                    <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap', alignItems: 'center' }}>
                      <label className="btn btn-secondary btn-sm" style={{ cursor: 'pointer' }}>
                        <UploadIcon size={15} />
                        {orgUploading ? 'Uploading...' : 'Choose Logo File'}
                        <input
                          id="org-logo-file"
                          type="file"
                          accept="image/png,image/jpeg,image/webp,image/svg+xml"
                          style={{ display: 'none' }}
                          onChange={(e) => {
                            void handleOrgLogoUpload(e.target.files?.[0]);
                            e.target.value = '';
                          }}
                        />
                      </label>
                      <input
                        type="text"
                        placeholder="https://... or uploaded automatically"
                        value={orgLogoUrl}
                        onChange={(e) => setOrgLogoUrl(e.target.value)}
                        style={{ ...styles.input, flex: 1, minWidth: 180 }}
                      />
                    </div>
                  </div>
                  <button type="submit" className="btn btn-primary btn-sm">
                    <PlusIcon size={16} />
                    Add Organisation
                  </button>
                </form>

                <div style={styles.itemList}>
                  {store.organisations.map((org) => (
                    <div key={org.id} style={styles.queueItem}>
                      <div>
                        <strong>{org.name}</strong> · <span className="badge badge-provisional">{org.status}</span>
                        <div style={{ fontSize: '0.85rem', color: 'var(--slate-teal)' }}>{org.category}</div>
                      </div>
                      <div style={{ display: 'flex', gap: '0.4rem' }}>
                        <button
                          type="button"
                          onClick={() =>
                            setOrganisationStatus(org.id, org.status === 'published' ? 'draft' : 'published')
                          }
                          className="btn btn-secondary btn-sm"
                        >
                          {org.status === 'published' ? 'Unpublish' : 'Publish'}
                        </button>
                        <button
                          type="button"
                          aria-label={`Delete ${org.name}`}
                          onClick={() => deleteOrganisation(org.id)}
                          className="btn btn-secondary btn-sm"
                        >
                          <TrashIcon size={14} />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {/* Statements of Support */}
              <div className="card">
                <h3>Add Statement of Support</h3>
                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    if (!stmtName.trim() || !stmtText.trim()) {
                      notify('Leader name and statement text are required.');
                      return;
                    }
                    addStatement({
                      fullName: stmtName.trim(),
                      position: stmtPosition.trim() || 'Community Leader',
                      organisation: stmtOrg.trim() || 'Australia',
                      statement: stmtText.trim(),
                      photoUrl: stmtPhotoUrl.trim() || undefined,
                      status: stmtStatus,
                    });
                    setStmtName('');
                    setStmtPosition('');
                    setStmtOrg('');
                    setStmtText('');
                    setStmtPhotoUrl('');
                    notify('Statement of Support added.');
                  }}
                  style={styles.form}
                >
                  <div className="grid-2">
                    <div style={styles.fieldGroup}>
                      <label htmlFor="stmt-name" style={styles.label}>
                        Full Name *
                      </label>
                      <input
                        id="stmt-name"
                        type="text"
                        required
                        value={stmtName}
                        onChange={(e) => setStmtName(e.target.value)}
                        style={styles.input}
                      />
                    </div>
                    <div style={styles.fieldGroup}>
                      <label htmlFor="stmt-status" style={styles.label}>
                        Status
                      </label>
                      <select
                        id="stmt-status"
                        value={stmtStatus}
                        onChange={(e) => setStmtStatus(e.target.value as PublicationStatus)}
                        style={styles.input}
                      >
                        <option value="published">Published</option>
                        <option value="draft">Draft</option>
                      </select>
                    </div>
                  </div>
                  <div className="grid-2">
                    <div style={styles.fieldGroup}>
                      <label htmlFor="stmt-pos" style={styles.label}>
                        Position / Title
                      </label>
                      <input
                        id="stmt-pos"
                        type="text"
                        value={stmtPosition}
                        onChange={(e) => setStmtPosition(e.target.value)}
                        style={styles.input}
                      />
                    </div>
                    <div style={styles.fieldGroup}>
                      <label htmlFor="stmt-org" style={styles.label}>
                        Organisation
                      </label>
                      <input
                        id="stmt-org"
                        type="text"
                        value={stmtOrg}
                        onChange={(e) => setStmtOrg(e.target.value)}
                        style={styles.input}
                      />
                    </div>
                  </div>
                  <div style={styles.fieldGroup}>
                    <label htmlFor="stmt-text" style={styles.label}>
                      Statement *
                    </label>
                    <textarea
                      id="stmt-text"
                      rows={3}
                      required
                      value={stmtText}
                      onChange={(e) => setStmtText(e.target.value)}
                      style={styles.textarea}
                    />
                  </div>
                  <div style={styles.fieldGroup}>
                    <label htmlFor="stmt-photo-file" style={styles.label}>
                      Headshot Photo (optional)
                    </label>
                    <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap', alignItems: 'center' }}>
                      <label className="btn btn-secondary btn-sm" style={{ cursor: 'pointer' }}>
                        <UploadIcon size={15} />
                        {stmtUploading ? 'Uploading...' : 'Upload Photo'}
                        <input
                          id="stmt-photo-file"
                          type="file"
                          accept="image/png,image/jpeg,image/webp"
                          style={{ display: 'none' }}
                          onChange={(e) => {
                            void handleStmtPhotoUpload(e.target.files?.[0]);
                            e.target.value = '';
                          }}
                        />
                      </label>
                      <input
                        type="text"
                        placeholder="https://... or uploaded automatically"
                        value={stmtPhotoUrl}
                        onChange={(e) => setStmtPhotoUrl(e.target.value)}
                        style={{ ...styles.input, flex: 1, minWidth: 180 }}
                      />
                    </div>
                  </div>
                  <button type="submit" className="btn btn-primary btn-sm">
                    <PlusIcon size={16} />
                    Add Statement
                  </button>
                </form>

                <div style={styles.itemList}>
                  {store.statements.map((st) => (
                    <div key={st.id} style={styles.queueItem}>
                      <div>
                        <strong>{st.fullName}</strong> · <span className="badge badge-provisional">{st.status}</span>
                        <div style={{ fontSize: '0.85rem', color: 'var(--slate-teal)' }}>
                          {st.position} · {st.organisation}
                        </div>
                      </div>
                      <div style={{ display: 'flex', gap: '0.4rem' }}>
                        <button
                          type="button"
                          onClick={() =>
                            setStatementStatus(st.id, st.status === 'published' ? 'draft' : 'published')
                          }
                          className="btn btn-secondary btn-sm"
                        >
                          {st.status === 'published' ? 'Unpublish' : 'Publish'}
                        </button>
                        <button
                          type="button"
                          aria-label={`Delete statement by ${st.fullName}`}
                          onClick={() => deleteStatement(st.id)}
                          className="btn btn-secondary btn-sm"
                        >
                          <TrashIcon size={14} />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* TAB 3: MEDIA & PRESS */}
          {activeTab === 'media' && (
            <div className="grid-2">
              <div className="card">
                <h3>Add Media Release</h3>
                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    if (!relTitle.trim() || !relSummary.trim() || !relContent.trim()) {
                      notify('Title, summary, and full content are required.');
                      return;
                    }
                    addMediaRelease({
                      title: relTitle.trim(),
                      publishedAt: relDate,
                      summary: relSummary.trim(),
                      fullContent: relContent.trim(),
                      status: relStatus,
                    });
                    setRelTitle('');
                    setRelSummary('');
                    setRelContent('');
                    notify('Media release added.');
                  }}
                  style={styles.form}
                >
                  <div style={styles.fieldGroup}>
                    <label htmlFor="rel-title" style={styles.label}>
                      Title *
                    </label>
                    <input
                      id="rel-title"
                      type="text"
                      required
                      value={relTitle}
                      onChange={(e) => setRelTitle(e.target.value)}
                      style={styles.input}
                    />
                  </div>
                  <div className="grid-2">
                    <div style={styles.fieldGroup}>
                      <label htmlFor="rel-date" style={styles.label}>
                        Published Date
                      </label>
                      <input
                        id="rel-date"
                        type="date"
                        value={relDate}
                        onChange={(e) => setRelDate(e.target.value)}
                        style={styles.input}
                      />
                    </div>
                    <div style={styles.fieldGroup}>
                      <label htmlFor="rel-status" style={styles.label}>
                        Status
                      </label>
                      <select
                        id="rel-status"
                        value={relStatus}
                        onChange={(e) => setRelStatus(e.target.value as PublicationStatus)}
                        style={styles.input}
                      >
                        <option value="published">Published</option>
                        <option value="draft">Draft</option>
                      </select>
                    </div>
                  </div>
                  <div style={styles.fieldGroup}>
                    <label htmlFor="rel-summary" style={styles.label}>
                      Summary *
                    </label>
                    <textarea
                      id="rel-summary"
                      rows={2}
                      required
                      value={relSummary}
                      onChange={(e) => setRelSummary(e.target.value)}
                      style={styles.textarea}
                    />
                  </div>
                  <div style={styles.fieldGroup}>
                    <label htmlFor="rel-content" style={styles.label}>
                      Full Release Text *
                    </label>
                    <textarea
                      id="rel-content"
                      rows={4}
                      required
                      value={relContent}
                      onChange={(e) => setRelContent(e.target.value)}
                      style={styles.textarea}
                    />
                  </div>
                  <button type="submit" className="btn btn-primary btn-sm">
                    <PlusIcon size={16} />
                    Add Media Release
                  </button>
                </form>

                <div style={styles.itemList}>
                  {store.mediaReleases.map((rel) => (
                    <div key={rel.id} style={styles.queueItem}>
                      <div>
                        <strong>{rel.title}</strong> · <span className="badge badge-provisional">{rel.status}</span>
                        <div style={{ fontSize: '0.85rem', color: 'var(--slate-teal)' }}>{rel.publishedAt}</div>
                      </div>
                      <div style={{ display: 'flex', gap: '0.4rem' }}>
                        <button
                          type="button"
                          onClick={() =>
                            setMediaReleaseStatus(rel.id, rel.status === 'published' ? 'draft' : 'published')
                          }
                          className="btn btn-secondary btn-sm"
                        >
                          {rel.status === 'published' ? 'Unpublish' : 'Publish'}
                        </button>
                        <button
                          type="button"
                          aria-label={`Delete ${rel.title}`}
                          onClick={() => deleteMediaRelease(rel.id)}
                          className="btn btn-secondary btn-sm"
                        >
                          <TrashIcon size={14} />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              <div className="card">
                <h3>Add Media Coverage Link</h3>
                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    if (!covTitle.trim() || !covOrg.trim() || !isSafeHttpUrl(covUrl)) {
                      notify('Title, outlet, and a valid https:// URL are required.');
                      return;
                    }
                    addMediaCoverage({
                      title: covTitle.trim(),
                      organisation: covOrg.trim(),
                      publishedAt: covDate,
                      mediaType: covType,
                      externalUrl: covUrl.trim(),
                      status: covStatus,
                    });
                    setCovTitle('');
                    setCovOrg('');
                    setCovUrl('');
                    notify('Media coverage added.');
                  }}
                  style={styles.form}
                >
                  <div style={styles.fieldGroup}>
                    <label htmlFor="cov-title" style={styles.label}>
                      Headline *
                    </label>
                    <input
                      id="cov-title"
                      type="text"
                      required
                      value={covTitle}
                      onChange={(e) => setCovTitle(e.target.value)}
                      style={styles.input}
                    />
                  </div>
                  <div className="grid-2">
                    <div style={styles.fieldGroup}>
                      <label htmlFor="cov-org" style={styles.label}>
                        Media Outlet *
                      </label>
                      <input
                        id="cov-org"
                        type="text"
                        required
                        value={covOrg}
                        onChange={(e) => setCovOrg(e.target.value)}
                        style={styles.input}
                      />
                    </div>
                    <div style={styles.fieldGroup}>
                      <label htmlFor="cov-type" style={styles.label}>
                        Type
                      </label>
                      <select
                        id="cov-type"
                        value={covType}
                        onChange={(e) => setCovType(e.target.value as MediaCoverageItem['mediaType'])}
                        style={styles.input}
                      >
                        {COVERAGE_TYPES.map((t) => (
                          <option key={t} value={t}>
                            {t}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>
                  <div className="grid-2">
                    <div style={styles.fieldGroup}>
                      <label htmlFor="cov-date" style={styles.label}>
                        Published Date
                      </label>
                      <input
                        id="cov-date"
                        type="date"
                        value={covDate}
                        onChange={(e) => setCovDate(e.target.value)}
                        style={styles.input}
                      />
                    </div>
                    <div style={styles.fieldGroup}>
                      <label htmlFor="cov-status" style={styles.label}>
                        Status
                      </label>
                      <select
                        id="cov-status"
                        value={covStatus}
                        onChange={(e) => setCovStatus(e.target.value as PublicationStatus)}
                        style={styles.input}
                      >
                        <option value="published">Published</option>
                        <option value="draft">Draft</option>
                      </select>
                    </div>
                  </div>
                  <div style={styles.fieldGroup}>
                    <label htmlFor="cov-url" style={styles.label}>
                      Article / Broadcast URL *
                    </label>
                    <input
                      id="cov-url"
                      type="url"
                      required
                      placeholder="https://..."
                      value={covUrl}
                      onChange={(e) => setCovUrl(e.target.value)}
                      style={styles.input}
                    />
                  </div>
                  <button type="submit" className="btn btn-primary btn-sm">
                    <PlusIcon size={16} />
                    Add Coverage
                  </button>
                </form>

                <div style={styles.itemList}>
                  {store.mediaCoverage.map((item) => (
                    <div key={item.id} style={styles.queueItem}>
                      <div>
                        <strong>{item.title}</strong> · <span className="badge badge-provisional">{item.status}</span>
                        <div style={{ fontSize: '0.85rem', color: 'var(--slate-teal)' }}>
                          {item.organisation} · {item.mediaType}
                        </div>
                      </div>
                      <div style={{ display: 'flex', gap: '0.4rem' }}>
                        <button
                          type="button"
                          onClick={() =>
                            setMediaCoverageStatus(item.id, item.status === 'published' ? 'draft' : 'published')
                          }
                          className="btn btn-secondary btn-sm"
                        >
                          {item.status === 'published' ? 'Unpublish' : 'Publish'}
                        </button>
                        <button
                          type="button"
                          aria-label={`Delete ${item.title}`}
                          onClick={() => deleteMediaCoverage(item.id)}
                          className="btn btn-secondary btn-sm"
                        >
                          <TrashIcon size={14} />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* TAB 4: RESOURCES & VIDEOS */}
          {activeTab === 'resources' && (
            <div className="grid-2">
              <div className="card">
                <h3>Add Resource or Video</h3>
                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    if (!resTitle.trim() || !resDesc.trim() || !resUrl.trim()) {
                      notify('Title, description, and a file upload or URL are required.');
                      return;
                    }
                    addResource({
                      title: resTitle.trim(),
                      category: resCategory,
                      description: resDesc.trim(),
                      fileFormat: resFormat.trim() || 'PDF',
                      downloadUrl: resUrl.trim(),
                      downloadFilename: resFilename.trim() || undefined,
                      status: resStatus,
                    });
                    setResTitle('');
                    setResDesc('');
                    setResUrl('');
                    setResFilename('');
                    notify('Campaign resource added.');
                  }}
                  style={styles.form}
                >
                  <div style={styles.fieldGroup}>
                    <label htmlFor="res-title" style={styles.label}>
                      Resource Title *
                    </label>
                    <input
                      id="res-title"
                      type="text"
                      required
                      value={resTitle}
                      onChange={(e) => setResTitle(e.target.value)}
                      style={styles.input}
                    />
                  </div>
                  <div className="grid-2">
                    <div style={styles.fieldGroup}>
                      <label htmlFor="res-cat" style={styles.label}>
                        Category
                      </label>
                      <select
                        id="res-cat"
                        value={resCategory}
                        onChange={(e) => {
                          const cat = e.target.value as CampaignResource['category'];
                          setResCategory(cat);
                          if (cat === 'Videos') setResFormat('Video');
                        }}
                        style={styles.input}
                      >
                        {RESOURCE_CATEGORIES.map((c) => (
                          <option key={c} value={c}>
                            {c}
                          </option>
                        ))}
                      </select>
                    </div>
                    <div style={styles.fieldGroup}>
                      <label htmlFor="res-status" style={styles.label}>
                        Status
                      </label>
                      <select
                        id="res-status"
                        value={resStatus}
                        onChange={(e) => setResStatus(e.target.value as PublicationStatus)}
                        style={styles.input}
                      >
                        <option value="published">Published</option>
                        <option value="draft">Draft</option>
                      </select>
                    </div>
                  </div>
                  <div style={styles.fieldGroup}>
                    <label htmlFor="res-desc" style={styles.label}>
                      Description *
                    </label>
                    <textarea
                      id="res-desc"
                      rows={2}
                      required
                      value={resDesc}
                      onChange={(e) => setResDesc(e.target.value)}
                      style={styles.textarea}
                    />
                  </div>
                  <div className="grid-2">
                    <div style={styles.fieldGroup}>
                      <label htmlFor="res-format" style={styles.label}>
                        Format Badge
                      </label>
                      <input
                        id="res-format"
                        type="text"
                        value={resFormat}
                        onChange={(e) => setResFormat(e.target.value)}
                        style={styles.input}
                      />
                    </div>
                    <div style={styles.fieldGroup}>
                      <label htmlFor="res-file" style={styles.label}>
                        Upload PDF / Image
                      </label>
                      <label className="btn btn-secondary btn-sm" style={{ cursor: 'pointer', width: '100%' }}>
                        <UploadIcon size={15} />
                        {resUploading ? 'Uploading...' : 'Upload File'}
                        <input
                          id="res-file"
                          type="file"
                          accept="application/pdf,image/png,image/jpeg,image/webp,image/svg+xml"
                          style={{ display: 'none' }}
                          onChange={(e) => {
                            void handleResourceUpload(e.target.files?.[0]);
                            e.target.value = '';
                          }}
                        />
                      </label>
                    </div>
                  </div>
                  <div style={styles.fieldGroup}>
                    <label htmlFor="res-url" style={styles.label}>
                      Video Link (YouTube/Vimeo) or File URL *
                    </label>
                    <input
                      id="res-url"
                      type="text"
                      required
                      placeholder="https://youtube.com/watch?v=... or uploaded automatically"
                      value={resUrl}
                      onChange={(e) => setResUrl(e.target.value)}
                      style={styles.input}
                    />
                  </div>
                  <button type="submit" className="btn btn-primary btn-sm">
                    <PlusIcon size={16} />
                    Add Resource
                  </button>
                </form>
              </div>

              <div className="card">
                <h3>Published & Draft Resources ({store.resources.length})</h3>
                <div style={styles.itemList}>
                  {store.resources.map((res) => (
                    <div key={res.id} style={styles.queueItem}>
                      <div>
                        <strong>{res.title}</strong> · <span className="badge badge-provisional">{res.status}</span>
                        <div style={{ fontSize: '0.85rem', color: 'var(--slate-teal)' }}>
                          {res.category} · {res.fileFormat}
                        </div>
                      </div>
                      <div style={{ display: 'flex', gap: '0.4rem' }}>
                        <button
                          type="button"
                          onClick={() =>
                            setResourceStatus(res.id, res.status === 'published' ? 'draft' : 'published')
                          }
                          className="btn btn-secondary btn-sm"
                        >
                          {res.status === 'published' ? 'Unpublish' : 'Publish'}
                        </button>
                        <button
                          type="button"
                          aria-label={`Delete ${res.title}`}
                          onClick={() => deleteResource(res.id)}
                          className="btn btn-secondary btn-sm"
                        >
                          <TrashIcon size={14} />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* TAB 5: GOOD DEEDS MODERATION */}
          {activeTab === 'deeds' && (
            <div className="card">
              <h3>Good Deed Submissions (Moderation Queue)</h3>
              {store.userSubmissions.length === 0 ? (
                <p style={{ margin: '0.5rem 0 0', fontSize: '0.95rem' }}>
                  No good deeds submitted yet.
                </p>
              ) : (
                <div style={styles.itemList}>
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
                        <button
                          type="button"
                          aria-label={`Delete deed in ${sub.suburb} ${sub.postcode}`}
                          title="Permanently delete deed"
                          onClick={() => {
                            if (
                              window.confirm(
                                `Permanently delete this deed from ${sub.suburb}, ${sub.state} ${sub.postcode}? This cannot be undone.`
                              )
                            ) {
                              deleteSubmission(sub.id);
                            }
                          }}
                          className="btn btn-secondary btn-sm"
                        >
                          <TrashIcon size={14} />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* TAB 6: ENQUIRIES */}
          {activeTab === 'enquiries' && (
            <div className="card">
              <h3>Received Contact Enquiries</h3>
              {store.enquiries.length === 0 ? (
                <p style={{ margin: '0.5rem 0 0', fontSize: '0.95rem' }}>
                  No contact enquiries received yet.
                </p>
              ) : (
                <div style={styles.itemList}>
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
          )}
        </div>
      </section>
    </div>
  );
}

const styles: Record<string, CSSProperties> = {
  lockBadge: {
    width: 52,
    height: 52,
    borderRadius: '50%',
    backgroundColor: 'var(--soft-sunlight)',
    display: 'inline-flex',
    alignItems: 'center',
    justifyContent: 'center',
    margin: '0 auto',
  },
  adminTopBar: {
    display: 'flex',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    gap: '1rem',
  },
  tabBar: {
    display: 'flex',
    flexWrap: 'wrap',
    gap: '0.5rem',
    marginTop: '1.5rem',
  },
  cardTitleRow: {
    display: 'flex',
    alignItems: 'center',
    gap: '0.5rem',
    marginBottom: '1rem',
  },
  form: {
    display: 'flex',
    flexDirection: 'column',
    gap: '0.9rem',
  },
  fieldGroup: {
    display: 'flex',
    flexDirection: 'column',
    gap: '0.3rem',
  },
  label: {
    fontFamily: 'var(--font-heading)',
    fontWeight: 600,
    fontSize: '0.9rem',
    color: 'var(--deep-teal)',
  },
  input: {
    width: '100%',
    padding: '0.65rem 0.85rem',
    borderRadius: 'var(--radius-sm)',
    border: '1px solid var(--border-strong)',
    fontSize: '0.95rem',
    fontFamily: 'var(--font-body)',
    color: 'var(--deep-teal)',
    backgroundColor: 'var(--pure-white)',
  },
  textarea: {
    width: '100%',
    padding: '0.65rem 0.85rem',
    borderRadius: 'var(--radius-sm)',
    border: '1px solid var(--border-strong)',
    fontSize: '0.95rem',
    fontFamily: 'var(--font-body)',
    color: 'var(--deep-teal)',
    backgroundColor: 'var(--pure-white)',
    resize: 'vertical',
  },
  helper: {
    fontSize: '0.82rem',
    color: 'var(--slate-teal)',
    margin: 0,
  },
  errorBox: {
    padding: '0.75rem 1rem',
    borderRadius: 'var(--radius-sm)',
    backgroundColor: '#FEF2F2',
    border: '1px solid #FECACA',
    color: '#991B1B',
    fontSize: '0.92rem',
  },
  toggleRow: {
    display: 'flex',
    alignItems: 'center',
    gap: '0.5rem',
    cursor: 'pointer',
    fontSize: '0.95rem',
  },
  itemList: {
    display: 'flex',
    flexDirection: 'column',
    gap: '0.65rem',
    marginTop: '1.25rem',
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
