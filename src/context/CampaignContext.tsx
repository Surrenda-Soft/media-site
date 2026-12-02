import { createContext, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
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
import { getFirebaseConfig, publishSiteContentSnapshot } from '../services/firebaseSnapshotAdapter';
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
  StatementOfSupport,
  SupportingOrganisation,
} from '../types/campaign';

interface CampaignContextValue {
  store: PrototypeStoreState;
  aggregates: LocalityAggregate[];
  stats: NationalStats;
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

  useEffect(() => {
    storeRef.current = store;
  }, [store]);

  const { aggregates, stats } = useMemo(() => buildDashboardData(store), [store]);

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
    if (result.ok) {
      storeRef.current = result.nextState;
      setStore(result.nextState);
      setRecentlyIlluminatedId(result.submission.localityId);
      return { ok: true as const, submission: result.submission };
    }
    return result;
  };

  const submitEnquiry = async (input: SubmitEnquiryInput) => {
    const result = await submitEnquiryToStore(storeRef.current, input);
    if (result.ok) {
      storeRef.current = result.nextState;
      setStore(result.nextState);
      return { ok: true as const, enquiry: result.enquiry };
    }
    return result;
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
    applyStoreUpdate((prev) => updateSubmissionModeration(prev, id, status));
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
