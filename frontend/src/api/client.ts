import axios from "axios";
import { useAuthStore } from "../state/useAuthStore";

const API_URL = import.meta.env.VITE_API_URL ?? "http://localhost:8001";

const client = axios.create({ baseURL: API_URL });

// Attach the JWT from the auth store to every request.
client.interceptors.request.use((config) => {
  const token = useAuthStore.getState().token;
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

export const authAPI = {
  login: (username: string, password: string) =>
    client.post("/auth/login", { username, password }),
};

export const casesAPI = {
  // core case
  listAll: () => client.get(`/cases`),
  getCase: (caseId: number) => client.get(`/cases/${caseId}`),
  getClaims: (caseId: number) => client.get(`/cases/${caseId}/claims`),
  getClaimChain: (caseId: number, claimId: number) =>
    client.get(`/cases/${caseId}/claims/${claimId}/chain`),
  getHealth: (caseId: number) => client.get(`/cases/${caseId}/health`),
  getSurvival: (caseId: number) => client.get(`/cases/${caseId}/survival`),
  getTimeline: (caseId: number) => client.get(`/cases/${caseId}/timeline`),
  getBnssCompliance: (caseId: number) => client.get(`/cases/${caseId}/bnss-compliance`),
  getPostReview: (caseId: number) =>
    client.get(`/cases/${caseId}/post-investigation-review`),
  getCopilot: (caseId: number) => client.get(`/cases/${caseId}/copilot`),
  search: (caseId: number, q: string) =>
    client.get(`/cases/${caseId}/search`, { params: { q } }),

  // data-view screens (real tables)
  getEvidence: (caseId: number) => client.get(`/cases/${caseId}/evidence`),
  getDocuments: (caseId: number) => client.get(`/cases/${caseId}/documents`),
  getNotifications: (caseId: number) => client.get(`/cases/${caseId}/notifications`),
  getActivity: (caseId: number) => client.get(`/cases/${caseId}/activity`),
  getPeople: (caseId: number) => client.get(`/cases/${caseId}/people`),
  getNetwork: (caseId: number) => client.get(`/cases/${caseId}/network`),
  getWeakAssumptions: (caseId: number) => client.get(`/cases/${caseId}/weak-assumptions`),
  getAnalytics: (caseId: number) => client.get(`/cases/${caseId}/analytics`),

  // mutation
  addEvidence: (caseId: number, evidenceId: number, claimId: number, relation = "Corroborates") =>
    client.post(`/cases/${caseId}/evidence`, null, {
      params: { evidence_id: evidenceId, claim_id: claimId, relation },
    }),
};

export const adminAPI = {
  getLearningPatterns: () => client.get(`/learning-patterns`),
  getRollups: () => client.get(`/admin/rollups`),
  resetDemo: () => client.post(`/admin/reset-demo`),
  getAuditLog: (params?: { limit?: number; success?: boolean }) =>
    client.get(`/admin/audit-log`, { params }),
};

export const analyticsAPI = {
  getNetwork: () => client.get(`/analytics/network`),
  getPatterns: () => client.get(`/analytics/patterns`),
  getSociological: () => client.get(`/analytics/sociological`),
  getOffenders: () => client.get(`/analytics/offenders`),
  getOffenderDetail: (offenderId: number) => client.get(`/analytics/offenders/${offenderId}`),
  getDecisionSupport: (caseId: number) => client.get(`/analytics/decision-support/${caseId}`),
  getFinancial: (caseId?: number) =>
    client.get(`/analytics/financial`, { params: caseId ? { case_id: caseId } : {} }),
  getForecast: () => client.get(`/analytics/forecast`),
};

export const chatAPI = {
  ask: (caseId: number, question: string, sessionId?: number | null) =>
    client.post(`/chat`, { case_id: caseId, question, session_id: sessionId ?? null }),
  history: (sessionId: number) =>
    client.get(`/chat/sessions/${sessionId}/history`),
};

export default client;
