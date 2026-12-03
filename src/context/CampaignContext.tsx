import { createContext, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { loadFullAustralianLocations } from '../data/australianLocations';
import { getAdminSession, signInAdmin, signOutAdmin, type AdminSession } from '../services/adminAuth';
import {
  addMediaCoverageToStore,
  addMediaReleaseToStore,
  addOrganisationToStore,
  addResourceToStore,
  addStatementToStore,
  buildDashboardData,
  deleteMediaCoverageFromStore,
  deleteMediaReleaseFromStore,
  deleteOrganisationFromStore,
  deleteResourceFromStore,
  deleteStatementFromStore,
  deleteSubmissionFromStore,
  loadStoreState,
  resetStoreState,
  saveStoreState,
  setMediaCoverageStatusInStore,
  setMediaReleaseStatusInStore,
  setOrganisationStatusInStore,
  setResourceStatusInStore,
  setStatementStatusInStore,
  submitEnquiryToStore,
  submitGoodDeedToStore,
  updateSubmissionModeration,
  type PrototypeStoreState,
  type SubmitEnquiryInput,
  type SubmitGoodDeedInput,
} from '../services/campaignRepository';
import {
  clearCachedSnapshot,
  createContactEnquiryDocument,
  createGoodDeedDocument,
  deleteGoodDeedInFirestore,
  fetchAdminEnquiries,
  fetchAdminGoodDeeds,
  fetchMapSnapshot,
  fetchSiteContentSnapshot,
  getFirebaseConfig,
  mapSnapshotToDashboard,
  publishSiteContentSnapshot,
  updateGoodDeedModerationInFirestore,
  type MapSnapshotDocument,
} from '../services/firebaseSnapshotAdapter';
import type {
  CampaignResource,
  CampaignSettings,
  ContactEnquiry,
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

interface CampaignContextValue {
  store: PrototypeStoreState;
  aggregates: LocalityAggregate[];
  stats: NationalStats;
  recentDeeds: PublicDeedFeedItem[];
  isLiveFirebase: boolean;
  recentlyIlluminatedId: string | null;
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
  moderateSubmission: (id: string, status: ModerationStatus) => void;
  deleteSubmission: (id: string) => void;
  addStatement: (input: Omit<StatementOfSupport, 'id' | 'displayOrder'>) => void;
  setStatementStatus: (id: string, status: PublicationStatus) => void;
  deleteStatement: (id: string) => void;
  addOrganisation: (input: Omit<SupportingOrganisation, 'id' | 'displayOrder'>) => void;
  setOrganisationStatus: (id: string, status: PublicationStatus) => void;
  deleteOrganisation: (id: string) => void;
  addMediaRelease: (input: Omit<MediaRelease, 'id' | 'slug'>) => void;
  setMediaReleaseStatus: (id: string, status: PublicationStatus) => void;
  deleteMediaRelease: (id: string) => void;
  addMediaCoverage: (input: Omit<MediaCoverageItem, 'id'>) => void;
  setMediaCoverageStatus: (id: string, status: PublicationStatus) => void;
  deleteMediaCoverage: (id: string) => void;
  addResource: (input: Omit<CampaignResource, 'id'>) => void;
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
  const [locationsVersion, setLocationsVersion] = useState(0);

  useEffect(() => {
    storeRef.current = store;
  }, [store]);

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

  // Hydrate live admin queues when signed into Firebase Admin
  useEffect(() => {
    const fbConfig = getFirebaseConfig();
    if (!fbConfig || adminSession?.mode !== 'firebase' || !adminSession.idToken) return;
    let cancelled = false;
    const token = adminSession.idToken;

    Promise.all([
      fetchAdminGoodDeeds(fbConfig, token).catch(() => null),
      fetchAdminEnquiries(fbConfig, token).catch(() => null),
    ]).then(([deeds, enquiries]) => {
      if (cancelled) return;
      if (deeds || enquiries) {
        setStore((prev) => {
          const next: PrototypeStoreState = {
            ...prev,
            ...(deeds ? { userSubmissions: deeds } : {}),
            ...(enquiries ? { enquiries } : {}),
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
            recentDeeds: [],
            updatedAt: sub.createdAt,
          };
          const nextCounts = {
            ...base.countsByLocality,
            [sub.localityId]: (base.countsByLocality[sub.localityId] ?? 0) + 1,
          };
          return {
            ...base,
            countsByLocality: nextCounts,
            totalDeeds: base.totalDeeds + 1,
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
  };

  const moderateSubmission = (id: string, status: ModerationStatus) => {
    const target = storeRef.current.userSubmissions.find((s) => s.id === id);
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
            let nextRecent = Array.isArray(prev.recentDeeds) ? [...prev.recentDeeds] : [];
            if (isVisible) {
              nextCounts[target.localityId] = (nextCounts[target.localityId] ?? 0) + 1;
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
              nextRecent = nextRecent.filter((item) => item.id !== target.id);
            }
            const nextTotal = Object.values(nextCounts).reduce((sum, n) => sum + Number(n || 0), 0);
            return {
              ...prev,
              countsByLocality: nextCounts,
              totalDeeds: nextTotal,
              recentDeeds: nextRecent,
              updatedAt: new Date().toISOString(),
            };
          });
        }
      }

      void updateGoodDeedModerationInFirestore(fbConfig, adminSession.idToken, id, status)
        .then(() => {
          setTimeout(() => {
            void fetchMapSnapshot(fbConfig, year, { forceRefresh: true })
              .then((snap) => {
                if (snap) setLiveMapSnapshot(snap);
              })
              .catch(() => {});
          }, 1500);
        })
        .catch(() => {
          // Admin queue remains optimistic locally; retry on next refresh
        });
    }
  };

  const deleteSubmission = (id: string) => {
    const target = storeRef.current.userSubmissions.find((s) => s.id === id);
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
          const nextRecent = (Array.isArray(prev.recentDeeds) ? prev.recentDeeds : []).filter(
            (item) => item.id !== target.id
          );
          const nextTotal = Object.values(nextCounts).reduce((sum, n) => sum + Number(n || 0), 0);
          return {
            ...prev,
            countsByLocality: nextCounts,
            totalDeeds: nextTotal,
            recentDeeds: nextRecent,
            updatedAt: new Date().toISOString(),
          };
        });
      }

      void deleteGoodDeedInFirestore(fbConfig, adminSession.idToken, id)
        .then(() => {
          setTimeout(() => {
            void fetchMapSnapshot(fbConfig, year, { forceRefresh: true })
              .then((snap) => {
                if (snap) setLiveMapSnapshot(snap);
              })
              .catch(() => {});
          }, 1500);
        })
        .catch(() => {
          // Admin queue remains optimistic locally; retry on next refresh
        });
    }
  };

  const addStatement = (input: Omit<StatementOfSupport, 'id' | 'displayOrder'>) => {
    applyStoreUpdate((prev) => addStatementToStore(prev, input));
  };
  const setStatementStatus = (id: string, status: PublicationStatus) => {
    applyStoreUpdate((prev) => setStatementStatusInStore(prev, id, status));
  };
  const deleteStatement = (id: string) => {
    applyStoreUpdate((prev) => deleteStatementFromStore(prev, id));
  };

  const addOrganisation = (input: Omit<SupportingOrganisation, 'id' | 'displayOrder'>) => {
    applyStoreUpdate((prev) => addOrganisationToStore(prev, input));
  };
  const setOrganisationStatus = (id: string, status: PublicationStatus) => {
    applyStoreUpdate((prev) => setOrganisationStatusInStore(prev, id, status));
  };
  const deleteOrganisation = (id: string) => {
    applyStoreUpdate((prev) => deleteOrganisationFromStore(prev, id));
  };

  const addMediaRelease = (input: Omit<MediaRelease, 'id' | 'slug'>) => {
    applyStoreUpdate((prev) => addMediaReleaseToStore(prev, input));
  };
  const setMediaReleaseStatus = (id: string, status: PublicationStatus) => {
    applyStoreUpdate((prev) => setMediaReleaseStatusInStore(prev, id, status));
  };
  const deleteMediaRelease = (id: string) => {
    applyStoreUpdate((prev) => deleteMediaReleaseFromStore(prev, id));
  };

  const addMediaCoverage = (input: Omit<MediaCoverageItem, 'id'>) => {
    applyStoreUpdate((prev) => addMediaCoverageToStore(prev, input));
  };
  const setMediaCoverageStatus = (id: string, status: PublicationStatus) => {
    applyStoreUpdate((prev) => setMediaCoverageStatusInStore(prev, id, status));
  };
  const deleteMediaCoverage = (id: string) => {
    applyStoreUpdate((prev) => deleteMediaCoverageFromStore(prev, id));
  };

  const addResource = (input: Omit<CampaignResource, 'id'>) => {
    applyStoreUpdate((prev) => addResourceToStore(prev, input));
  };
  const setResourceStatus = (id: string, status: PublicationStatus) => {
    applyStoreUpdate((prev) => setResourceStatusInStore(prev, id, status));
  };
  const deleteResource = (id: string) => {
    applyStoreUpdate((prev) => deleteResourceFromStore(prev, id));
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
    try {
      await publishSiteContentSnapshot(fbConfig, adminSession.idToken, {
        settings: current.settings,
        statements: current.statements.filter((s) => s.status === 'published'),
        organisations: current.organisations.filter((o) => o.status === 'published'),
        mediaReleases: current.mediaReleases.filter((r) => r.status === 'published'),
        mediaCoverage: current.mediaCoverage.filter((c) => c.status === 'published'),
        resources: current.resources.filter((r) => r.status === 'published'),
        updatedAt: new Date().toISOString(),
      });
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
