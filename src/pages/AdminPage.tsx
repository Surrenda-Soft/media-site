import { useEffect, useRef, useState, type CSSProperties, type FormEvent, type KeyboardEvent } from 'react';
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
import { useRouter } from '../router';
import { getAllLoadedLocations, getLocationById } from '../data/australianLocations';
import {
  DEFAULT_HOME_MEDIA_PAIRS_HEADING,
  DEFAULT_HOME_SLIDESHOW_FOLDER_NAME,
  DEFAULT_HOME_SLIDESHOW_HEADING,
  DEFAULT_MEDIA_PAGE_VIDEOS_HEADING,
  isSafeHttpUrl,
  normalizeHomeMediaPairs,
  normalizeHomeSlideshowImages,
  normalizeMediaPageVideos,
  normalizeWebsiteUrl,
} from '../services/campaignRepository';
import { getFirebaseConfig } from '../services/firebaseSnapshotAdapter';
import { isSafeImageSrc, toEmbedVideoUrl, uploadCmsAsset } from '../services/mediaUpload';
import type {
  CampaignResource,
  HomeMediaPairItem,
  MediaCoverageItem,
  MediaPageVideoItem,
  ModerationStatus,
  PublicationStatus,
} from '../types/campaign';

type AdminTab = 'settings' | 'supporters' | 'media' | 'resources' | 'deeds' | 'enquiries';

type ToastState = {
  message: string;
  type: 'success' | 'error';
} | null;

type ConfirmDialogState = {
  title: string;
  message: string;
  confirmLabel: string;
  onConfirm: () => Promise<void> | void;
} | null;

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

const getTodayIsoDate = () => new Date().toISOString().slice(0, 10);

export function AdminPage() {
  const {
    store,
    aggregates,
    stats,
    isLiveFirebase,
    adminSession,
    hasUnsavedChanges,
    unsavedChangeCount,
    signIn,
    signOut,
    setDemoMode,
    resetPrototypeData,
    updateSettings,
    moderateSubmission,
    deleteSubmission,
    addStatement,
    updateStatement,
    setStatementStatus,
    deleteStatement,
    addOrganisation,
    updateOrganisation,
    setOrganisationStatus,
    deleteOrganisation,
    addMediaRelease,
    updateMediaRelease,
    setMediaReleaseStatus,
    deleteMediaRelease,
    setEnquiryDone,
    deleteEnquiry,
    addMediaCoverage,
    updateMediaCoverage,
    setMediaCoverageStatus,
    deleteMediaCoverage,
    addResource,
    updateResource,
    setResourceStatus,
    deleteResource,
    publishLiveSnapshot,
  } = useCampaign();

  const { search } = useRouter();
  const [activeTab, setActiveTab] = useState<AdminTab>(() => {
    const requested = new URLSearchParams(search).get('tab');
    const validTabs: readonly AdminTab[] = ['settings', 'supporters', 'media', 'resources', 'deeds', 'enquiries'];
    return requested && (validTabs as readonly string[]).includes(requested) ? (requested as AdminTab) : 'settings';
  });
  const [loginEmail, setLoginEmail] = useState('');
  const [loginPassword, setLoginPassword] = useState('');
  const [loginError, setLoginError] = useState<string | null>(null);
  const [loggingIn, setLoggingIn] = useState(false);

  const [publishing, setPublishing] = useState(false);
  const [toast, setToast] = useState<ToastState>(null);
  const toastTimerRef = useRef<number | null>(null);

  const [confirmDialog, setConfirmDialog] = useState<ConfirmDialogState>(null);
  const [confirmBusy, setConfirmBusy] = useState(false);
  const cancelDialogBtnRef = useRef<HTMLButtonElement | null>(null);

  const [busyDeedIds, setBusyDeedIds] = useState<Record<string, boolean>>({});

  const tabRefs = useRef<Record<AdminTab, HTMLButtonElement | null>>({
    settings: null,
    supporters: null,
    media: null,
    resources: null,
    deeds: null,
    enquiries: null,
  });

  // Organisation form state
  const [editingOrgId, setEditingOrgId] = useState<string | null>(null);
  const [orgName, setOrgName] = useState('');
  const [orgCategory, setOrgCategory] = useState('Community Organisation');
  const [orgWebsite, setOrgWebsite] = useState('');
  const [orgLogoUrl, setOrgLogoUrl] = useState('');
  const [orgStatus, setOrgStatus] = useState<PublicationStatus>('published');
  const [orgUploading, setOrgUploading] = useState(false);

  // Statement of Support form state
  const [editingStmtId, setEditingStmtId] = useState<string | null>(null);
  const [stmtName, setStmtName] = useState('');
  const [stmtPosition, setStmtPosition] = useState('');
  const [stmtOrg, setStmtOrg] = useState('');
  const [stmtText, setStmtText] = useState('');
  const [stmtPhotoUrl, setStmtPhotoUrl] = useState('');
  const [stmtStatus, setStmtStatus] = useState<PublicationStatus>('published');
  const [stmtUploading, setStmtUploading] = useState(false);

  // Media Release form state
  const [editingRelId, setEditingRelId] = useState<string | null>(null);
  const [relTitle, setRelTitle] = useState('');
  const [relDate, setRelDate] = useState(getTodayIsoDate);
  const [relSummary, setRelSummary] = useState('');
  const [relInputMode, setRelInputMode] = useState<'text' | 'document'>('text');
  const [relContent, setRelContent] = useState('');
  const [relPdfUrl, setRelPdfUrl] = useState('');
  const [relUploading, setRelUploading] = useState(false);
  const [relStatus, setRelStatus] = useState<PublicationStatus>('published');

  // Media Coverage form state
  const [editingCovId, setEditingCovId] = useState<string | null>(null);
  const [covTitle, setCovTitle] = useState('');
  const [covOrg, setCovOrg] = useState('');
  const [covDate, setCovDate] = useState(getTodayIsoDate);
  const [covType, setCovType] = useState<MediaCoverageItem['mediaType']>('Television');
  const [covUrl, setCovUrl] = useState('');
  const [covStatus, setCovStatus] = useState<PublicationStatus>('published');

  // Resource / Video form state
  const [editingResId, setEditingResId] = useState<string | null>(null);
  const [resTitle, setResTitle] = useState('');
  const [resCategory, setResCategory] = useState<CampaignResource['category']>('Videos');
  const [resDesc, setResDesc] = useState('');
  const [resFormat, setResFormat] = useState('Video');
  const [resUrl, setResUrl] = useState('');
  const [resFilename, setResFilename] = useState('');
  const [resStatus, setResStatus] = useState<PublicationStatus>('published');
  const [resUploading, setResUploading] = useState(false);
  const [mediaPairUploadingIdx, setMediaPairUploadingIdx] = useState<number | null>(null);
  const [slideshowSyncing, setSlideshowSyncing] = useState(false);
  const [newSlideUrl, setNewSlideUrl] = useState('');
  const [newSlideAlt, setNewSlideAlt] = useState('');

  const isFirebaseConfigured = Boolean(getFirebaseConfig());

  const notify = (message: string, type: 'success' | 'error' = 'success') => {
    if (toastTimerRef.current !== null) {
      window.clearTimeout(toastTimerRef.current);
    }
    setToast({ message, type });
    toastTimerRef.current = window.setTimeout(() => {
      setToast(null);
      toastTimerRef.current = null;
    }, 5000);
  };

  useEffect(() => {
    return () => {
      if (toastTimerRef.current !== null) {
        window.clearTimeout(toastTimerRef.current);
      }
    };
  }, []);

  useEffect(() => {
    if (!adminSession || !hasUnsavedChanges) return;
    const handleBeforeUnload = (e: BeforeUnloadEvent) => {
      e.preventDefault();
      e.returnValue = '';
    };
    window.addEventListener('beforeunload', handleBeforeUnload);
    return () => window.removeEventListener('beforeunload', handleBeforeUnload);
  }, [adminSession, hasUnsavedChanges]);

  useEffect(() => {
    if (!confirmDialog) return;
    cancelDialogBtnRef.current?.focus();
    const handleKeyDown = (e: globalThis.KeyboardEvent) => {
      if (e.key === 'Escape' && !confirmBusy) {
        setConfirmDialog(null);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [confirmDialog, confirmBusy]);

  const resetOrgForm = () => {
    setEditingOrgId(null);
    setOrgName('');
    setOrgCategory('Community Organisation');
    setOrgWebsite('');
    setOrgLogoUrl('');
    setOrgStatus('published');
  };

  const resetStmtForm = () => {
    setEditingStmtId(null);
    setStmtName('');
    setStmtPosition('');
    setStmtOrg('');
    setStmtText('');
    setStmtPhotoUrl('');
    setStmtStatus('published');
  };

  const resetRelForm = () => {
    setEditingRelId(null);
    setRelTitle('');
    setRelDate(getTodayIsoDate());
    setRelSummary('');
    setRelInputMode('text');
    setRelContent('');
    setRelPdfUrl('');
    setRelUploading(false);
    setRelStatus('published');
  };

  const resetCovForm = () => {
    setEditingCovId(null);
    setCovTitle('');
    setCovOrg('');
    setCovDate(getTodayIsoDate());
    setCovType('Television');
    setCovUrl('');
    setCovStatus('published');
  };

  const resetResForm = () => {
    setEditingResId(null);
    setResTitle('');
    setResCategory('Videos');
    setResDesc('');
    setResFormat('Video');
    setResUrl('');
    setResFilename('');
    setResStatus('published');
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

  const handleSignOutClick = () => {
    if (!hasUnsavedChanges) {
      signOut();
      return;
    }
    setConfirmDialog({
      title: 'Unsaved Changes',
      message: `You have ${unsavedChangeCount} unsaved change${unsavedChangeCount === 1 ? '' : 's'} that have not been published. Sign out anyway?`,
      confirmLabel: 'Sign Out',
      onConfirm: () => {
        signOut();
      },
    });
  };

  const handlePublishSnapshot = async () => {
    setPublishing(true);
    const res = await publishLiveSnapshot();
    setPublishing(false);
    if (res.ok) {
      notify('Published publicSnapshots/site-content.', 'success');
    } else {
      notify(res.error, 'error');
    }
  };

  const handleOrgLogoUpload = async (file: File | undefined) => {
    if (!file) return;
    setOrgUploading(true);
    const res = await uploadCmsAsset(file, 'logos', adminSession);
    setOrgUploading(false);
    if (!res.ok) {
      notify(res.error, 'error');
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
      notify(res.error, 'error');
      return;
    }
    setStmtPhotoUrl(res.url);
    notify(`Uploaded photo (${res.fileFormat}).`);
  };

  const handleMediaReleasePdfUpload = async (file: File | undefined) => {
    if (!file) return;
    setRelUploading(true);
    const res = await uploadCmsAsset(file, 'media-releases', adminSession);
    setRelUploading(false);
    if (!res.ok) {
      notify(res.error, 'error');
      return;
    }
    setRelPdfUrl(res.url);
    notify(`Uploaded media release PDF (${res.fileFormat}).`);
  };

  const handleResourceUpload = async (file: File | undefined) => {
    if (!file) return;
    setResUploading(true);
    const res = await uploadCmsAsset(file, 'resources', adminSession);
    setResUploading(false);
    if (!res.ok) {
      notify(res.error, 'error');
      return;
    }
    setResUrl(res.url);
    setResFormat(res.fileFormat);
    setResFilename(file.name);
    notify(`Uploaded asset (${res.fileFormat}).`);
  };

  const handleModerateDeed = async (id: string, status: ModerationStatus) => {
    setBusyDeedIds((prev) => ({ ...prev, [id]: true }));
    const res = await moderateSubmission(id, status);
    setBusyDeedIds((prev) => {
      const next = { ...prev };
      delete next[id];
      return next;
    });
    if (res.ok) {
      notify(`Good deed ${status === 'approved' ? 'approved' : 'hidden'}.`);
    } else {
      notify(res.error, 'error');
    }
  };

  const handleConfirmDeleteDeed = async (id: string) => {
    setBusyDeedIds((prev) => ({ ...prev, [id]: true }));
    const res = await deleteSubmission(id);
    setBusyDeedIds((prev) => {
      const next = { ...prev };
      delete next[id];
      return next;
    });
    if (res.ok) {
      notify('Good deed permanently deleted.');
    } else {
      notify(res.error, 'error');
    }
  };

  const handleTabKeyDown = (e: KeyboardEvent<HTMLDivElement>) => {
    const currentIndex = TABS.findIndex((t) => t.id === activeTab);
    if (currentIndex === -1) return;
    let nextIndex: number | null = null;
    if (e.key === 'ArrowRight') {
      nextIndex = (currentIndex + 1) % TABS.length;
    } else if (e.key === 'ArrowLeft') {
      nextIndex = (currentIndex - 1 + TABS.length) % TABS.length;
    }
    if (nextIndex !== null) {
      e.preventDefault();
      const nextTab = TABS[nextIndex];
      setActiveTab(nextTab.id);
      tabRefs.current[nextTab.id]?.focus();
    }
  };

  const executeConfirmDialog = async () => {
    if (!confirmDialog || confirmBusy) return;
    setConfirmBusy(true);
    try {
      await confirmDialog.onConfirm();
    } finally {
      setConfirmBusy(false);
      setConfirmDialog(null);
    }
  };

  // Signed-Out Gate
  if (!adminSession) {
    return (
      <div className="admin-console">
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
                  Password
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
                  Firebase is not configured. Set <code>VITE_FIREBASE_PROJECT_ID</code> and{' '}
                  <code>VITE_FIREBASE_API_KEY</code> to enable admin sign-in.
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
  const embedPreview2 = toEmbedVideoUrl(store.settings.storyVideoUrl2 ?? '');
  const embedPreview3 = toEmbedVideoUrl(store.settings.storyVideoUrl3 ?? '');
  const homeMediaPairs = normalizeHomeMediaPairs(store.settings.homeMediaPairs);
  const homeSlideshowImages = normalizeHomeSlideshowImages(store.settings.homeSlideshowImages);
  const mediaPageVideos = normalizeMediaPageVideos(store.settings.mediaPageVideos);

  const updateMediaPageVideo = (index: number, patch: Partial<MediaPageVideoItem>) => {
    const nextVideos = normalizeMediaPageVideos(store.settings.mediaPageVideos);
    nextVideos[index] = { ...nextVideos[index], ...patch };
    updateSettings({ mediaPageVideos: nextVideos });
  };

  const handleSyncSlideshowNow = async () => {
    const firebaseCfg = getFirebaseConfig();
    if (!firebaseCfg || adminSession?.mode !== 'firebase' || !adminSession.idToken) {
      notify('Live Google Drive sync requires Firebase Admin authentication. Use the slide editor below for local previews.', 'error');
      return;
    }
    setSlideshowSyncing(true);
    try {
      const endpoint = `https://australia-southeast1-${firebaseCfg.projectId}.cloudfunctions.net/syncDriveSlideshowNow`;
      const res = await fetch(endpoint, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${adminSession.idToken}`,
        },
        body: JSON.stringify({
          folderId: store.settings.homeSlideshowDriveFolderId ?? '',
          folderName: store.settings.homeSlideshowDriveFolderName ?? DEFAULT_HOME_SLIDESHOW_FOLDER_NAME,
        }),
      });
      const data = (await res.json()) as {
        ok?: boolean;
        error?: string;
        folderId?: string;
        syncedAt?: string;
        slides?: typeof homeSlideshowImages;
        count?: number;
      };
      if (!res.ok || !data.ok) {
        notify(data.error || `Drive sync failed (${res.status}).`, 'error');
        return;
      }
      updateSettings({
        homeSlideshowDriveFolderId: data.folderId ?? store.settings.homeSlideshowDriveFolderId,
        homeSlideshowImages: Array.isArray(data.slides) ? data.slides : homeSlideshowImages,
        homeSlideshowSyncedAt: data.syncedAt ?? new Date().toISOString(),
      });
      notify(`Synced ${data.count ?? 0} slideshow image(s) from Google Drive.`);
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Failed to sync Google Drive slideshow.', 'error');
    } finally {
      setSlideshowSyncing(false);
    }
  };

  const handleAddManualSlide = () => {
    if (!isSafeImageSrc(newSlideUrl)) {
      notify('Enter a valid image URL (https://..., /images/..., or data:image/...).', 'error');
      return;
    }
    const nextSlides = [
      ...homeSlideshowImages,
      {
        id: `manual-${homeSlideshowImages.length + 1}-${encodeURIComponent(newSlideUrl.trim()).slice(-12)}`,
        url: newSlideUrl.trim(),
        alt: newSlideAlt.trim() || 'Good Deed Day community photo',
        order: homeSlideshowImages.length,
      },
    ];
    updateSettings({ homeSlideshowImages: nextSlides });
    setNewSlideUrl('');
    setNewSlideAlt('');
  };

  const updateMediaPair = (index: number, patch: Partial<HomeMediaPairItem>) => {
    const nextPairs = normalizeHomeMediaPairs(store.settings.homeMediaPairs);
    nextPairs[index] = { ...nextPairs[index], ...patch };
    updateSettings({ homeMediaPairs: nextPairs });
  };

  const handleMediaPairPdfUpload = async (index: number, file: File | null) => {
    if (!file) return;
    setMediaPairUploadingIdx(index);
    const result = await uploadCmsAsset(file, 'resources', adminSession);
    setMediaPairUploadingIdx(null);
    if (!result.ok) {
      notify(result.error, 'error');
      return;
    }
    const existingLabel = (homeMediaPairs[index]?.pdfLabel ?? '').trim();
    const derivedLabel = existingLabel || file.name.replace(/\.pdf$/i, '');
    updateMediaPair(index, { pdfUrl: result.url, pdfLabel: derivedLabel });
    notify(`Uploaded PDF for Featured Set ${index + 1}. Click "Save & Publish changes" to publish live.`);
  };

  return (
    <div className="admin-console">
      {/* Sticky Top Admin Action Bar */}
      <div style={styles.stickyActionBar}>
        <div className="container">
          <div style={styles.adminTopBar}>
            <div style={{ minWidth: 0 }}>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.5rem', alignItems: 'center' }}>
                <span className="badge badge-provisional">
                  {adminSession.mode === 'firebase' ? 'Live Admin Console' : 'Local Admin Console'}
                </span>
                {hasUnsavedChanges && (
                  <span className="badge badge-provisional" style={styles.unsavedBadge}>
                    Unsaved changes ({unsavedChangeCount})
                  </span>
                )}
              </div>
              <h1 style={{ marginTop: '0.6rem', marginBottom: '0.25rem' }}>Campaign Content & Moderation</h1>
              <p style={{ margin: 0, fontSize: '0.95rem', color: 'var(--slate-teal)', overflowWrap: 'anywhere' }}>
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
              <button type="button" onClick={handleSignOutClick} className="btn btn-secondary btn-sm">
                <LockIcon size={15} />
                Sign Out
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Navigation Tabs */}
      <section className="section-ivory" style={{ padding: '1.25rem 0' }}>
        <div className="container">
          <div
            style={styles.tabBar}
            role="tablist"
            aria-label="Admin sections"
            onKeyDown={handleTabKeyDown}
          >
            {TABS.map((tab) => (
              <button
                key={tab.id}
                ref={(el) => {
                  tabRefs.current[tab.id] = el;
                }}
                id={`admin-tab-${tab.id}`}
                type="button"
                role="tab"
                aria-selected={activeTab === tab.id}
                aria-controls={`admin-panel-${tab.id}`}
                tabIndex={activeTab === tab.id ? 0 : -1}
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
        <div className="container">
          <div
            role="tabpanel"
            id={`admin-panel-${activeTab}`}
            aria-labelledby={`admin-tab-${activeTab}`}
            style={{ display: 'flex', flexDirection: 'column', gap: '2rem', minWidth: 0 }}
          >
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
                      <label style={styles.toggleRow}>
                        <input
                          type="checkbox"
                          checked={store.settings.showHomeMediaLaunch !== false}
                          onChange={(e) => updateSettings({ showHomeMediaLaunch: e.target.checked })}
                        />
                        <span>Publish National Media Launch section on Home page</span>
                      </label>
                      <label style={styles.toggleRow}>
                        <input
                          type="checkbox"
                          checked={store.settings.showMediaPageLaunch !== false}
                          onChange={(e) => updateSettings({ showMediaPageLaunch: e.target.checked })}
                        />
                        <span>Publish National Media Launch section on Media Centre page</span>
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
                      <div style={styles.fieldGroup}>
                        <label htmlFor="set-video-caption" style={styles.label}>
                          Video 1 Caption (optional)
                        </label>
                        <textarea
                          id="set-video-caption"
                          rows={2}
                          placeholder="Optional caption displayed centered below the first video..."
                          value={store.settings.storyVideoCaption ?? ''}
                          onChange={(e) => updateSettings({ storyVideoCaption: e.target.value })}
                          style={styles.textarea}
                        />
                      </div>
                      <div style={styles.fieldGroup}>
                        <label htmlFor="set-video-url-2" style={styles.label}>
                          Second YouTube or Vimeo URL (optional)
                        </label>
                        <input
                          id="set-video-url-2"
                          type="url"
                          placeholder="https://www.youtube.com/watch?v=... or https://vimeo.com/..."
                          value={store.settings.storyVideoUrl2 ?? ''}
                          onChange={(e) => updateSettings({ storyVideoUrl2: e.target.value })}
                          style={styles.input}
                        />
                        <span style={styles.helper}>
                          {(store.settings.storyVideoUrl2 ?? '').trim()
                            ? embedPreview2
                              ? `Valid embed detected: ${embedPreview2}`
                              : 'Please enter a valid YouTube or Vimeo link.'
                            : 'Optional second homepage video. Displays side-by-side on desktop and stacked on mobile.'}
                        </span>
                      </div>
                      <div style={styles.fieldGroup}>
                        <label htmlFor="set-video-caption-2" style={styles.label}>
                          Video 2 Caption (optional)
                        </label>
                        <textarea
                          id="set-video-caption-2"
                          rows={2}
                          placeholder="Optional caption displayed centered below the second video..."
                          value={store.settings.storyVideoCaption2 ?? ''}
                          onChange={(e) => updateSettings({ storyVideoCaption2: e.target.value })}
                          style={styles.textarea}
                        />
                      </div>
                      <div style={styles.fieldGroup}>
                        <label htmlFor="set-video-url-3" style={styles.label}>
                          Third YouTube or Vimeo URL (optional)
                        </label>
                        <input
                          id="set-video-url-3"
                          type="url"
                          placeholder="https://www.youtube.com/watch?v=... or https://vimeo.com/..."
                          value={store.settings.storyVideoUrl3 ?? ''}
                          onChange={(e) => updateSettings({ storyVideoUrl3: e.target.value })}
                          style={styles.input}
                        />
                        <span style={styles.helper}>
                          {(store.settings.storyVideoUrl3 ?? '').trim()
                            ? embedPreview3
                              ? `Valid embed detected: ${embedPreview3}`
                              : 'Please enter a valid YouTube or Vimeo link.'
                            : 'Optional third homepage video. Displays side-by-side on desktop and stacked on mobile.'}
                        </span>
                      </div>
                      <div style={styles.fieldGroup}>
                        <label htmlFor="set-video-caption-3" style={styles.label}>
                          Video 3 Caption (optional)
                        </label>
                        <textarea
                          id="set-video-caption-3"
                          rows={2}
                          placeholder="Optional caption displayed centered below the third video..."
                          value={store.settings.storyVideoCaption3 ?? ''}
                          onChange={(e) => updateSettings({ storyVideoCaption3: e.target.value })}
                          style={styles.textarea}
                        />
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
                  <h3 style={styles.cardIconTitle}>
                    <UploadIcon size={18} />
                    Homepage Featured Video & PDF Sets
                  </h3>
                  <p style={{ fontSize: '0.92rem', color: 'var(--slate-teal)', marginTop: 0 }}>
                    Configure 0 to 3 sets. Each set displays a portrait video and PDF document side by side on the
                    landing page between Founding Members and The Good Deed Day Story. When no videos or PDFs are
                    configured, the section is hidden automatically.
                  </p>
                  <div style={{ ...styles.fieldGroup, marginBottom: '1.25rem' }}>
                    <label htmlFor="set-media-pairs-heading" style={styles.label}>
                      Section Heading
                    </label>
                    <input
                      id="set-media-pairs-heading"
                      type="text"
                      placeholder={DEFAULT_HOME_MEDIA_PAIRS_HEADING}
                      value={store.settings.homeMediaPairsHeading ?? DEFAULT_HOME_MEDIA_PAIRS_HEADING}
                      onChange={(e) => updateSettings({ homeMediaPairsHeading: e.target.value })}
                      style={styles.input}
                    />
                    <span style={styles.helper}>
                      Displayed above the featured video &amp; PDF sets on the landing page (defaults to &quot;
                      {DEFAULT_HOME_MEDIA_PAIRS_HEADING}&quot; if left blank).
                    </span>
                  </div>
                  <div className="grid-3">
                    {homeMediaPairs.map((pair, idx) => {
                      const pairEmbed = toEmbedVideoUrl(pair.videoUrl);
                      const isUploading = mediaPairUploadingIdx === idx;
                      return (
                        <div
                          key={`media-pair-${idx}`}
                          style={{
                            padding: '1rem',
                            backgroundColor: 'var(--warm-ivory)',
                            borderRadius: 'var(--radius-md)',
                            border: '1px solid var(--border-subtle)',
                          }}
                        >
                          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.65rem' }}>
                            <strong style={{ color: 'var(--deep-teal)' }}>Set {idx + 1} (Optional)</strong>
                            {(pair.videoUrl.trim() || pair.pdfUrl.trim() || (pair.pdfLabel ?? '').trim()) && (
                              <button
                                type="button"
                                className="btn btn-secondary btn-sm"
                                onClick={() => updateMediaPair(idx, { videoUrl: '', pdfUrl: '', pdfLabel: '' })}
                              >
                                Clear
                              </button>
                            )}
                          </div>
                          <div style={styles.formStack}>
                            <div style={styles.fieldGroup}>
                              <label htmlFor={`set-media-pair-video-${idx}`} style={styles.label}>
                                Portrait Video URL
                              </label>
                              <input
                                id={`set-media-pair-video-${idx}`}
                                type="url"
                                placeholder="https://www.youtube.com/shorts/..."
                                value={pair.videoUrl}
                                onChange={(e) => updateMediaPair(idx, { videoUrl: e.target.value })}
                                style={styles.input}
                              />
                              <span style={styles.helper}>
                                {pair.videoUrl.trim()
                                  ? pairEmbed
                                    ? `Valid embed: ${pairEmbed}`
                                    : 'Enter a valid YouTube Shorts/video or Vimeo URL.'
                                  : 'Optional YouTube Shorts or Vimeo portrait video.'}
                              </span>
                            </div>

                            <div style={styles.fieldGroup}>
                              <label htmlFor={`set-media-pair-pdf-${idx}`} style={styles.label}>
                                PDF Document URL
                              </label>
                              <input
                                id={`set-media-pair-pdf-${idx}`}
                                type="text"
                                placeholder="/documents/... or https://..."
                                value={pair.pdfUrl}
                                onChange={(e) => updateMediaPair(idx, { pdfUrl: e.target.value })}
                                style={styles.input}
                              />
                              <label style={{ ...styles.helper, display: 'inline-flex', alignItems: 'center', gap: '0.4rem', marginTop: '0.35rem', cursor: 'pointer' }}>
                                <span className="btn btn-secondary btn-sm">
                                  {isUploading ? 'Uploading...' : 'Upload PDF'}
                                </span>
                                <input
                                  type="file"
                                  accept="application/pdf"
                                  disabled={isUploading}
                                  onChange={(e) => {
                                    const file = e.target.files?.[0] ?? null;
                                    void handleMediaPairPdfUpload(idx, file);
                                    e.target.value = '';
                                  }}
                                  style={{ display: 'none' }}
                                />
                              </label>
                            </div>

                            <div style={styles.fieldGroup}>
                              <label htmlFor={`set-media-pair-label-${idx}`} style={styles.label}>
                                PDF Button Label (optional)
                              </label>
                              <input
                                id={`set-media-pair-label-${idx}`}
                                type="text"
                                placeholder="Open PDF Document"
                                value={pair.pdfLabel ?? ''}
                                onChange={(e) => updateMediaPair(idx, { pdfLabel: e.target.value })}
                                style={styles.input}
                              />
                            </div>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>

                <div className="card">
                  <h3 style={styles.cardIconTitle}>
                    <SettingsIcon size={18} />
                    Homepage Photo Slideshow (Google Drive)
                  </h3>
                  <p style={{ fontSize: '0.92rem', color: 'var(--slate-teal)', marginTop: 0 }}>
                    Cyclic 3-second right-to-left slideshow positioned above OneMitzvah on the landing page, synced from
                    your private Google Drive folder (<code>Good Deed Day Media</code>) via Firebase Storage.
                  </p>

                  <div style={styles.formStack}>
                    <label style={styles.toggleRow}>
                      <input
                        id="set-slideshow-enabled"
                        type="checkbox"
                        checked={Boolean(store.settings.showHomeSlideshow)}
                        onChange={(e) => updateSettings({ showHomeSlideshow: e.target.checked })}
                      />
                      <span>Show Homepage Photo Slideshow above OneMitzvah</span>
                    </label>

                    <label style={styles.toggleRow}>
                      <input
                        id="set-slideshow-prevent-download"
                        type="checkbox"
                        checked={store.settings.homeSlideshowPreventDownload !== false}
                        onChange={(e) => updateSettings({ homeSlideshowPreventDownload: e.target.checked })}
                      />
                      <span>Enable download deterrence (block right-click, drag, long-press &amp; add shield overlay)</span>
                    </label>

                    <div className="grid-2">
                      <div style={styles.fieldGroup}>
                        <label htmlFor="set-slideshow-heading" style={styles.label}>
                          Section Heading
                        </label>
                        <input
                          id="set-slideshow-heading"
                          type="text"
                          placeholder={DEFAULT_HOME_SLIDESHOW_HEADING}
                          value={store.settings.homeSlideshowHeading ?? DEFAULT_HOME_SLIDESHOW_HEADING}
                          onChange={(e) => updateSettings({ homeSlideshowHeading: e.target.value })}
                          style={styles.input}
                        />
                      </div>

                      <div style={styles.fieldGroup}>
                        <label htmlFor="set-slideshow-folder-name" style={styles.label}>
                          Google Drive Folder Name
                        </label>
                        <input
                          id="set-slideshow-folder-name"
                          type="text"
                          placeholder={DEFAULT_HOME_SLIDESHOW_FOLDER_NAME}
                          value={store.settings.homeSlideshowDriveFolderName ?? DEFAULT_HOME_SLIDESHOW_FOLDER_NAME}
                          onChange={(e) => updateSettings({ homeSlideshowDriveFolderName: e.target.value })}
                          style={styles.input}
                        />
                      </div>
                    </div>

                    <div style={styles.fieldGroup}>
                      <label htmlFor="set-slideshow-folder-id" style={styles.label}>
                        Google Drive Folder ID (optional — auto-resolved by name if blank)
                      </label>
                      <input
                        id="set-slideshow-folder-id"
                        type="text"
                        placeholder="e.g. 1AbC..."
                        value={store.settings.homeSlideshowDriveFolderId ?? ''}
                        onChange={(e) => updateSettings({ homeSlideshowDriveFolderId: e.target.value })}
                        style={styles.input}
                      />
                    </div>

                    <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: '0.75rem' }}>
                      <button
                        type="button"
                        disabled={slideshowSyncing}
                        onClick={handleSyncSlideshowNow}
                        className="btn btn-primary btn-sm"
                      >
                        {slideshowSyncing ? 'Syncing from Google Drive...' : 'Sync from Google Drive Now'}
                      </button>
                      <span style={styles.helper}>
                        {homeSlideshowImages.length} slide(s) configured
                        {store.settings.homeSlideshowSyncedAt
                          ? ` · Last synced: ${store.settings.homeSlideshowSyncedAt}`
                          : ''}
                      </span>
                    </div>

                    <div
                      style={{
                        padding: '1rem',
                        backgroundColor: 'var(--warm-ivory)',
                        borderRadius: 'var(--radius-md)',
                        border: '1px solid var(--border-subtle)',
                      }}
                    >
                      <strong style={{ display: 'block', marginBottom: '0.6rem', color: 'var(--deep-teal)' }}>
                        Slideshow Images ({homeSlideshowImages.length})
                      </strong>
                      <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.5rem', marginBottom: '0.75rem' }}>
                        <input
                          id="set-slideshow-new-url"
                          type="text"
                          placeholder="/images/... or https://..."
                          value={newSlideUrl}
                          onChange={(e) => setNewSlideUrl(e.target.value)}
                          style={{ ...styles.input, flex: '2 1 220px' }}
                        />
                        <input
                          id="set-slideshow-new-alt"
                          type="text"
                          placeholder="Alt description (optional)"
                          value={newSlideAlt}
                          onChange={(e) => setNewSlideAlt(e.target.value)}
                          style={{ ...styles.input, flex: '1 1 160px' }}
                        />
                        <button type="button" onClick={handleAddManualSlide} className="btn btn-secondary btn-sm">
                          <PlusIcon size={14} />
                          Add Slide
                        </button>
                      </div>
                      {homeSlideshowImages.length > 0 && (
                        <div style={{ display: 'flex', flexDirection: 'column', gap: '0.45rem' }}>
                          {homeSlideshowImages.map((slide, idx) => (
                            <div
                              key={slide.id}
                              style={{
                                display: 'flex',
                                alignItems: 'center',
                                justifyContent: 'space-between',
                                gap: '0.5rem',
                                fontSize: '0.86rem',
                                backgroundColor: '#FFFFFF',
                                padding: '0.4rem 0.65rem',
                                borderRadius: 'var(--radius-sm)',
                                border: '1px solid var(--border-subtle)',
                              }}
                            >
                              <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                                {idx + 1}. {slide.alt} ({slide.url})
                              </span>
                              <button
                                type="button"
                                className="btn btn-secondary btn-sm"
                                onClick={() =>
                                  updateSettings({
                                    homeSlideshowImages: homeSlideshowImages.filter((s) => s.id !== slide.id),
                                  })
                                }
                              >
                                <TrashIcon size={13} />
                                Remove
                              </button>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  </div>
                </div>

                <div className="card">
                  <h3 style={styles.cardIconTitle}>
                    <SettingsIcon size={18} />
                    Media Page Videos (4 Rows × 2 Videos)
                  </h3>
                  <p style={{ fontSize: '0.92rem', color: 'var(--slate-teal)', marginTop: 0 }}>
                    Configure up to 4 rows of 2 YouTube or Vimeo videos (8 slots total) displayed above the photo
                    slideshow on the Media page. Empty rows and slots are hidden automatically.
                  </p>
                  <div style={{ ...styles.fieldGroup, marginBottom: '1.25rem' }}>
                    <label htmlFor="set-media-videos-heading" style={styles.label}>
                      Section Heading
                    </label>
                    <input
                      id="set-media-videos-heading"
                      type="text"
                      placeholder={DEFAULT_MEDIA_PAGE_VIDEOS_HEADING}
                      value={store.settings.mediaPageVideosHeading ?? DEFAULT_MEDIA_PAGE_VIDEOS_HEADING}
                      onChange={(e) => updateSettings({ mediaPageVideosHeading: e.target.value })}
                      style={styles.input}
                    />
                  </div>

                  <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
                    {[0, 1, 2, 3].map((rowIdx) => (
                      <div
                        key={`media-video-row-${rowIdx}`}
                        style={{
                          padding: '1rem',
                          backgroundColor: 'var(--warm-ivory)',
                          borderRadius: 'var(--radius-md)',
                          border: '1px solid var(--border-subtle)',
                        }}
                      >
                        <strong style={{ display: 'block', marginBottom: '0.75rem', color: 'var(--deep-teal)' }}>
                          Row {rowIdx + 1}
                        </strong>
                        <div className="grid-2">
                          {[0, 1].map((colIdx) => {
                            const idx = rowIdx * 2 + colIdx;
                            const item = mediaPageVideos[idx];
                            const embed = toEmbedVideoUrl(item.url);
                            return (
                              <div key={`media-video-slot-${idx}`} style={styles.formStack}>
                                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                                  <span style={{ fontWeight: 700, fontSize: '0.9rem', color: 'var(--deep-teal)' }}>
                                    Video {idx + 1} (Optional)
                                  </span>
                                  {(item.url.trim() || (item.caption ?? '').trim()) && (
                                    <button
                                      type="button"
                                      className="btn btn-secondary btn-sm"
                                      onClick={() => updateMediaPageVideo(idx, { url: '', caption: '' })}
                                    >
                                      Clear
                                    </button>
                                  )}
                                </div>
                                <div style={styles.fieldGroup}>
                                  <label htmlFor={`set-media-video-url-${idx}`} style={styles.label}>
                                    YouTube or Vimeo URL
                                  </label>
                                  <input
                                    id={`set-media-video-url-${idx}`}
                                    type="url"
                                    placeholder="https://www.youtube.com/watch?v=... or https://youtu.be/..."
                                    value={item.url}
                                    onChange={(e) => updateMediaPageVideo(idx, { url: e.target.value })}
                                    style={styles.input}
                                  />
                                  <span style={styles.helper}>
                                    {item.url.trim()
                                      ? embed
                                        ? `Valid embed detected: ${embed}`
                                        : 'Please enter a valid YouTube or Vimeo link.'
                                      : 'Paste any standard YouTube, Shorts, or Vimeo link.'}
                                  </span>
                                </div>
                                <div style={styles.fieldGroup}>
                                  <label htmlFor={`set-media-video-caption-${idx}`} style={styles.label}>
                                    Caption (optional)
                                  </label>
                                  <textarea
                                    id={`set-media-video-caption-${idx}`}
                                    rows={2}
                                    placeholder="Optional multiline caption below video..."
                                    value={item.caption ?? ''}
                                    onChange={(e) => updateMediaPageVideo(idx, { caption: e.target.value })}
                                    style={styles.textarea}
                                  />
                                </div>
                              </div>
                            );
                          })}
                        </div>
                      </div>
                    ))}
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
                  <h3>{editingOrgId ? 'Edit Supporting Organisation' : 'Add Supporting Organisation'}</h3>
                  <form
                    onSubmit={(e) => {
                      e.preventDefault();
                      if (!orgName.trim()) {
                        notify('Organisation name is required.', 'error');
                        return;
                      }
                      const normalizedWebsite = normalizeWebsiteUrl(orgWebsite);
                      if (normalizedWebsite === null) {
                        notify('Please enter a valid website address (e.g. example.org.au or https://example.org.au).', 'error');
                        return;
                      }
                      const payload = {
                        name: orgName.trim(),
                        category: orgCategory.trim() || 'Community',
                        website: normalizedWebsite || undefined,
                        logoUrl: orgLogoUrl.trim() || undefined,
                        status: orgStatus,
                      };
                      if (editingOrgId) {
                        updateOrganisation(editingOrgId, payload);
                        resetOrgForm();
                        notify('Supporting organisation updated.');
                      } else {
                        addOrganisation(payload);
                        resetOrgForm();
                        notify('Supporting organisation added.');
                      }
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
                        type="text"
                        inputMode="url"
                        placeholder="example.org.au or https://example.org.au"
                        value={orgWebsite}
                        onChange={(e) => setOrgWebsite(e.target.value)}
                        style={styles.input}
                      />
                    </div>
                    <div style={styles.fieldGroup}>
                      <label htmlFor="org-logo-file" style={styles.label}>
                        Upload Logo (PNG, SVG, JPG, WebP) or Paste URL
                      </label>
                      <div style={styles.uploadRow}>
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
                          style={{ ...styles.input, flex: '1 1 180px', minWidth: 0 }}
                        />
                      </div>
                      {orgLogoUrl && isSafeImageSrc(orgLogoUrl) && (
                        <div
                          style={{
                            marginTop: '0.4rem',
                            padding: '0.5rem',
                            borderRadius: 'var(--radius-sm)',
                            backgroundColor: 'var(--warm-ivory)',
                            border: '1px solid var(--border-subtle)',
                            display: 'inline-flex',
                            alignItems: 'center',
                            gap: '0.65rem',
                          }}
                        >
                          <img
                            src={orgLogoUrl}
                            alt="Organisation logo preview"
                            style={{ maxHeight: 52, maxWidth: 120, width: 'auto', objectFit: 'contain' }}
                          />
                          <button
                            type="button"
                            onClick={() => setOrgLogoUrl('')}
                            className="btn btn-secondary btn-sm"
                          >
                            Remove
                          </button>
                        </div>
                      )}
                    </div>
                    <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.5rem' }}>
                      <button type="submit" className="btn btn-primary btn-sm">
                        {!editingOrgId && <PlusIcon size={16} />}
                        {editingOrgId ? 'Save Changes' : 'Add Organisation'}
                      </button>
                      {editingOrgId && (
                        <button type="button" onClick={resetOrgForm} className="btn btn-secondary btn-sm">
                          Cancel Edit
                        </button>
                      )}
                    </div>
                  </form>

                  <div style={styles.itemList}>
                    {store.organisations.map((org) => (
                      <div key={org.id} style={styles.queueItem}>
                        <div style={{ ...styles.queueItemContent, display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
                          {org.logoUrl && isSafeImageSrc(org.logoUrl) && (
                            <img
                              src={org.logoUrl}
                              alt={`${org.name} logo`}
                              style={{
                                width: 52,
                                height: 36,
                                objectFit: 'contain',
                                borderRadius: 'var(--radius-sm)',
                                backgroundColor: '#FFFFFF',
                                border: '1px solid var(--border-subtle)',
                                padding: '2px',
                                flexShrink: 0,
                              }}
                            />
                          )}
                          <div>
                            <strong>{org.name}</strong> · <span className="badge badge-provisional">{org.status}</span>
                            <div style={{ fontSize: '0.85rem', color: 'var(--slate-teal)' }}>{org.category}</div>
                          </div>
                        </div>
                        <div style={styles.queueActions}>
                          <button
                            type="button"
                            onClick={() => {
                              setEditingOrgId(org.id);
                              setOrgName(org.name);
                              setOrgCategory(org.category);
                              setOrgWebsite(org.website ?? '');
                              setOrgLogoUrl(org.logoUrl ?? '');
                              setOrgStatus(org.status);
                            }}
                            className="btn btn-secondary btn-sm"
                          >
                            Edit
                          </button>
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
                            onClick={() =>
                              setConfirmDialog({
                                title: 'Delete Organisation',
                                message: `Delete "${org.name}" from Supporting Organisations?`,
                                confirmLabel: 'Confirm Delete',
                                onConfirm: () => {
                                  deleteOrganisation(org.id);
                                  if (editingOrgId === org.id) resetOrgForm();
                                  notify(`Deleted ${org.name}.`);
                                },
                              })
                            }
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
                  <h3>{editingStmtId ? 'Edit Statement of Support' : 'Add Statement of Support'}</h3>
                  <form
                    onSubmit={(e) => {
                      e.preventDefault();
                      if (!stmtName.trim() || !stmtText.trim()) {
                        notify('Leader name and statement text are required.', 'error');
                        return;
                      }
                      const payload = {
                        fullName: stmtName.trim(),
                        position: stmtPosition.trim() || 'Community Leader',
                        organisation: stmtOrg.trim() || 'Australia',
                        statement: stmtText.trim(),
                        photoUrl: stmtPhotoUrl.trim() || undefined,
                        status: stmtStatus,
                      };
                      if (editingStmtId) {
                        updateStatement(editingStmtId, payload);
                        resetStmtForm();
                        notify('Statement of Support updated.');
                      } else {
                        addStatement(payload);
                        resetStmtForm();
                        notify('Statement of Support added.');
                      }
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
                      <div style={styles.uploadRow}>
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
                          style={{ ...styles.input, flex: '1 1 180px', minWidth: 0 }}
                        />
                      </div>
                      {stmtPhotoUrl && isSafeImageSrc(stmtPhotoUrl) && (
                        <div
                          style={{
                            marginTop: '0.4rem',
                            padding: '0.5rem',
                            borderRadius: 'var(--radius-sm)',
                            backgroundColor: 'var(--warm-ivory)',
                            border: '1px solid var(--border-subtle)',
                            display: 'inline-flex',
                            alignItems: 'center',
                            gap: '0.65rem',
                          }}
                        >
                          <img
                            src={stmtPhotoUrl}
                            alt="Leader headshot preview"
                            style={{ width: 56, height: 56, borderRadius: '50%', objectFit: 'cover' }}
                          />
                          <button
                            type="button"
                            onClick={() => setStmtPhotoUrl('')}
                            className="btn btn-secondary btn-sm"
                          >
                            Remove
                          </button>
                        </div>
                      )}
                    </div>
                    <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.5rem' }}>
                      <button type="submit" className="btn btn-primary btn-sm">
                        {!editingStmtId && <PlusIcon size={16} />}
                        {editingStmtId ? 'Save Changes' : 'Add Statement'}
                      </button>
                      {editingStmtId && (
                        <button type="button" onClick={resetStmtForm} className="btn btn-secondary btn-sm">
                          Cancel Edit
                        </button>
                      )}
                    </div>
                  </form>

                  <div style={styles.itemList}>
                    {store.statements.map((st) => (
                      <div key={st.id} style={styles.queueItem}>
                        <div style={{ ...styles.queueItemContent, display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
                          {st.photoUrl && isSafeImageSrc(st.photoUrl) && (
                            <img
                              src={st.photoUrl}
                              alt={`${st.fullName} headshot`}
                              style={{
                                width: 44,
                                height: 44,
                                borderRadius: '50%',
                                objectFit: 'cover',
                                border: '1px solid var(--border-subtle)',
                                flexShrink: 0,
                              }}
                            />
                          )}
                          <div>
                            <strong>{st.fullName}</strong> · <span className="badge badge-provisional">{st.status}</span>
                            <div style={{ fontSize: '0.85rem', color: 'var(--slate-teal)' }}>
                              {st.position} · {st.organisation}
                            </div>
                          </div>
                        </div>
                        <div style={styles.queueActions}>
                          <button
                            type="button"
                            onClick={() => {
                              setEditingStmtId(st.id);
                              setStmtName(st.fullName);
                              setStmtPosition(st.position);
                              setStmtOrg(st.organisation);
                              setStmtText(st.statement);
                              setStmtPhotoUrl(st.photoUrl ?? '');
                              setStmtStatus(st.status);
                            }}
                            className="btn btn-secondary btn-sm"
                          >
                            Edit
                          </button>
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
                            onClick={() =>
                              setConfirmDialog({
                                title: 'Delete Statement',
                                message: `Delete the statement by ${st.fullName}?`,
                                confirmLabel: 'Confirm Delete',
                                onConfirm: () => {
                                  deleteStatement(st.id);
                                  if (editingStmtId === st.id) resetStmtForm();
                                  notify(`Deleted statement by ${st.fullName}.`);
                                },
                              })
                            }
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
                  <h3>{editingRelId ? 'Edit Media Release' : 'Add Media Release'}</h3>
                  <form
                    onSubmit={(e) => {
                      e.preventDefault();
                      const hasBody =
                        relInputMode === 'text' ? Boolean(relContent.trim()) : Boolean(relPdfUrl.trim());
                      if (!relTitle.trim() || !relSummary.trim() || !hasBody) {
                        notify(
                          relInputMode === 'text'
                            ? 'Title, summary, and full release text are required.'
                            : 'Title, summary, and an uploaded PDF document are required.',
                          'error'
                        );
                        return;
                      }
                      const payload = {
                        title: relTitle.trim(),
                        publishedAt: relDate,
                        summary: relSummary.trim(),
                        fullContent: relInputMode === 'text' ? relContent.trim() : '',
                        pdfUrl: relInputMode === 'document' ? relPdfUrl.trim() : undefined,
                        status: relStatus,
                      };
                      if (editingRelId) {
                        updateMediaRelease(editingRelId, payload);
                        resetRelForm();
                        notify('Media release updated.');
                      } else {
                        addMediaRelease(payload);
                        resetRelForm();
                        notify('Media release added.');
                      }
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
                      <span style={styles.label}>Release Format *</span>
                      <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.5rem' }}>
                        <button
                          type="button"
                          onClick={() => setRelInputMode('text')}
                          className={relInputMode === 'text' ? 'btn btn-primary btn-sm' : 'btn btn-secondary btn-sm'}
                        >
                          Full Release Text
                        </button>
                        <button
                          type="button"
                          onClick={() => setRelInputMode('document')}
                          className={relInputMode === 'document' ? 'btn btn-primary btn-sm' : 'btn btn-secondary btn-sm'}
                        >
                          Upload a Document
                        </button>
                      </div>
                    </div>
                    {relInputMode === 'text' ? (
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
                    ) : (
                      <div style={styles.fieldGroup}>
                        <label htmlFor="rel-pdf" style={styles.label}>
                          Media Release PDF *
                        </label>
                        <label className="btn btn-secondary btn-sm" style={{ cursor: 'pointer', width: '100%' }}>
                          <UploadIcon size={15} />
                          {relUploading ? 'Uploading...' : 'Upload PDF Document'}
                          <input
                            id="rel-pdf"
                            type="file"
                            accept="application/pdf"
                            style={{ display: 'none' }}
                            onChange={(e) => {
                              void handleMediaReleasePdfUpload(e.target.files?.[0]);
                              e.target.value = '';
                            }}
                          />
                        </label>
                        {relPdfUrl && (
                          <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: '0.5rem', marginTop: '0.35rem', fontSize: '0.85rem' }}>
                            <a href={relPdfUrl} target="_blank" rel="noopener noreferrer">
                              View uploaded PDF
                            </a>
                            <button
                              type="button"
                              onClick={() => setRelPdfUrl('')}
                              className="btn btn-secondary btn-sm"
                            >
                              Clear
                            </button>
                          </div>
                        )}
                      </div>
                    )}
                    <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.5rem' }}>
                      <button type="submit" className="btn btn-primary btn-sm">
                        {!editingRelId && <PlusIcon size={16} />}
                        {editingRelId ? 'Save Changes' : 'Add Media Release'}
                      </button>
                      {editingRelId && (
                        <button type="button" onClick={resetRelForm} className="btn btn-secondary btn-sm">
                          Cancel Edit
                        </button>
                      )}
                    </div>
                  </form>

                  <div style={styles.itemList}>
                    {store.mediaReleases.map((rel) => (
                      <div key={rel.id} style={styles.queueItem}>
                        <div style={styles.queueItemContent}>
                          <strong>{rel.title}</strong> · <span className="badge badge-provisional">{rel.status}</span>
                          <div style={{ fontSize: '0.85rem', color: 'var(--slate-teal)' }}>{rel.publishedAt}</div>
                        </div>
                        <div style={styles.queueActions}>
                          <button
                            type="button"
                            onClick={() => {
                              setEditingRelId(rel.id);
                              setRelTitle(rel.title);
                              setRelDate(rel.publishedAt);
                              setRelSummary(rel.summary);
                              setRelContent(rel.fullContent);
                              setRelPdfUrl(rel.pdfUrl ?? '');
                              setRelInputMode(rel.pdfUrl && !rel.fullContent ? 'document' : 'text');
                              setRelStatus(rel.status);
                            }}
                            className="btn btn-secondary btn-sm"
                          >
                            Edit
                          </button>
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
                            onClick={() =>
                              setConfirmDialog({
                                title: 'Delete Media Release',
                                message: `Delete media release "${rel.title}"?`,
                                confirmLabel: 'Confirm Delete',
                                onConfirm: () => {
                                  deleteMediaRelease(rel.id);
                                  if (editingRelId === rel.id) resetRelForm();
                                  notify(`Deleted ${rel.title}.`);
                                },
                              })
                            }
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
                  <h3>{editingCovId ? 'Edit Media Coverage Link' : 'Add Media Coverage Link'}</h3>
                  <form
                    onSubmit={(e) => {
                      e.preventDefault();
                      if (!covTitle.trim() || !covOrg.trim() || !isSafeHttpUrl(covUrl)) {
                        notify('Title, outlet, and a valid https:// URL are required.', 'error');
                        return;
                      }
                      const payload = {
                        title: covTitle.trim(),
                        organisation: covOrg.trim(),
                        publishedAt: covDate,
                        mediaType: covType,
                        externalUrl: covUrl.trim(),
                        status: covStatus,
                      };
                      if (editingCovId) {
                        updateMediaCoverage(editingCovId, payload);
                        resetCovForm();
                        notify('Media coverage updated.');
                      } else {
                        addMediaCoverage(payload);
                        resetCovForm();
                        notify('Media coverage added.');
                      }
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
                    <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.5rem' }}>
                      <button type="submit" className="btn btn-primary btn-sm">
                        {!editingCovId && <PlusIcon size={16} />}
                        {editingCovId ? 'Save Changes' : 'Add Coverage'}
                      </button>
                      {editingCovId && (
                        <button type="button" onClick={resetCovForm} className="btn btn-secondary btn-sm">
                          Cancel Edit
                        </button>
                      )}
                    </div>
                  </form>

                  <div style={styles.itemList}>
                    {store.mediaCoverage.map((item) => (
                      <div key={item.id} style={styles.queueItem}>
                        <div style={styles.queueItemContent}>
                          <strong>{item.title}</strong> · <span className="badge badge-provisional">{item.status}</span>
                          <div style={{ fontSize: '0.85rem', color: 'var(--slate-teal)' }}>
                            {item.organisation} · {item.mediaType}
                          </div>
                        </div>
                        <div style={styles.queueActions}>
                          <button
                            type="button"
                            onClick={() => {
                              setEditingCovId(item.id);
                              setCovTitle(item.title);
                              setCovOrg(item.organisation);
                              setCovDate(item.publishedAt);
                              setCovType(item.mediaType);
                              setCovUrl(item.externalUrl);
                              setCovStatus(item.status);
                            }}
                            className="btn btn-secondary btn-sm"
                          >
                            Edit
                          </button>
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
                            onClick={() =>
                              setConfirmDialog({
                                title: 'Delete Media Coverage',
                                message: `Delete media coverage item "${item.title}"?`,
                                confirmLabel: 'Confirm Delete',
                                onConfirm: () => {
                                  deleteMediaCoverage(item.id);
                                  if (editingCovId === item.id) resetCovForm();
                                  notify(`Deleted ${item.title}.`);
                                },
                              })
                            }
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
                  <h3>{editingResId ? 'Edit Resource or Video' : 'Add Resource or Video'}</h3>
                  <form
                    onSubmit={(e) => {
                      e.preventDefault();
                      if (!resTitle.trim() || !resDesc.trim() || !resUrl.trim()) {
                        notify('Title, description, and a file upload or URL are required.', 'error');
                        return;
                      }
                      const payload = {
                        title: resTitle.trim(),
                        category: resCategory,
                        description: resDesc.trim(),
                        fileFormat: resFormat.trim() || 'PDF',
                        downloadUrl: resUrl.trim(),
                        downloadFilename: resFilename.trim() || undefined,
                        status: resStatus,
                      };
                      if (editingResId) {
                        updateResource(editingResId, payload);
                        resetResForm();
                        notify('Campaign resource updated.');
                      } else {
                        addResource(payload);
                        resetResForm();
                        notify('Campaign resource added.');
                      }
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
                    <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.5rem' }}>
                      <button type="submit" className="btn btn-primary btn-sm">
                        {!editingResId && <PlusIcon size={16} />}
                        {editingResId ? 'Save Changes' : 'Add Resource'}
                      </button>
                      {editingResId && (
                        <button type="button" onClick={resetResForm} className="btn btn-secondary btn-sm">
                          Cancel Edit
                        </button>
                      )}
                    </div>
                  </form>
                </div>

                <div className="card">
                  <h3>Published & Draft Resources ({store.resources.length})</h3>
                  <div style={styles.itemList}>
                    {store.resources.map((res) => (
                      <div key={res.id} style={styles.queueItem}>
                        <div style={styles.queueItemContent}>
                          <strong>{res.title}</strong> · <span className="badge badge-provisional">{res.status}</span>
                          <div style={{ fontSize: '0.85rem', color: 'var(--slate-teal)' }}>
                            {res.category} · {res.fileFormat}
                          </div>
                        </div>
                        <div style={styles.queueActions}>
                          <button
                            type="button"
                            onClick={() => {
                              setEditingResId(res.id);
                              setResTitle(res.title);
                              setResCategory(res.category);
                              setResDesc(res.description);
                              setResFormat(res.fileFormat);
                              setResUrl(res.downloadUrl ?? '');
                              setResFilename(res.downloadFilename ?? '');
                              setResStatus(res.status);
                            }}
                            className="btn btn-secondary btn-sm"
                          >
                            Edit
                          </button>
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
                            onClick={() =>
                              setConfirmDialog({
                                title: 'Delete Resource',
                                message: `Delete resource "${res.title}"?`,
                                confirmLabel: 'Confirm Delete',
                                onConfirm: () => {
                                  deleteResource(res.id);
                                  if (editingResId === res.id) resetResForm();
                                  notify(`Deleted ${res.title}.`);
                                },
                              })
                            }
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
                {store.userSubmissions.length >= 100 && (
                  <p style={styles.truncationNotice}>
                    Showing the most recent {store.userSubmissions.length} submissions (display limit reached).
                  </p>
                )}
                {store.userSubmissions.length === 0 ? (
                  <p style={{ margin: '0.5rem 0 0', fontSize: '0.95rem' }}>
                    No good deeds submitted yet.
                  </p>
                ) : (
                  <div style={styles.itemList}>
                    {store.userSubmissions.map((sub) => {
                      const resolvedSuburb = getLocationById(sub.localityId)?.suburb ?? sub.suburb;
                      const isBusy = Boolean(busyDeedIds[sub.id]);
                      return (
                        <div key={sub.id} style={styles.queueItem}>
                          <div style={styles.queueItemContent}>
                            <strong>
                              {resolvedSuburb}, {sub.state} {sub.postcode}
                            </strong>{' '}
                            · <span>{sub.category}</span>
                            {sub.description && (
                              <p style={{ margin: '0.25rem 0 0', fontSize: '0.9rem', color: 'var(--slate-teal)' }}>
                                &ldquo;{sub.description}&rdquo;
                              </p>
                            )}
                          </div>
                          <div style={{ ...styles.queueActions, alignItems: 'center' }}>
                            <span className="badge badge-provisional">{sub.moderationStatus}</span>
                            <button
                              type="button"
                              disabled={isBusy || sub.moderationStatus === 'approved'}
                              onClick={() => void handleModerateDeed(sub.id, 'approved')}
                              className="btn btn-secondary btn-sm"
                            >
                              Approve
                            </button>
                            <button
                              type="button"
                              disabled={isBusy || sub.moderationStatus === 'hidden'}
                              onClick={() => void handleModerateDeed(sub.id, 'hidden')}
                              className="btn btn-secondary btn-sm"
                            >
                              Hide
                            </button>
                            <button
                              type="button"
                              disabled={isBusy}
                              aria-label={`Delete deed in ${resolvedSuburb} ${sub.postcode}`}
                              title="Permanently delete deed"
                              onClick={() =>
                                setConfirmDialog({
                                  title: 'Delete Good Deed',
                                  message: `Permanently delete this deed from ${resolvedSuburb}, ${sub.state} ${sub.postcode}? This cannot be undone.`,
                                  confirmLabel: 'Confirm Delete',
                                  onConfirm: () => handleConfirmDeleteDeed(sub.id),
                                })
                              }
                              className="btn btn-secondary btn-sm"
                            >
                              <TrashIcon size={14} />
                            </button>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            )}

            {/* TAB 6: ENQUIRIES */}
            {activeTab === 'enquiries' && (
              <div className="card">
                <h3>Received Contact Enquiries</h3>
                {store.enquiries.length >= 100 && (
                  <p style={styles.truncationNotice}>
                    Showing the most recent {store.enquiries.length} enquiries (display limit reached).
                  </p>
                )}
                {store.enquiries.length === 0 ? (
                  <p style={{ margin: '0.5rem 0 0', fontSize: '0.95rem' }}>
                    No contact enquiries received yet.
                  </p>
                ) : (
                  <div style={styles.itemList}>
                    {store.enquiries.map((enq) => (
                      <div
                        key={enq.id}
                        style={{
                          ...styles.queueItem,
                          ...(enq.done
                            ? { backgroundColor: '#E8F7EE', borderColor: '#A7DFC0' }
                            : {}),
                        }}
                      >
                        <div style={styles.queueItemContent}>
                          <strong>{enq.fullName}</strong> ({enq.email}) ·{' '}
                          <span className="badge badge-provisional">{enq.category}</span>
                          {enq.done && (
                            <>
                              {' '}
                              <span
                                className="badge"
                                style={{ backgroundColor: '#A7DFC0', color: '#065F46' }}
                              >
                                Done
                              </span>
                            </>
                          )}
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
                        <div style={styles.queueActions}>
                          <a
                            href={`mailto:${enq.email}?subject=${encodeURIComponent('Re: Good Deed Day Australia Enquiry')}`}
                            className="btn btn-secondary btn-sm"
                          >
                            Reply via Email
                          </a>
                          {enq.statementText && (
                            <button
                              type="button"
                              onClick={() => {
                                addStatement({
                                  fullName: enq.fullName,
                                  position: enq.position?.trim() || 'Community Leader',
                                  organisation: enq.organisation?.trim() || 'Australia',
                                  statement: enq.statementText!,
                                  status: 'draft',
                                });
                                notify(`Promoted ${enq.fullName}'s statement to Draft Statements.`);
                              }}
                              className="btn btn-primary btn-sm"
                            >
                              Promote to Draft Statement
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={async () => {
                              const nextDone = !enq.done;
                              const res = await setEnquiryDone(enq.id, nextDone);
                              if (res.ok) {
                                notify(
                                  nextDone
                                    ? `Marked enquiry from ${enq.fullName} as done.`
                                    : `Reopened enquiry from ${enq.fullName}.`
                                );
                              } else {
                                notify(res.error, 'error');
                              }
                            }}
                            className="btn btn-secondary btn-sm"
                          >
                            {enq.done ? 'Undo Done' : 'Done'}
                          </button>
                          <button
                            type="button"
                            aria-label={`Delete enquiry from ${enq.fullName}`}
                            onClick={() =>
                              setConfirmDialog({
                                title: 'Delete Enquiry',
                                message: `Delete contact enquiry from "${enq.fullName}"?`,
                                confirmLabel: 'Confirm Delete',
                                onConfirm: async () => {
                                  const res = await deleteEnquiry(enq.id);
                                  if (res.ok) {
                                    notify(`Deleted enquiry from ${enq.fullName}.`);
                                  } else {
                                    notify(res.error, 'error');
                                  }
                                },
                              })
                            }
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
          </div>
        </div>
      </section>

      {/* Floating Bottom-Right Toast */}
      {toast && (
        <div
          role="status"
          aria-live="polite"
          style={{
            ...styles.toast,
            ...(toast.type === 'error' ? styles.toastError : styles.toastSuccess),
          }}
        >
          <span style={{ flex: 1 }}>{toast.message}</span>
          <button
            type="button"
            aria-label="Dismiss notification"
            onClick={() => setToast(null)}
            style={styles.toastDismiss}
          >
            ×
          </button>
        </div>
      )}

      {/* Unified Confirmation Dialog */}
      {confirmDialog && (
        <div
          style={styles.modalBackdrop}
          onClick={(e) => {
            if (e.target === e.currentTarget && !confirmBusy) {
              setConfirmDialog(null);
            }
          }}
        >
          <div
            role="alertdialog"
            aria-modal="true"
            aria-labelledby="confirm-dialog-title"
            aria-describedby="confirm-dialog-desc"
            className="card"
            style={styles.modalDialog}
          >
            <h3 id="confirm-dialog-title" style={{ marginTop: 0 }}>
              {confirmDialog.title}
            </h3>
            <p id="confirm-dialog-desc" style={{ margin: '0 0 1.25rem', color: 'var(--slate-teal)' }}>
              {confirmDialog.message}
            </p>
            <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'flex-end', gap: '0.65rem' }}>
              <button
                ref={cancelDialogBtnRef}
                type="button"
                disabled={confirmBusy}
                onClick={() => setConfirmDialog(null)}
                className="btn btn-secondary btn-sm"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={confirmBusy}
                onClick={() => void executeConfirmDialog()}
                className="btn btn-primary btn-sm"
              >
                {confirmBusy ? 'Working...' : confirmDialog.confirmLabel}
              </button>
            </div>
          </div>
        </div>
      )}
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
  stickyActionBar: {
    position: 'sticky',
    top: 0,
    zIndex: 30,
    backgroundColor: 'var(--warm-ivory)',
    borderBottom: '1px solid var(--border-subtle)',
    padding: '1rem 0',
  },
  adminTopBar: {
    display: 'flex',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    gap: '1rem',
  },
  unsavedBadge: {
    backgroundColor: '#FEF3C7',
    color: '#92400E',
    borderColor: '#F59E0B',
  },
  tabBar: {
    display: 'flex',
    flexWrap: 'wrap',
    gap: '0.5rem',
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
    minWidth: 0,
  },
  fieldGroup: {
    display: 'flex',
    flexDirection: 'column',
    gap: '0.3rem',
    minWidth: 0,
  },
  uploadRow: {
    display: 'flex',
    gap: '0.5rem',
    flexWrap: 'wrap',
    alignItems: 'center',
    minWidth: 0,
  },
  label: {
    fontFamily: 'var(--font-heading)',
    fontWeight: 600,
    fontSize: '0.9rem',
    color: 'var(--deep-teal)',
  },
  input: {
    width: '100%',
    minWidth: 0,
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
    minWidth: 0,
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
    minWidth: 0,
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
    minWidth: 0,
  },
  queueItemContent: {
    flex: '1 1 220px',
    minWidth: 0,
    overflowWrap: 'anywhere',
  },
  queueActions: {
    display: 'flex',
    flexWrap: 'wrap',
    gap: '0.4rem',
  },
  truncationNotice: {
    margin: '0 0 0.75rem',
    fontSize: '0.85rem',
    color: 'var(--slate-teal)',
  },
  toast: {
    position: 'fixed',
    bottom: '1.25rem',
    right: '1.25rem',
    zIndex: 100,
    display: 'flex',
    alignItems: 'center',
    gap: '0.75rem',
    maxWidth: 'calc(100vw - 2.5rem)',
    padding: '0.85rem 1rem',
    borderRadius: 'var(--radius-sm)',
    boxShadow: 'var(--shadow-lg)',
    fontWeight: 600,
    fontSize: '0.92rem',
  },
  toastSuccess: {
    backgroundColor: 'var(--pure-white)',
    border: '1px solid var(--deep-teal)',
    color: 'var(--deep-teal)',
  },
  toastError: {
    backgroundColor: '#FEF2F2',
    border: '1px solid #FECACA',
    color: '#991B1B',
  },
  toastDismiss: {
    background: 'transparent',
    border: 'none',
    color: 'inherit',
    fontSize: '1.25rem',
    lineHeight: 1,
    cursor: 'pointer',
    padding: '0.25rem',
    minWidth: 28,
    minHeight: 28,
  },
  modalBackdrop: {
    position: 'fixed',
    inset: 0,
    zIndex: 120,
    backgroundColor: 'rgba(7, 62, 72, 0.5)',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    padding: '1rem',
  },
  modalDialog: {
    width: '100%',
    maxWidth: 460,
  },
};
