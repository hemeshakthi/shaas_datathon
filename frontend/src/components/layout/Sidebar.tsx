import { Link } from "react-router-dom";
import { useTranslation } from "react-i18next";

const navItems = [
  { key: "dashboard", path: "/" },
  { key: "timeline", path: "/timeline" },
  { key: "replay", path: "/replay" },
  { key: "reasoningLedger", path: "/reasoning-ledger" },
  { key: "chat", path: "/chat" },
  { key: "weakAssumptions", path: "/weak-assumptions" },
  { key: "evidenceViewer", path: "/evidence-viewer" },
  { key: "phoneForensics", path: "/phone-forensics" },
  { key: "callAnalysis", path: "/call-analysis" },
  { key: "cctvViewer", path: "/cctv-viewer" },
  { key: "evidenceHeatmap", path: "/evidence-heatmap" },
  { key: "officerHandover", path: "/officer-handover" },
  { key: "officerActivity", path: "/officer-activity" },
  { key: "networkGraph", path: "/network-graph" },
  { key: "offenderProfiling", path: "/offender-profiling" },
  { key: "decisionSupport", path: "/decision-support" },
  { key: "financialCrime", path: "/financial-crime" },
  { key: "forecasting", path: "/forecasting" },
  { key: "voice", path: "/voice" },
  { key: "camera", path: "/camera" },
  { key: "learning", path: "/learning" },
  { key: "bnssCompliance", path: "/bnss-compliance" },
  { key: "courtPrep", path: "/court-prep" },
  { key: "postReview", path: "/post-review" },
  { key: "maps", path: "/maps" },
  { key: "analytics", path: "/analytics" },
  { key: "documents", path: "/documents" },
  { key: "notifications", path: "/notifications" },
  { key: "activityFeed", path: "/activity" },
  { key: "splitReplay", path: "/split-replay" },
  { key: "mobileView", path: "/mobile" },
  { key: "settings", path: "/settings" },
  { key: "adminDashboard", path: "/admin-dashboard" },
];

export function Sidebar() {
  const { t } = useTranslation();

  return (
    <div className="sticky top-0 h-screen w-64 shrink-0 overflow-y-auto border-r border-slate-700 bg-slate-900 p-4">
      <h2 className="mb-4 text-sm font-semibold text-slate-400 uppercase tracking-wider">
        {t("nav.section")}
      </h2>
      <nav className="space-y-1">
        {navItems.map((item) => (
          <Link
            key={item.path}
            to={item.path}
            className="block rounded px-3 py-2 text-sm text-slate-300 hover:bg-slate-800 hover:text-slate-100"
          >
            {t(`nav.${item.key}`)}
          </Link>
        ))}
      </nav>
    </div>
  );
}
