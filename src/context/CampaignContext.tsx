import { createContext, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { getLocationById, loadFullAustralianLocations } from '../data/australianLocations';
import { getAdminSession, signInAdmin, signOutAdmin, type AdminSession } from '../services/adminAuth';
import { deleteStorageAssetByUrl } from '../services/mediaUpload';
import {
  addMediaCoverageToStore,
  addMediaReleaseToStore,
  addOrganisationToStore,
  addResourceToStore,
  addStatementToStore,
  buildDashboardData,
  deleteEnquiryFromStore,
  deleteMediaCoverageFromStore,
  deleteMediaReleaseFromStore,
  deleteOrganisationFromStore,
  deleteResourceFromStore,
  deleteStatementFromStore,
  deleteSubmissionFromStore,
  loadStoreState,
  resetStoreState,
  saveStoreState,
  setEnquiryDoneInStore,
  setMediaCoverageStatusInStore,
  setMediaReleaseStatusInStore,
  setOrganisationStatusInStore,
  setResourceStatusInStore,
  setStatementStatusInStore,
  submitEnquiryToStore,
  submitGoodDeedToStore,
  updateMediaCoverageInStore,
  updateMediaReleaseInStore,
  updateOrganisationInStore,
  updateResourceInStore,
  updateStatementInStore,
  updateSubmissionModeration,
  type PrototypeStoreState,
  type SubmitEnquiryInput,
  type SubmitGoodDeedInput,
} from '../services/campaignRepository';
import {
  clearCachedSnapshot,
  createContactEnquiryDocument,
  createGoodDeedDocument,
  deleteEnquiryInFirestore,
  deleteGoodDeedInFirestore,
  fetchAdminDraftsSnapshot,
  fetchAdminEnquiries,
  fetchAdminGoodDeeds,
  fetchMapSnapshot,
  fetchSiteContentSnapshot,
  getFirebaseConfig,
  mapSnapshotToDashboard,
  publishSiteContentSnapshot,
  saveAdminDraftsSnapshot,
  updateEnquiryDoneInFirestore,
  updateGoodDeedModerationInFirestore,
  type MapSnapshotDocument,
} from '../services/firebaseSnapshotAdapter';
import type {
  CampaignResource,
  CampaignSettings,
  ContactEnquiry,
  GoodDeedCategory,
  GoodDeedSubmission,
  LocalityAggregate,
  MediaCoverageItem,
  MediaRelease,
  ModerationStatus,
  NationalStats,
  PublicationStatus,
  PublicDeedFeedItem,
  StatementOfSupport,
  SupportingOrganisation,
} from '../types/campaign';

function updateCategoriesByLocality(
  current: Record<string, Partial<Record<GoodDeedCategory, number>>> | undefined,
  localityId: string,
  category: GoodDeedCategory,
  delta: 1 | -1
): Record<string, Partial<Record<GoodDeedCategory, number>>> {
  const next: Record<string, Partial<Record<GoodDeedCategory, number>>> = {};
  if (current && typeof current === 'object') {
    for (const [loc, cats] of Object.entries(current)) {
      if (cats && typeof cats === 'object') {
        next[loc] = { ...cats };
      }
    }
  }
  const locCats = { ...(next[localityId] ?? {}) };
  const updated = Math.max(0, Number(locCats[category] ?? 0) + delta);
  if (updated === 0) {
    delete locCats[category];
  } else {
    locCats[category] = updated;
  }
  if (Object.keys(locCats).length === 0) {
    delete next[localityId];
  } else {
    next[localityId] = locCats;
  }
  return next;
}

interface CampaignContextValue {
  store: PrototypeStoreState;
  aggregates: LocalityAggregate[];
  stats: NationalStats;
  recentDeeds: PublicDeedFeedItem[];
  isLiveFirebase: boolean;
  recentlyIlluminatedId: string | null;
  hasUnsavedChanges: boolean;
  unsavedChangeCount: number;
  adminSession: AdminSession | null;
  signIn: (email: string, password: string) => Promise<{ ok: true; session: AdminSession } | { ok: false; error: string }>;
  signOut: () => void;
  submitGoodDeed: (
    input: SubmitGoodDeedInput
  ) => Promise<{ ok: true; submission: GoodDeedSubmission } | { ok: false; error: string }>;
  submitEnquiry: (
    input: SubmitEnquiryInput
  ) => Promise<{ ok: true; enquiry: ContactEnquiry } | { ok: false; error: string }>;
  setDemoMode: (enabled: boolean) => void;
  resetPrototypeData: () => void;
  updateSettings: (partial: Partial<CampaignSettings>) => void;
  moderateSubmission: (id: string, status: ModerationStatus) => Promise<{ ok: true } | { ok: false; error: string }>;
  deleteSubmission: (id: string) => Promise<{ ok: true } | { ok: false; error: string }>;
  setEnquiryDone: (id: string, done: boolean) => Promise<{ ok: true } | { ok: false; error: string }>;
  deleteEnquiry: (id: string) => Promise<{ ok: true } | { ok: false; error: string }>;
  addStatement: (input: Omit<StatementOfSupport, 'id' | 'displayOrder'>) => void;
  updateStatement: (id: string, partial: Partial<Omit<StatementOfSupport, 'id' | 'displayOrder'>>) => void;
  setStatementStatus: (id: string, status: PublicationStatus) => void;
  deleteStatement: (id: string) => void;
  addOrganisation: (input: Omit<SupportingOrganisation, 'id' | 'displayOrder'>) => void;
  updateOrganisation: (id: string, partial: Partial<Omit<SupportingOrganisation, 'id' | 'displayOrder'>>) => void;
  setOrganisationStatus: (id: string, status: PublicationStatus) => void;
  deleteOrganisation: (id: string) => void;
  addMediaRelease: (input: Omit<MediaRelease, 'id' | 'slug'>) => void;
  updateMediaRelease: (id: string, partial: Partial<Omit<MediaRelease, 'id' | 'slug'>>) => void;
  setMediaReleaseStatus: (id: string, status: PublicationStatus) => void;
  deleteMediaRelease: (id: string) => void;
  addMediaCoverage: (input: Omit<MediaCoverageItem, 'id'>) => void;
  updateMediaCoverage: (id: string, partial: Partial<Omit<MediaCoverageItem, 'id'>>) => void;
  setMediaCoverageStatus: (id: string, status: PublicationStatus) => void;
  deleteMediaCoverage: (id: string) => void;
  addResource: (input: Omit<CampaignResource, 'id'>) => void;
  updateResource: (id: string, partial: Partial<Omit<CampaignResource, 'id'>>) => void;
  setResourceStatus: (id: string, status: PublicationStatus) => void;
  deleteResource: (id: string) => void;
  publishLiveSnapshot: () => Promise<{ ok: true } | { ok: false; error: string }>;
}

const CampaignContext = createContext<CampaignContextValue | null>(null);

export function CampaignProvider({ children }: { children: ReactNode }) {
  const [store, setStore] = useState<PrototypeStoreState>(() => loadStoreState());
  const storeRef = useRef<PrototypeStoreState>(store);
  const [recentlyIlluminatedId, setRecentlyIlluminatedId] = useState<string | null>(null);
  const [adminSession, setAdminSession] = useState<AdminSession | null>(() => getAdminSession());
  const [liveMapSnapshot, setLiveMapSnapshot] = useState<MapSnapshotDocument | null>(null);
  const liveMapSnapshotRef = useRef<MapSnapshotDocument | null>(liveMapSnapshot);
  const [locationsVersion, setLocationsVersion] = useState(0);
  const [unsavedChangeCount, setUnsavedChangeCount] = useState(0);

  useEffect(() => {
    storeRef.current = store;
  }, [store]);

  useEffect(() => {
    liveMapSnapshotRef.current = liveMapSnapshot;
  }, [liveMapSnapshot]);

  // Lazy-load full Australian postcodes dataset from static CDN JSON (0 Firestore reads)
  useEffect(() => {
    let cancelled = false;
    void loadFullAustralianLocations().then(() => {
      if (!cancelled) {
        setLocationsVersion((v) => v + 1);
      }
    });
    return () => {
      cancelled = true;
    };
  }, []);

  // Re-resolve suburb names on userSubmissions once full postcodes dataset loads
  useEffect(() => {
    if (locationsVersion === 0) return;
    setStore((prev) => {
      let changed = false;
      const nextSubmissions = prev.userSubmissions.map((sub) => {
        const resolvedSuburb = getLocationById(sub.localityId)?.suburb;
        if (resolvedSuburb && resolvedSuburb !== sub.suburb) {
          changed = true;
          return { ...sub, suburb: resolvedSuburb };
        }
        return sub;
      });
      if (!changed) return prev;
      const next = { ...prev, userSubmissions: nextSubmissions };
      storeRef.current = next;
      return next;
    });
  }, [locationsVersion]);

  // Hydrate live public snapshots when Firebase env vars are configured
  useEffect(() => {
    const fbConfig = getFirebaseConfig();
    if (!fbConfig) return;
    let cancelled = false;

    Promise.all([
      fetchSiteContentSnapshot(fbConfig).catch(() => null),
      fetchMapSnapshot(fbConfig, storeRef.current.settings.campaignYear).catch(() => null),
    ]).then(([siteSnap, mapSnap]) => {
      if (cancelled) return;
      if (siteSnap) {
        setStore((prev) => {
          const next: PrototypeStoreState = {
            ...prev,
            demoMode: false,
            settings: {
              ...prev.settings,
              ...(siteSnap.settings ?? {}),
              socialLinks: {
                ...prev.settings.socialLinks,
                ...(siteSnap.settings?.socialLinks ?? {}),
              },
            },
            statements: Array.isArray(siteSnap.statements) ? siteSnap.statements : prev.statements,
            organisations: Array.isArray(siteSnap.organisations) ? siteSnap.organisations : prev.organisations,
            mediaReleases: Array.isArray(siteSnap.mediaReleases) ? siteSnap.mediaReleases : prev.mediaReleases,
            mediaCoverage: Array.isArray(siteSnap.mediaCoverage) ? siteSnap.mediaCoverage : prev.mediaCoverage,
            resources: Array.isArray(siteSnap.resources) ? siteSnap.resources : prev.resources,
          };
          storeRef.current = next;
          return next;
        });
      }
      if (mapSnap) {
        setLiveMapSnapshot(mapSnap);
      }
    });

    return () => {
      cancelled = true;
    };
  }, []);

  // Hydrate live admin queues and drafts snapshot when signed into Firebase Admin
  useEffect(() => {
    const fbConfig = getFirebaseConfig();
    if (!fbConfig || adminSession?.mode !== 'firebase' || !adminSession.idToken) return;
    let cancelled = false;
    const token = adminSession.idToken;

    Promise.all([
      fetchAdminGoodDeeds(fbConfig, token).catch(() => null),
      fetchAdminEnquiries(fbConfig, token).catch(() => null),
      fetchAdminDraftsSnapshot(fbConfig, token).catch(() => null),
    ]).then(([deeds, enquiries, draftsSnap]) => {
      if (cancelled) return;
      if (deeds || enquiries || draftsSnap) {
        setStore((prev) => {
          const next: PrototypeStoreState = {
            ...prev,
            ...(deeds ? { userSubmissions: deeds } : {}),
            ...(enquiries ? { enquiries } : {}),
            ...(draftsSnap
              ? {
                  settings: {
                    ...prev.settings,
                    ...(draftsSnap.settings ?? {}),
                    socialLinks: {
                      ...prev.settings.socialLinks,
                      ...(draftsSnap.settings?.socialLinks ?? {}),
                    },
                  },
                  statements: Array.isArray(draftsSnap.statements) ? draftsSnap.statements : prev.statements,
                  organisations: Array.isArray(draftsSnap.organisations) ? draftsSnap.organisations : prev.organisations,
                  mediaReleases: Array.isArray(draftsSnap.mediaReleases) ? draftsSnap.mediaReleases : prev.mediaReleases,
                  mediaCoverage: Array.isArray(draftsSnap.mediaCoverage) ? draftsSnap.mediaCoverage : prev.mediaCoverage,
                  resources: Array.isArray(draftsSnap.resources) ? draftsSnap.resources : prev.resources,
                }
              : {}),
          };
          storeRef.current = next;
          return next;
        });
      }
    });

    return () => {
      cancelled = true;
    };
  }, [adminSession]);

  const isLiveFirebase = Boolean(getFirebaseConfig());

  const EMPTY_LIVE_SNAPSHOT: MapSnapshotDocument = useMemo(
    () => ({
      campaignYear: store.settings.campaignYear,
      totalDeeds: 0,
      communitiesIlluminated: 0,
      statesParticipating: 0,
      stateBreakdown: {},
      countsByLocality: {},
      categoriesByLocality: {},
      recentDeeds: [],
      updatedAt: '',
    }),
    [store.settings.campaignYear]
  );

  const { aggregates, stats } = useMemo(() => {
    void locationsVersion;
    if (isLiveFirebase) {
      return mapSnapshotToDashboard(liveMapSnapshot ?? EMPTY_LIVE_SNAPSHOT);
    }
    return buildDashboardData(store);
  }, [isLiveFirebase, liveMapSnapshot, EMPTY_LIVE_SNAPSHOT, store, locationsVersion]);

  const recentDeeds = useMemo<PublicDeedFeedItem[]>(() => {
    if (isLiveFirebase) {
      return Array.isArray(liveMapSnapshot?.recentDeeds) ? liveMapSnapshot.recentDeeds : [];
    }
    return store.userSubmissions
      .filter((s) => s.moderationStatus !== 'hidden')
      .slice(0, 25)
      .map((s) => ({
        id: s.id,
        localityId: s.localityId,
        suburb: s.suburb,
        state: s.state,
        postcode: s.postcode,
        category: s.category,
        createdAt: s.createdAt,
      }));
  }, [isLiveFirebase, liveMapSnapshot, store.userSubmissions]);

  const applyStoreUpdate = (updater: (prev: PrototypeStoreState) => PrototypeStoreState) => {
    setStore((prev) => {
      const next = updater(prev);
      storeRef.current = next;
      return next;
    });
  };

  const signIn = async (email: string, password: string) => {
    const res = await signInAdmin(email, password);
    if (res.ok) {
      setAdminSession(res.session);
    }
    return res;
  };

  const signOut = () => {
    signOutAdmin();
    setAdminSession(null);
  };

  const submitGoodDeed = async (input: SubmitGoodDeedInput) => {
    const result = await submitGoodDeedToStore(storeRef.current, input);
    if (!result.ok) return result;

    const fbConfig = getFirebaseConfig();
    if (fbConfig) {
      try {
        const sub = result.submission;
        await createGoodDeedDocument(fbConfig, {
          campaignYear: sub.campaignYear,
          createdAt: sub.createdAt,
          postcode: sub.postcode,
          localityId: sub.localityId,
          state: sub.state,
          category: sub.category,
          description: sub.description,
          status: sub.status,
          moderationStatus: sub.moderationStatus,
        });
        clearCachedSnapshot(`gdd-snapshot-map-${sub.campaignYear}`);
        const newFeedItem: PublicDeedFeedItem = {
          id: sub.id,
          localityId: sub.localityId,
          suburb: sub.suburb,
          state: sub.state,
          postcode: sub.postcode,
          category: sub.category,
          createdAt: sub.createdAt,
        };
        setLiveMapSnapshot((prev) => {
          const base: MapSnapshotDocument = prev ?? {
            campaignYear: sub.campaignYear,
            totalDeeds: 0,
            communitiesIlluminated: 0,
            statesParticipating: 0,
            stateBreakdown: {},
            countsByLocality: {},
            categoriesByLocality: {},
            recentDeeds: [],
            updatedAt: sub.createdAt,
          };
          const isNewLocality = !((base.countsByLocality[sub.localityId] ?? 0) > 0);
          const nextCounts = {
            ...base.countsByLocality,
            [sub.localityId]: (base.countsByLocality[sub.localityId] ?? 0) + 1,
          };
          const nextCategories = updateCategoriesByLocality(
            base.categoriesByLocality,
            sub.localityId,
            sub.category,
            1
          );
          const nextStateBreakdown = {
            ...(base.stateBreakdown ?? {}),
            [sub.state]: (base.stateBreakdown?.[sub.state] ?? 0) + 1,
          };
          const nextStatesParticipating = Math.max(
            base.statesParticipating ?? 0,
            Object.values(nextStateBreakdown).filter((v) => Number(v) > 0).length
          );
          return {
            ...base,
            countsByLocality: nextCounts,
            categoriesByLocality: nextCategories,
            totalDeeds: base.totalDeeds + 1,
            communitiesIlluminated: (base.communitiesIlluminated ?? 0) + (isNewLocality ? 1 : 0),
            stateBreakdown: nextStateBreakdown,
            statesParticipating: nextStatesParticipating,
            recentDeeds: [newFeedItem, ...(base.recentDeeds ?? [])].slice(0, 25),
            updatedAt: sub.createdAt,
          };
        });
      } catch (err) {
        return {
          ok: false as const,
          error: err instanceof Error ? err.message : 'Unable to save good deed to Firebase.',
        };
      }
    }

    storeRef.current = result.nextState;
    setStore(result.nextState);
    setRecentlyIlluminatedId(result.submission.localityId);
    return { ok: true as const, submission: result.submission };
  };

  const submitEnquiry = async (input: SubmitEnquiryInput) => {
    const result = await submitEnquiryToStore(storeRef.current, input);
    if (!result.ok) return result;

    const fbConfig = getFirebaseConfig();
    if (fbConfig) {
      try {
        const enq = result.enquiry;
        await createContactEnquiryDocument(fbConfig, {
          createdAt: enq.createdAt,
          fullName: enq.fullName,
          organisation: enq.organisation,
          position: enq.position,
          email: enq.email,
          phone: enq.phone,
          category: enq.category,
          message: enq.message,
          statementText: enq.statementText,
          websiteUrl: enq.websiteUrl,
          orgCategory: enq.orgCategory,
          logoUrl: enq.logoUrl,
          photoUrl: enq.photoUrl,
          consentAccepted: enq.consentAccepted,
        });
      } catch (err) {
        return {
          ok: false as const,
          error: err instanceof Error ? err.message : 'Unable to send enquiry to Firebase.',
        };
      }
    }

    storeRef.current = result.nextState;
    setStore(result.nextState);
    return { ok: true as const, enquiry: result.enquiry };
  };

  const setDemoMode = (enabled: boolean) => {
    setStore((prev) => {
      const next = { ...prev, demoMode: enabled };
      saveStoreState(next);
      storeRef.current = next;
      return next;
    });
  };

  const resetPrototypeData = () => {
    const initial = resetStoreState();
    storeRef.current = initial;
    setRecentlyIlluminatedId(null);
    setUnsavedChangeCount(0);
    setStore(initial);
  };

  const updateSettings = (partial: Partial<CampaignSettings>) => {
    setStore((prev) => {
      const next: PrototypeStoreState = {
        ...prev,
        settings: { ...prev.settings, ...partial },
      };
      saveStoreState(next);
      storeRef.current = next;
      return next;
    });
    setUnsavedChangeCount((c) => c + 1);
  };

  const moderateSubmission = async (
    id: string,
    status: ModerationStatus
  ): Promise<{ ok: true } | { ok: false; error: string }> => {
    const target = storeRef.current.userSubmissions.find((s) => s.id === id);
    const prevMapSnapshot = liveMapSnapshotRef.current;
    applyStoreUpdate((prev) => updateSubmissionModeration(prev, id, status));
    const fbConfig = getFirebaseConfig();
    if (fbConfig && adminSession?.mode === 'firebase' && adminSession.idToken) {
      const year = storeRef.current.settings.campaignYear;
      clearCachedSnapshot(`gdd-snapshot-map-${year}`);

      if (target) {
        const wasVisible = target.moderationStatus !== 'hidden';
        const isVisible = status !== 'hidden';
        if (wasVisible !== isVisible) {
          setLiveMapSnapshot((prev) => {
            if (!prev) return prev;
            const nextCounts = { ...prev.countsByLocality };
            let nextCategories: Record<string, Partial<Record<GoodDeedCategory, number>>>;
            let nextRecent = Array.isArray(prev.recentDeeds) ? [...prev.recentDeeds] : [];
            if (isVisible) {
              nextCounts[target.localityId] = (nextCounts[target.localityId] ?? 0) + 1;
              nextCategories = updateCategoriesByLocality(
                prev.categoriesByLocality,
                target.localityId,
                target.category,
                1
              );
              const feedItem: PublicDeedFeedItem = {
                id: target.id,
                localityId: target.localityId,
                suburb: target.suburb,
                state: target.state,
                postcode: target.postcode,
                category: target.category,
                createdAt: target.createdAt,
              };
              nextRecent = [feedItem, ...nextRecent.filter((item) => item.id !== target.id)].slice(0, 25);
            } else {
              const decremented = Math.max(0, (nextCounts[target.localityId] ?? 0) - 1);
              if (decremented === 0) {
                delete nextCounts[target.localityId];
              } else {
                nextCounts[target.localityId] = decremented;
              }
              nextCategories = updateCategoriesByLocality(
                prev.categoriesByLocality,
                target.localityId,
                target.category,
                -1
              );
              nextRecent = nextRecent.filter((item) => item.id !== target.id);
            }
            const nextTotal = Object.values(nextCounts).reduce((sum, n) => sum + Number(n || 0), 0);
            return {
              ...prev,
              countsByLocality: nextCounts,
              categoriesByLocality: nextCategories,
              totalDeeds: nextTotal,
              recentDeeds: nextRecent,
              updatedAt: new Date().toISOString(),
            };
          });
        }
      }

      try {
        await updateGoodDeedModerationInFirestore(fbConfig, adminSession.idToken, id, status);
        setTimeout(() => {
          void fetchMapSnapshot(fbConfig, year, { forceRefresh: true })
            .then((snap) => {
              if (snap) setLiveMapSnapshot(snap);
            })
            .catch(() => {});
        }, 1500);
        return { ok: true };
      } catch (err) {
        if (target) {
          applyStoreUpdate((prev) => updateSubmissionModeration(prev, id, target.moderationStatus));
        }
        setLiveMapSnapshot(prevMapSnapshot);
        return {
          ok: false,
          error: err instanceof Error ? err.message : 'Failed to update moderation status.',
        };
      }
    }
    return { ok: true };
  };

  const deleteSubmission = async (id: string): Promise<{ ok: true } | { ok: false; error: string }> => {
    const prevSubmissions = storeRef.current.userSubmissions;
    const target = prevSubmissions.find((s) => s.id === id);
    const prevMapSnapshot = liveMapSnapshotRef.current;
    applyStoreUpdate((prev) => deleteSubmissionFromStore(prev, id));
    const fbConfig = getFirebaseConfig();
    if (fbConfig && adminSession?.mode === 'firebase' && adminSession.idToken) {
      const year = storeRef.current.settings.campaignYear;
      clearCachedSnapshot(`gdd-snapshot-map-${year}`);

      if (target && target.moderationStatus !== 'hidden') {
        setLiveMapSnapshot((prev) => {
          if (!prev) return prev;
          const nextCounts = { ...prev.countsByLocality };
          const decremented = Math.max(0, (nextCounts[target.localityId] ?? 0) - 1);
          if (decremented === 0) {
            delete nextCounts[target.localityId];
          } else {
            nextCounts[target.localityId] = decremented;
          }
          const nextCategories = updateCategoriesByLocality(
            prev.categoriesByLocality,
            target.localityId,
            target.category,
            -1
          );
          const nextRecent = (Array.isArray(prev.recentDeeds) ? prev.recentDeeds : []).filter(
            (item) => item.id !== target.id
          );
          const nextTotal = Object.values(nextCounts).reduce((sum, n) => sum + Number(n || 0), 0);
          return {
            ...prev,
            countsByLocality: nextCounts,
            categoriesByLocality: nextCategories,
            totalDeeds: nextTotal,
            recentDeeds: nextRecent,
            updatedAt: new Date().toISOString(),
          };
        });
      }

      try {
        await deleteGoodDeedInFirestore(fbConfig, adminSession.idToken, id);
        setTimeout(() => {
          void fetchMapSnapshot(fbConfig, year, { forceRefresh: true })
            .then((snap) => {
              if (snap) setLiveMapSnapshot(snap);
            })
            .catch(() => {});
        }, 1500);
        return { ok: true };
      } catch (err) {
        if (target) {
          applyStoreUpdate((prev) => {
            if (prev.userSubmissions.some((s) => s.id === id)) return prev;
            const next: PrototypeStoreState = { ...prev, userSubmissions: prevSubmissions };
            saveStoreState(next);
            return next;
          });
        }
        setLiveMapSnapshot(prevMapSnapshot);
        return {
          ok: false,
          error: err instanceof Error ? err.message : 'Failed to delete good deed.',
        };
      }
    }
    return { ok: true };
  };

  const setEnquiryDone = async (
    id: string,
    done: boolean
  ): Promise<{ ok: true } | { ok: false; error: string }> => {
    const target = storeRef.current.enquiries.find((e) => e.id === id);
    const previousDone = target?.done === true;
    applyStoreUpdate((prev) => setEnquiryDoneInStore(prev, id, done));
    const fbConfig = getFirebaseConfig();
    if (fbConfig && adminSession?.mode === 'firebase' && adminSession.idToken) {
      try {
        await updateEnquiryDoneInFirestore(fbConfig, adminSession.idToken, id, done);
        return { ok: true };
      } catch (err) {
        if (target) {
          applyStoreUpdate((prev) => setEnquiryDoneInStore(prev, id, previousDone));
        }
        return {
          ok: false,
          error: err instanceof Error ? err.message : 'Failed to update enquiry status.',
        };
      }
    }
    return { ok: true };
  };

  const deleteEnquiry = async (id: string): Promise<{ ok: true } | { ok: false; error: string }> => {
    const prevEnquiries = storeRef.current.enquiries;
    const target = prevEnquiries.find((e) => e.id === id);
    applyStoreUpdate((prev) => deleteEnquiryFromStore(prev, id));
    const fbConfig = getFirebaseConfig();
    if (fbConfig && adminSession?.mode === 'firebase' && adminSession.idToken) {
      try {
        await deleteEnquiryInFirestore(fbConfig, adminSession.idToken, id);
        return { ok: true };
      } catch (err) {
        if (target) {
          applyStoreUpdate((prev) => {
            if (prev.enquiries.some((e) => e.id === id)) return prev;
            const next: PrototypeStoreState = { ...prev, enquiries: prevEnquiries };
            saveStoreState(next);
            return next;
          });
        }
        return {
          ok: false,
          error: err instanceof Error ? err.message : 'Failed to delete enquiry.',
        };
      }
    }
    return { ok: true };
  };

  const addStatement = (input: Omit<StatementOfSupport, 'id' | 'displayOrder'>) => {
    applyStoreUpdate((prev) => addStatementToStore(prev, input));
    setUnsavedChangeCount((c) => c + 1);
  };
  const updateStatement = (id: string, partial: Partial<Omit<StatementOfSupport, 'id' | 'displayOrder'>>) => {
    applyStoreUpdate((prev) => updateStatementInStore(prev, id, partial));
    setUnsavedChangeCount((c) => c + 1);
  };
  const setStatementStatus = (id: string, status: PublicationStatus) => {
    applyStoreUpdate((prev) => setStatementStatusInStore(prev, id, status));
    setUnsavedChangeCount((c) => c + 1);
  };
  const deleteStatement = (id: string) => {
    const target = storeRef.current.statements.find((s) => s.id === id);
    const isShared =
      Boolean(target?.photoUrl) &&
      storeRef.current.statements.some((s) => s.id !== id && s.photoUrl === target?.photoUrl);
    applyStoreUpdate((prev) => deleteStatementFromStore(prev, id));
    setUnsavedChangeCount((c) => c + 1);
    if (target?.photoUrl && !isShared) {
      void deleteStorageAssetByUrl(target.photoUrl, adminSession);
    }
  };

  const addOrganisation = (input: Omit<SupportingOrganisation, 'id' | 'displayOrder'>) => {
    applyStoreUpdate((prev) => addOrganisationToStore(prev, input));
    setUnsavedChangeCount((c) => c + 1);
  };
  const updateOrganisation = (id: string, partial: Partial<Omit<SupportingOrganisation, 'id' | 'displayOrder'>>) => {
    applyStoreUpdate((prev) => updateOrganisationInStore(prev, id, partial));
    setUnsavedChangeCount((c) => c + 1);
  };
  const setOrganisationStatus = (id: string, status: PublicationStatus) => {
    applyStoreUpdate((prev) => setOrganisationStatusInStore(prev, id, status));
    setUnsavedChangeCount((c) => c + 1);
  };
  const deleteOrganisation = (id: string) => {
    const target = storeRef.current.organisations.find((o) => o.id === id);
    const isShared =
      Boolean(target?.logoUrl) &&
      storeRef.current.organisations.some((o) => o.id !== id && o.logoUrl === target?.logoUrl);
    applyStoreUpdate((prev) => deleteOrganisationFromStore(prev, id));
    setUnsavedChangeCount((c) => c + 1);
    if (target?.logoUrl && !isShared) {
      void deleteStorageAssetByUrl(target.logoUrl, adminSession);
    }
  };

  const addMediaRelease = (input: Omit<MediaRelease, 'id' | 'slug'>) => {
    applyStoreUpdate((prev) => addMediaReleaseToStore(prev, input));
    setUnsavedChangeCount((c) => c + 1);
  };
  const updateMediaRelease = (id: string, partial: Partial<Omit<MediaRelease, 'id' | 'slug'>>) => {
    applyStoreUpdate((prev) => updateMediaReleaseInStore(prev, id, partial));
    setUnsavedChangeCount((c) => c + 1);
  };
  const setMediaReleaseStatus = (id: string, status: PublicationStatus) => {
    applyStoreUpdate((prev) => setMediaReleaseStatusInStore(prev, id, status));
    setUnsavedChangeCount((c) => c + 1);
  };
  const deleteMediaRelease = (id: string) => {
    applyStoreUpdate((prev) => deleteMediaReleaseFromStore(prev, id));
    setUnsavedChangeCount((c) => c + 1);
  };

  const addMediaCoverage = (input: Omit<MediaCoverageItem, 'id'>) => {
    applyStoreUpdate((prev) => addMediaCoverageToStore(prev, input));
    setUnsavedChangeCount((c) => c + 1);
  };
  const updateMediaCoverage = (id: string, partial: Partial<Omit<MediaCoverageItem, 'id'>>) => {
    applyStoreUpdate((prev) => updateMediaCoverageInStore(prev, id, partial));
    setUnsavedChangeCount((c) => c + 1);
  };
  const setMediaCoverageStatus = (id: string, status: PublicationStatus) => {
    applyStoreUpdate((prev) => setMediaCoverageStatusInStore(prev, id, status));
    setUnsavedChangeCount((c) => c + 1);
  };
  const deleteMediaCoverage = (id: string) => {
    applyStoreUpdate((prev) => deleteMediaCoverageFromStore(prev, id));
    setUnsavedChangeCount((c) => c + 1);
  };

  const addResource = (input: Omit<CampaignResource, 'id'>) => {
    applyStoreUpdate((prev) => addResourceToStore(prev, input));
    setUnsavedChangeCount((c) => c + 1);
  };
  const updateResource = (id: string, partial: Partial<Omit<CampaignResource, 'id'>>) => {
    applyStoreUpdate((prev) => updateResourceInStore(prev, id, partial));
    setUnsavedChangeCount((c) => c + 1);
  };
  const setResourceStatus = (id: string, status: PublicationStatus) => {
    applyStoreUpdate((prev) => setResourceStatusInStore(prev, id, status));
    setUnsavedChangeCount((c) => c + 1);
  };
  const deleteResource = (id: string) => {
    applyStoreUpdate((prev) => deleteResourceFromStore(prev, id));
    setUnsavedChangeCount((c) => c + 1);
  };

  const publishLiveSnapshot = async (): Promise<{ ok: true } | { ok: false; error: string }> => {
    const fbConfig = getFirebaseConfig();
    if (!fbConfig || adminSession?.mode !== 'firebase' || !adminSession.idToken) {
      return {
        ok: false,
        error: 'Live snapshot publishing requires Firebase configuration and Firebase Admin sign-in.',
      };
    }
    const current = storeRef.current;
    const updatedAt = new Date().toISOString();
    try {
      await Promise.all([
        saveAdminDraftsSnapshot(fbConfig, adminSession.idToken, {
          settings: current.settings,
          statements: current.statements,
          organisations: current.organisations,
          mediaReleases: current.mediaReleases,
          mediaCoverage: current.mediaCoverage,
          resources: current.resources,
          updatedAt,
        }),
        publishSiteContentSnapshot(fbConfig, adminSession.idToken, {
          settings: current.settings,
          statements: current.statements.filter((s) => s.status === 'published'),
          organisations: current.organisations.filter((o) => o.status === 'published'),
          mediaReleases: current.mediaReleases.filter((r) => r.status === 'published'),
          mediaCoverage: current.mediaCoverage.filter((c) => c.status === 'published'),
          resources: current.resources.filter((r) => r.status === 'published'),
          updatedAt,
        }),
      ]);
      setUnsavedChangeCount(0);
      return { ok: true };
    } catch (err) {
      return { ok: false, error: err instanceof Error ? err.message : 'Failed to publish snapshot.' };
    }
  };

  return (
    <CampaignContext.Provider
      value={{
        store,
        aggregates,
        stats,
        recentDeeds,
        isLiveFirebase,
        recentlyIlluminatedId,
        hasUnsavedChanges: unsavedChangeCount > 0,
        unsavedChangeCount,
        adminSession,
        signIn,
        signOut,
        submitGoodDeed,
        submitEnquiry,
        setDemoMode,
        resetPrototypeData,
        updateSettings,
        moderateSubmission,
        deleteSubmission,
        setEnquiryDone,
        deleteEnquiry,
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
        addMediaCoverage,
        updateMediaCoverage,
        setMediaCoverageStatus,
        deleteMediaCoverage,
        addResource,
        updateResource,
        setResourceStatus,
        deleteResource,
        publishLiveSnapshot,
      }}
    >
      {children}
    </CampaignContext.Provider>
  );
}

// eslint-disable-next-line react-refresh/only-export-components
export function useCampaign(): CampaignContextValue {
  const ctx = useContext(CampaignContext);
  if (!ctx) {
    throw new Error('useCampaign must be used within a CampaignProvider');
  }
  return ctx;
}
