import { createContext, useContext, useMemo, useState, type ReactNode } from 'react';
import {
  buildDashboardData,
  loadStoreState,
  saveStoreState,
  submitEnquiryToStore,
  submitGoodDeedToStore,
  updateSubmissionModeration,
  type PrototypeStoreState,
  type SubmitEnquiryInput,
  type SubmitGoodDeedInput,
} from '../services/campaignRepository';
import type {
  CampaignSettings,
  ContactEnquiry,
  GoodDeedSubmission,
  LocalityAggregate,
  ModerationStatus,
  NationalStats,
} from '../types/campaign';

interface CampaignContextValue {
  store: PrototypeStoreState;
  aggregates: LocalityAggregate[];
  stats: NationalStats;
  recentlyIlluminatedId: string | null;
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
}

const CampaignContext = createContext<CampaignContextValue | null>(null);

export function CampaignProvider({ children }: { children: ReactNode }) {
  const [store, setStore] = useState<PrototypeStoreState>(() => loadStoreState());
  const [recentlyIlluminatedId, setRecentlyIlluminatedId] = useState<string | null>(null);

  const { aggregates, stats } = useMemo(() => buildDashboardData(store), [store]);

  const submitGoodDeed = async (input: SubmitGoodDeedInput) => {
    const result = await submitGoodDeedToStore(store, input);
    if (result.ok) {
      setStore(result.nextState);
      setRecentlyIlluminatedId(result.submission.localityId);
      return { ok: true as const, submission: result.submission };
    }
    return result;
  };

  const submitEnquiry = async (input: SubmitEnquiryInput) => {
    const result = await submitEnquiryToStore(store, input);
    if (result.ok) {
      setStore(result.nextState);
      return { ok: true as const, enquiry: result.enquiry };
    }
    return result;
  };

  const setDemoMode = (enabled: boolean) => {
    const next = { ...store, demoMode: enabled };
    saveStoreState(next);
    setStore(next);
  };

  const resetPrototypeData = () => {
    localStorage.removeItem('good-deed-day-prototype-v1');
    setRecentlyIlluminatedId(null);
    setStore(loadStoreState());
  };

  const updateSettings = (partial: Partial<CampaignSettings>) => {
    const next: PrototypeStoreState = {
      ...store,
      settings: { ...store.settings, ...partial },
    };
    saveStoreState(next);
    setStore(next);
  };

  const moderateSubmission = (id: string, status: ModerationStatus) => {
    setStore((prev) => updateSubmissionModeration(prev, id, status));
  };

  return (
    <CampaignContext.Provider
      value={{
        store,
        aggregates,
        stats,
        recentlyIlluminatedId,
        submitGoodDeed,
        submitEnquiry,
        setDemoMode,
        resetPrototypeData,
        updateSettings,
        moderateSubmission,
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
