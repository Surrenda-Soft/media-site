import { createContext, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import {
  buildDashboardData,
  loadStoreState,
  resetStoreState,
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
  const storeRef = useRef<PrototypeStoreState>(store);
  const [recentlyIlluminatedId, setRecentlyIlluminatedId] = useState<string | null>(null);

  useEffect(() => {
    storeRef.current = store;
  }, [store]);

  const { aggregates, stats } = useMemo(() => buildDashboardData(store), [store]);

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
    setStore((prev) => {
      const next = updateSubmissionModeration(prev, id, status);
      storeRef.current = next;
      return next;
    });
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
