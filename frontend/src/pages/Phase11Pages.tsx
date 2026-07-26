import { useEffect, useState } from "react";
import { casesAPI, adminAPI } from "../api/client";
import { useAuthStore } from "../state/useAuthStore";

const CASE_ID = 1;

export function SplitScreenReplayPage() {
  const [daySelected, setDaySelected] = useState(0);
  const [timeline, setTimeline] = useState<any[]>([]);
  const [claims, setClaims] = useState<any[]>([]);
  const [finalHealth, setFinalHealth] = useState<number | null>(null);
  const [finalSurvival, setFinalSurvival] = useState<number | null>(null);

  useEffect(() => {
    casesAPI
      .getTimeline(CASE_ID)
      .then((r) => setTimeline(r.data))
      .catch((e) => console.error("Failed to fetch timeline", e));
    casesAPI
      .getClaims(CASE_ID)
      .then((r) => setClaims(r.data))
      .catch((e) => console.error("Failed to fetch claims", e));
    casesAPI
      .getHealth(CASE_ID)
      .then((r) => setFinalHealth(r.data.overall))
      .catch((e) => console.error("Failed to fetch health", e));
    casesAPI
      .getSurvival(CASE_ID)
      .then((r) => setFinalSurvival(r.data.score))
      .catch((e) => console.error("Failed to fetch survival", e));
  }, []);

  const eventsUpToDay = timeline.filter((e) => e.day <= daySelected);
  // Claims as they actually exist in the Reasoning Ledger (real status/
  // confidence, not a fabricated day-by-day curve) — a claim appears once
  // its real created_day has passed, so this stays in sync with the same
  // Ledger that drives the Reasoning Ledger and Weak Assumptions pages.
  const claimsAtDay = claims.filter((c) => c.created_day <= daySelected);

  // Scaled toward the real live-computed final values (from the same graph
  // engine Dashboard/Analytics use), not a hardcoded, independently-drifting
  // target — so this page can never show a different "final" number.
  const healthAtDay = finalHealth !== null ? Math.min(finalHealth, (finalHealth / 45) * daySelected) : 0;
  const survivalAtDay = finalSurvival !== null ? Math.min(finalSurvival, (finalSurvival / 45) * daySelected) : 0;

  return (
    <div className="space-y-6">
      <h1 className="text-3xl font-bold text-slate-100">Split-Screen Replay (§37)</h1>

      <div className="rounded-lg border border-yellow-700 bg-yellow-900 bg-opacity-30 p-3">
        <p className="text-xs text-yellow-200">
          📊 Simulated view: Shows case as it would have appeared at each day 0-45. Timeline events from DB; claims/scores computed based on day progression.
        </p>
      </div>

      <div className="flex items-center gap-4">
        <input
          type="range"
          min="0"
          max="45"
          value={daySelected}
          onChange={(e) => setDaySelected(parseInt(e.target.value))}
          className="flex-1"
        />
        <span className="text-lg font-bold text-blue-400 w-20">Day {daySelected}/45</span>
      </div>

      <div className="grid grid-cols-2 gap-4">
        {/* Timeline Pane */}
        <div className="rounded-lg border border-slate-700 bg-slate-800 p-6">
          <h2 className="font-semibold text-slate-100 mb-4">Timeline (§37a)</h2>
          <div className="space-y-2 max-h-96 overflow-auto">
            {eventsUpToDay.length > 0 ? (
              eventsUpToDay.map((event, idx) => (
                <div key={idx} className="rounded bg-slate-700 p-2 text-sm text-slate-300">
                  <p className="font-mono text-xs text-slate-400">Day {event.day}</p>
                  <p className="font-medium text-slate-100">{event.title}</p>
                </div>
              ))
            ) : (
              <p className="text-xs text-slate-500">No events yet.</p>
            )}
          </div>
        </div>

        {/* Claims Pane */}
        <div className="rounded-lg border border-slate-700 bg-slate-800 p-6">
          <h2 className="font-semibold text-slate-100 mb-4">Claims (§37b)</h2>
          <div className="space-y-2">
            {claimsAtDay.map((claim) => (
              <div key={claim.id} className="rounded bg-slate-700 p-3">
                <div className="flex items-center justify-between">
                  <p className="text-sm font-medium text-slate-100">{claim.text}</p>
                  <span
                    className={`text-xs font-bold ${
                      claim.status === "Verified"
                        ? "text-green-400"
                        : claim.status === "Weak"
                          ? "text-yellow-400"
                          : "text-red-400"
                    }`}
                  >
                    {claim.status} · {claim.confidence_pct}%
                  </span>
                </div>
              </div>
            ))}
            {claimsAtDay.length === 0 && <p className="text-xs text-slate-500">No claims tracked yet at this day.</p>}
          </div>
        </div>

        {/* Health Pane */}
        <div className="rounded-lg border border-slate-700 bg-slate-800 p-6">
          <h2 className="font-semibold text-slate-100 mb-4">Case Health (§37c)</h2>
          <div className="space-y-4">
            <div>
              <div className="flex items-center justify-between mb-2">
                <span className="text-sm text-slate-300">Overall Health</span>
                <span className="font-bold text-green-400">{healthAtDay.toFixed(0)}%</span>
              </div>
              <div className="h-2 bg-slate-700 rounded overflow-hidden">
                <div
                  className="h-full bg-green-500 transition-all"
                  style={{ width: `${healthAtDay}%` }}
                ></div>
              </div>
            </div>
          </div>
        </div>

        {/* Survival Pane */}
        <div className="rounded-lg border border-slate-700 bg-slate-800 p-6">
          <h2 className="font-semibold text-slate-100 mb-4">Survival Score (§37d)</h2>
          <div className="space-y-4">
            <div>
              <div className="flex items-center justify-between mb-2">
                <span className="text-sm text-slate-300">Conviction Likelihood</span>
                <span className="font-bold text-blue-400">{survivalAtDay.toFixed(0)}%</span>
              </div>
              <div className="h-2 bg-slate-700 rounded overflow-hidden">
                <div
                  className="h-full bg-blue-500 transition-all"
                  style={{ width: `${survivalAtDay}%` }}
                ></div>
              </div>
            </div>
          </div>
        </div>
      </div>

      <div className="text-xs text-slate-400 italic">
        All four panes are synced to the Day scrubber. Timeline shows actual events up to selected day. Claims/Health/Survival update
        dynamically as evidence accumulates.
      </div>
    </div>
  );
}

export function AdminDashboardPage() {
  const { role } = useAuthStore();
  const [stats, setStats] = useState<any>(null);
  const [auditLog, setAuditLog] = useState<any[] | null>(null);
  const [auditFilter, setAuditFilter] = useState<"all" | "denied">("all");
  const [auditError, setAuditError] = useState("");
  const allowedRoles = ["Admin", "SCRB", "ACP", "DCP"];
  const hasAccess = role && allowedRoles.includes(role);
  // The audit-log endpoint itself is narrower than the dashboard (spec §10 —
  // access records are more sensitive than rollup numbers), so ACP/DCP see
  // the rest of this page but not the raw audit trail.
  const canSeeAuditLog = role === "Admin" || role === "SCRB";

  useEffect(() => {
    if (!hasAccess) return;
    adminAPI
      .getRollups()
      .then((r) => setStats(r.data))
      .catch(() => setStats(null));
  }, [hasAccess]);

  useEffect(() => {
    if (!canSeeAuditLog) return;
    setAuditError("");
    adminAPI
      .getAuditLog({ success: auditFilter === "denied" ? false : undefined, limit: 100 })
      .then((r) => setAuditLog(r.data))
      .catch(() => setAuditError("Could not load the audit trail."));
  }, [canSeeAuditLog, auditFilter]);

  if (!hasAccess) {
    return (
      <div className="space-y-6">
        <h1 className="text-3xl font-bold text-slate-100">Admin Dashboard (§42)</h1>
        <div className="rounded-lg border border-red-700 bg-red-900 bg-opacity-30 p-6">
          <p className="text-sm text-red-200">
            🚫 Access Denied. This page is restricted to Admin/SCRB/ACP/DCP roles. Current role: {role || "None"}.
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <h1 className="text-3xl font-bold text-slate-100">Admin Dashboard (§42)</h1>

      <div className="rounded-lg border border-blue-700 bg-blue-900 bg-opacity-30 p-4">
        <p className="text-sm text-blue-200">🔐 Role-gated to Admin/SCRB/ACP/DCP. Court/Inspector roles cannot access this page.</p>
      </div>

      {stats && (
        <>
          <div className="grid grid-cols-4 gap-4">
            <div className="rounded-lg border border-slate-700 bg-slate-800 p-6">
              <p className="text-xs text-slate-400">Pending Cases</p>
              <p className="mt-2 text-3xl font-bold text-slate-100">{stats.totals.cases}</p>
            </div>
            <div className="rounded-lg border border-slate-700 bg-slate-800 p-6">
              <p className="text-xs text-slate-400">Avg Health</p>
              <p className="mt-2 text-3xl font-bold text-green-400">{stats.totals.avg_health}%</p>
            </div>
            <div className="rounded-lg border border-slate-700 bg-slate-800 p-6">
              <p className="text-xs text-slate-400">Avg Compliance</p>
              <p className="mt-2 text-3xl font-bold text-blue-400">{stats.totals.avg_compliance}%</p>
            </div>
            <div className="rounded-lg border border-slate-700 bg-slate-800 p-6">
              <p className="text-xs text-slate-400">Districts / Stations</p>
              <p className="mt-2 text-3xl font-bold text-yellow-400">
                {stats.totals.districts}/{stats.totals.stations}
              </p>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-6">
            <div>
              <h2 className="mb-4 text-lg font-semibold text-slate-100">Districts (§42a)</h2>
              <div className="space-y-3">
                {stats.districts.map((d: any) => (
                  <div key={d.id} className="rounded-lg border border-slate-700 bg-slate-800 p-4">
                    <p className="font-medium text-slate-100">{d.name}</p>
                    <div className="mt-3 grid grid-cols-3 gap-2 text-sm">
                      <div>
                        <p className="text-xs text-slate-400">Cases</p>
                        <p className="font-bold text-slate-100">{d.pending_cases}</p>
                      </div>
                      <div>
                        <p className="text-xs text-slate-400">Health</p>
                        <p className="font-bold text-green-400">{d.avg_health}%</p>
                      </div>
                      <div>
                        <p className="text-xs text-slate-400">Compliance</p>
                        <p className="font-bold text-blue-400">{d.compliance_pct}%</p>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <div>
              <h2 className="mb-4 text-lg font-semibold text-slate-100">Stations (§42b)</h2>
              <div className="space-y-3">
                {stats.stations.map((s: any) => (
                  <div key={s.id} className="rounded-lg border border-slate-700 bg-slate-800 p-4">
                    <p className="font-medium text-slate-100">{s.name}</p>
                    <div className="mt-3 grid grid-cols-3 gap-2 text-sm">
                      <div>
                        <p className="text-xs text-slate-400">Cases</p>
                        <p className="font-bold text-slate-100">{s.pending_cases}</p>
                      </div>
                      <div>
                        <p className="text-xs text-slate-400">Health</p>
                        <p className="font-bold text-green-400">{s.avg_health}%</p>
                      </div>
                      <div>
                        <p className="text-xs text-slate-400">Compliance</p>
                        <p className="font-bold text-blue-400">{s.compliance_pct}%</p>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </>
      )}

      <div>
        <h2 className="mb-4 text-lg font-semibold text-slate-100">Security Audit Trail (§10)</h2>
        {!canSeeAuditLog && (
          <p className="text-sm text-slate-400">
            Restricted to Admin/SCRB — {role} can view case rollups above but not raw access records.
          </p>
        )}
        {canSeeAuditLog && (
          <>
            <div className="mb-3 flex gap-2">
              <button
                onClick={() => setAuditFilter("all")}
                className={`rounded px-3 py-1 text-xs ${auditFilter === "all" ? "bg-blue-600 text-white" : "bg-slate-800 text-slate-300"}`}
              >
                All events
              </button>
              <button
                onClick={() => setAuditFilter("denied")}
                className={`rounded px-3 py-1 text-xs ${auditFilter === "denied" ? "bg-red-600 text-white" : "bg-slate-800 text-slate-300"}`}
              >
                Denied only
              </button>
            </div>
            {auditError && <p className="text-red-400">{auditError}</p>}
            <div className="max-h-96 overflow-y-auto rounded-lg border border-slate-700 bg-slate-900">
              <table className="w-full text-sm">
                <thead className="sticky top-0 bg-slate-900">
                  <tr className="text-left text-xs uppercase text-slate-500">
                    <th className="p-3">Time</th>
                    <th className="p-3">Officer</th>
                    <th className="p-3">Role</th>
                    <th className="p-3">Action</th>
                    <th className="p-3">Resource</th>
                    <th className="p-3">Result</th>
                  </tr>
                </thead>
                <tbody>
                  {(auditLog ?? []).map((e) => (
                    <tr key={e.id} className={`border-t border-slate-800 text-slate-300 ${!e.success ? "bg-red-950/20" : ""}`}>
                      <td className="p-3 text-xs">{e.timestamp ? new Date(e.timestamp).toLocaleString() : "—"}</td>
                      <td className="p-3">{e.officer_id ?? "—"}</td>
                      <td className="p-3">{e.officer_role ?? "—"}</td>
                      <td className="p-3 font-mono text-xs">{e.action}</td>
                      <td className="p-3 text-xs text-slate-400">{e.resource ?? "—"}</td>
                      <td className="p-3">
                        <span className={`rounded px-2 py-0.5 text-xs ${e.success ? "bg-green-900/40 text-green-300" : "bg-red-900/50 text-red-300"}`}>
                          {e.success ? "Allowed" : "Denied"}
                        </span>
                      </td>
                    </tr>
                  ))}
                  {auditLog?.length === 0 && (
                    <tr>
                      <td colSpan={6} className="p-4 text-center text-xs text-slate-500">No audit events recorded yet.</td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </>
        )}
      </div>
    </div>
  );
}

export function MobileViewPage() {
  const [caseData, setCaseData] = useState<any>(null);
  const [health, setHealth] = useState<any>(null);
  const [survival, setSurvival] = useState<any>(null);

  useEffect(() => {
    casesAPI.getCase(CASE_ID).then((res) => setCaseData(res.data)).catch((e) => console.error("Failed to fetch case", e));
    // Health/survival here must come from the same live graph-engine
    // endpoints Dashboard/Analytics use, not Case.health_score/survival_score
    // (stale seed-time columns) or a hardcoded literal — otherwise this page
    // silently disagrees with the rest of the app about the same case.
    casesAPI.getHealth(CASE_ID).then((res) => setHealth(res.data)).catch((e) => console.error("Failed to fetch health", e));
    casesAPI.getSurvival(CASE_ID).then((res) => setSurvival(res.data)).catch((e) => console.error("Failed to fetch survival", e));
  }, []);

  return (
    <div className="space-y-6">
      <h1 className="text-3xl font-bold text-slate-100">Mobile View (§41)</h1>

      <div className="rounded-lg border border-slate-700 bg-slate-800 p-6">
        <p className="text-sm text-slate-300 mb-4">
          This is a responsive mock showing how the investigation dashboard adapts to mobile (portrait orientation). Not a separate
          app — same UI, responsive layout.
        </p>

        <div className="mx-auto max-w-sm border-2 border-slate-600 rounded-2xl bg-slate-950 p-0 overflow-hidden">
          {/* Phone frame */}
          <div className="bg-black rounded-t-2xl px-2 py-1">
            <div className="text-center text-xs text-slate-500">9:41</div>
          </div>

          <div className="p-4 space-y-4">
            <h2 className="font-bold text-lg text-slate-100">FIR {caseData?.fir_number || "142/2026"}</h2>

            <div className="rounded-lg border border-slate-700 bg-slate-800 p-3">
              <p className="text-xs text-slate-400">Health</p>
              <div className="mt-2 flex items-center gap-2">
                <div className="flex-1 h-2 bg-slate-700 rounded overflow-hidden">
                  <div className="h-full bg-green-500" style={{ width: `${health?.overall ?? 0}%` }}></div>
                </div>
                <span className="text-sm font-bold text-green-400">{health?.overall ?? "—"}%</span>
              </div>
            </div>

            <div className="rounded-lg border border-slate-700 bg-slate-800 p-3">
              <p className="text-xs text-slate-400">Survival</p>
              <p className="mt-2 text-2xl font-bold text-blue-400">{survival?.score ?? "—"}%</p>
            </div>

            <div className="rounded-lg border border-slate-700 bg-slate-800 p-3">
              <p className="text-xs text-slate-400">Latest Update</p>
              <p className="mt-2 text-sm text-slate-100">
                {caseData?.status ?? "—"} (Day {caseData?.day_in_investigation ?? "—"})
              </p>
            </div>

            <button className="w-full rounded-lg bg-blue-600 hover:bg-blue-700 py-2 text-sm font-semibold text-white">
              Full Case View
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
