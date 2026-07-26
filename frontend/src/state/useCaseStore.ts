import { create } from "zustand";

interface CaseData {
  id: number;
  fir_number: string;
  offence: string;
  status: string;
  day_in_investigation: number;
  district: string;
  station: string;
  health_score: number;
  survival_score: number;
}

interface CaseState {
  caseData: CaseData | null;
  loading: boolean;
  setCaseData: (data: CaseData) => void;
  setLoading: (loading: boolean) => void;
}

export const useCaseStore = create<CaseState>((set) => ({
  caseData: null,
  loading: true,

  setCaseData: (data) => set({ caseData: data, loading: false }),
  setLoading: (loading) => set({ loading }),
}));
