import { useEffect } from "react";
import {
  BrowserRouter as Router,
  Routes,
  Route,
  Navigate,
  Outlet,
  useLocation,
} from "react-router-dom";
import { useAuthStore } from "./state/useAuthStore";
import { Sidebar } from "./components/layout/Sidebar";
import { TopBar } from "./components/layout/TopBar";
import { CopilotPanel } from "./components/layout/CopilotPanel";
import { ErrorBoundary } from "./components/layout/ErrorBoundary";
import { Login } from "./pages/Login";
import { Dashboard } from "./pages/Dashboard";
import { Timeline } from "./pages/Placeholders";
import { ReasoningLedger } from "./pages/ReasoningLedger";
import { Chat } from "./pages/Chat";
import { WeakAssumptions } from "./pages/WeakAssumptions";
import { Replay } from "./pages/Replay";
import { EvidenceSearch } from "./pages/EvidenceSearch";
import { EvidenceViewerPage } from "./pages/EvidenceViewerPage";
import { PhonePage } from "./pages/PhonePage";
import { CallAnalysisPage } from "./pages/CallAnalysisPage";
import { CCTVViewerPage } from "./pages/CCTVViewerPage";
import { EvidenceHeatmapPage } from "./pages/EvidenceHeatmapPage";
import { OfficerHandoverPage } from "./pages/OfficerHandoverPage";
import { OfficerActivityPage } from "./pages/OfficerActivityPage";
import { NetworkGraphPage } from "./pages/NetworkGraphPage";
import { OffenderProfilingPage } from "./pages/OffenderProfilingPage";
import { DecisionSupportPage } from "./pages/DecisionSupportPage";
import { FinancialCrimePage } from "./pages/FinancialCrimePage";
import { ForecastingPage } from "./pages/ForecastingPage";
import { VoicePage } from "./pages/VoicePage";
import { CameraPage } from "./pages/CameraPage";
import {
  InstitutionalLearningPage,
  BNSSCompliancePage,
  PostInvestigationReviewPage,
  CourtPrepPage,
} from "./pages/Phase9Pages";
import {
  MapsPage,
  AnalyticsPage,
  DocumentsPage,
  NotificationsPage,
  ActivityFeedPage,
  SettingsPage,
} from "./pages/Phase10Pages";
import {
  SplitScreenReplayPage,
  AdminDashboardPage,
  MobileViewPage,
} from "./pages/Phase11Pages";

/** Roles allowed into the admin rollup views (spec §42). */
const ADMIN_ROLES = ["Admin", "SCRB", "ACP", "DCP"];

/** Redirects to the login screen when there is no authenticated session. */
function ProtectedRoute() {
  const isAuthenticated = useAuthStore((s) => s.isAuthenticated);
  const location = useLocation();
  if (!isAuthenticated) {
    return <Navigate to="/login" replace state={{ from: location }} />;
  }
  return <Outlet />;
}

/** Gates a subtree to a set of roles, rendering an inline notice otherwise. */
function RoleGate({ allow }: { allow: string[] }) {
  const role = useAuthStore((s) => s.role);
  if (!role || !allow.includes(role)) {
    return (
      <div className="rounded-lg border border-red-700 bg-red-950/40 p-6">
        <h2 className="text-lg font-semibold text-red-200">Access restricted</h2>
        <p className="mt-2 text-sm text-red-300/80">
          This view is limited to {allow.join(", ")} roles. Current role: {role ?? "none"}.
        </p>
      </div>
    );
  }
  return <Outlet />;
}

/** The authenticated chrome: sidebar, top bar, copilot rail, and routed content. */
function AppLayout() {
  const location = useLocation();
  return (
    <div className="flex min-h-screen bg-slate-950 text-slate-100">
      <Sidebar />
      <div className="flex flex-1 flex-col">
        <TopBar />
        <div className="flex-1 overflow-auto bg-slate-950 p-8">
          {/* resetKey clears a caught error as soon as the user navigates away */}
          <ErrorBoundary resetKey={location.pathname}>
            <Outlet />
          </ErrorBoundary>
        </div>
      </div>
      <CopilotPanel />
    </div>
  );
}

export default function App() {
  useEffect(() => {
    document.title = "IKE — Investigation Knowledge Engine";
  }, []);

  return (
    <Router>
      <Routes>
        <Route path="/login" element={<Login />} />

        <Route element={<ProtectedRoute />}>
          <Route element={<AppLayout />}>
            <Route path="/" element={<Dashboard />} />
            <Route path="/timeline" element={<Timeline />} />
            <Route path="/replay" element={<Replay />} />
            <Route path="/reasoning-ledger" element={<ReasoningLedger />} />
            <Route path="/chat" element={<Chat />} />
            <Route path="/weak-assumptions" element={<WeakAssumptions />} />
            <Route path="/evidence-viewer" element={<EvidenceViewerPage />} />
            <Route path="/phone-forensics" element={<PhonePage />} />
            <Route path="/call-analysis" element={<CallAnalysisPage />} />
            <Route path="/cctv-viewer" element={<CCTVViewerPage />} />
            <Route path="/evidence-heatmap" element={<EvidenceHeatmapPage />} />
            <Route path="/ai-evidence-search" element={<EvidenceSearch />} />
            <Route path="/officer-handover" element={<OfficerHandoverPage />} />
            <Route path="/officer-activity" element={<OfficerActivityPage />} />
            <Route path="/network-graph" element={<NetworkGraphPage />} />
            <Route path="/offender-profiling" element={<OffenderProfilingPage />} />
            <Route path="/decision-support" element={<DecisionSupportPage />} />
            <Route path="/financial-crime" element={<FinancialCrimePage />} />
            <Route path="/forecasting" element={<ForecastingPage />} />
            <Route path="/voice" element={<VoicePage />} />
            <Route path="/camera" element={<CameraPage />} />
            <Route path="/learning" element={<InstitutionalLearningPage />} />
            <Route path="/bnss-compliance" element={<BNSSCompliancePage />} />
            <Route path="/court-prep" element={<CourtPrepPage />} />
            <Route path="/post-review" element={<PostInvestigationReviewPage />} />
            <Route path="/maps" element={<MapsPage />} />
            <Route path="/analytics" element={<AnalyticsPage />} />
            <Route path="/documents" element={<DocumentsPage />} />
            <Route path="/settings" element={<SettingsPage />} />
            <Route path="/notifications" element={<NotificationsPage />} />
            <Route path="/activity" element={<ActivityFeedPage />} />
            <Route path="/split-replay" element={<SplitScreenReplayPage />} />
            <Route path="/mobile" element={<MobileViewPage />} />

            {/* Role-gated admin rollups (spec §42) */}
            <Route element={<RoleGate allow={ADMIN_ROLES} />}>
              <Route path="/admin-dashboard" element={<AdminDashboardPage />} />
            </Route>
          </Route>
        </Route>

        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </Router>
  );
}
