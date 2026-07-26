import { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import { MapContainer, TileLayer, Marker, Popup } from "react-leaflet";
import L from "leaflet";
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, LineChart, Line } from "recharts";
import { casesAPI, analyticsAPI } from "../api/client";
import { useAuthStore } from "../state/useAuthStore";

const CASE_ID = 1;

const crimeMarker = new L.Icon({
  iconUrl:
    "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24' fill='%23ef4444'%3E%3Cpath d='M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2z'/%3E%3C/svg%3E",
  iconSize: [28, 28],
  popupAnchor: [0, -14],
});

/** Small helper for the "where does this data come from" banner (spec §11). */
function SourceNote({ children }: { children: React.ReactNode }) {
  return (
    <div className="rounded-lg border border-slate-700 bg-slate-800/60 p-3">
      <p className="text-xs text-slate-400">{children}</p>
    </div>
  );
}

// --- Maps (§16): static landmarks, no live GPS ------------------------------
export function MapsPage() {
  return (
    <div className="space-y-6">
      <h1 className="text-3xl font-bold text-slate-100">Maps</h1>
      <SourceNote>
        Static case landmarks (spec §16): crime location, tower ping BLR-WF-0412, ransom drop point.
      </SourceNote>
      <div className="h-96 overflow-hidden rounded-lg border border-slate-700">
        <MapContainer center={[13.0827, 77.6025]} zoom={13} style={{ height: "100%" }}>
          <TileLayer
            attribution="&copy; OpenStreetMap contributors"
            url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
          />
          <Marker position={[13.0827, 77.6025]} icon={crimeMarker}>
            <Popup>Crime Location — Whitefield, Bengaluru</Popup>
          </Marker>
          <Marker position={[13.085, 77.603]}>
            <Popup>Tower BLR-WF-0412 — cell ping, 22:10–22:40</Popup>
          </Marker>
          <Marker position={[13.081, 77.607]}>
            <Popup>Ransom Drop Point — ATM near shop</Popup>
          </Marker>
        </MapContainer>
      </div>
    </div>
  );
}

// --- Analytics (§17): aggregated from case rows -----------------------------
export function AnalyticsPage() {
  const [data, setData] = useState<any>(null);
  const [error, setError] = useState("");
  const [patterns, setPatterns] = useState<any>(null);
  const [patternsError, setPatternsError] = useState("");

  useEffect(() => {
    casesAPI
      .getAnalytics(CASE_ID)
      .then((r) => setData(r.data))
      .catch(() => setError("Could not load analytics."));
    analyticsAPI
      .getPatterns()
      .then((r) => setPatterns(r.data))
      .catch(() => setPatternsError("Could not load cross-case crime patterns."));
  }, []);

  if (error) return <p className="text-red-400">{error}</p>;
  if (!data) return <p className="text-slate-400">Loading analytics…</p>;

  const categoryData = patterns ? Object.entries(patterns.category_counts).map(([category, count]) => ({ category, count })) : [];
  const monthlyData = patterns ? Object.entries(patterns.monthly_trend).map(([month, count]) => ({ month, count })) : [];

  const evidenceTypes = Object.entries(data.evidence_by_type) as [string, number][];

  return (
    <div className="space-y-6">
      <h1 className="text-3xl font-bold text-slate-100">Analytics</h1>
      <SourceNote>Computed live from Case, EvidenceItem and Claim rows via the graph engine.</SourceNote>

      <div className="grid grid-cols-3 gap-4">
        <div className="rounded-lg border border-slate-700 bg-slate-800 p-6">
          <p className="text-xs text-slate-400">Case Age</p>
          <p className="mt-2 text-3xl font-bold text-blue-400">
            {data.case_age.current}
            <span className="text-sm text-slate-400"> / {data.case_age.length} days</span>
          </p>
        </div>
        <div className="rounded-lg border border-slate-700 bg-slate-800 p-6">
          <p className="text-xs text-slate-400">Case Health</p>
          <p className="mt-2 text-3xl font-bold text-green-400">{data.health.overall}%</p>
        </div>
        <div className="rounded-lg border border-slate-700 bg-slate-800 p-6">
          <p className="text-xs text-slate-400">Survival</p>
          <p className="mt-2 text-3xl font-bold text-amber-400">{data.survival.score}%</p>
        </div>
      </div>

      <div className="rounded-lg border border-slate-700 bg-slate-800 p-6">
        <p className="mb-4 text-sm font-semibold text-slate-300">Evidence by Type</p>
        <div className="grid grid-cols-4 gap-2">
          {evidenceTypes.map(([type, count]) => (
            <div key={type} className="rounded bg-slate-700 p-3 text-center">
              <p className="text-xs text-slate-400">{type}</p>
              <p className="text-lg font-bold text-slate-100">{count}</p>
            </div>
          ))}
        </div>
      </div>

      <div className="rounded-lg border border-slate-700 bg-slate-800 p-6">
        <p className="mb-4 text-sm font-semibold text-slate-300">Claim Confidence</p>
        <div className="space-y-3">
          {data.claim_confidence.map((c: any) => (
            <div key={c.id} className="flex items-center gap-4">
              <span className="w-56 truncate text-sm text-slate-300" title={c.text}>
                {c.text}
              </span>
              <div className="h-2 flex-1 overflow-hidden rounded bg-slate-700">
                <div
                  className={`h-full ${
                    c.confidence >= 75 ? "bg-green-500" : c.confidence >= 30 ? "bg-yellow-500" : "bg-gray-500"
                  }`}
                  style={{ width: `${c.confidence}%` }}
                />
              </div>
              <span className="w-12 text-right text-sm font-bold text-slate-200">
                {Math.round(c.confidence)}%
              </span>
            </div>
          ))}
        </div>
      </div>

      <div className="border-t border-slate-800 pt-6">
        <h2 className="mb-1 text-2xl font-bold text-slate-100">Crime Pattern & Trend Analytics (Cross-Case)</h2>
        {patternsError && <p className="text-red-400">{patternsError}</p>}
        {patterns && (
          <>
            <SourceNote>{patterns.sample_size_note}</SourceNote>
            <div className="mt-4 grid grid-cols-3 gap-4">
              <div className="rounded-lg border border-slate-700 bg-slate-800 p-6 text-center">
                <p className="text-3xl font-bold text-slate-100">{patterns.total_incidents}</p>
                <p className="text-xs text-slate-400">Total incidents tracked</p>
              </div>
              <div className="rounded-lg border border-slate-700 bg-slate-800 p-6 text-center">
                <p className="text-3xl font-bold text-orange-400">{patterns.organized_crime_share_pct}%</p>
                <p className="text-xs text-slate-400">Flagged organized crime</p>
              </div>
              <div className="rounded-lg border border-slate-700 bg-slate-800 p-6 text-center">
                <p className="text-3xl font-bold text-slate-100">{patterns.district_hotspots[0]?.district ?? "—"}</p>
                <p className="text-xs text-slate-400">Top hotspot ({patterns.district_hotspots[0]?.count ?? 0} incidents)</p>
              </div>
            </div>

            <div className="mt-4 grid grid-cols-2 gap-4">
              <div className="rounded-lg border border-slate-700 bg-slate-900 p-4">
                <h3 className="mb-3 text-sm font-semibold text-slate-300">Incidents by Category</h3>
                <ResponsiveContainer width="100%" height={220}>
                  <BarChart data={categoryData}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#334155" />
                    <XAxis dataKey="category" tick={{ fill: "#94a3b8", fontSize: 10 }} interval={0} angle={-25} textAnchor="end" height={70} />
                    <YAxis tick={{ fill: "#94a3b8", fontSize: 10 }} allowDecimals={false} />
                    <Tooltip contentStyle={{ background: "#1e293b", border: "1px solid #334155" }} />
                    <Bar dataKey="count" fill="#3b82f6" />
                  </BarChart>
                </ResponsiveContainer>
              </div>
              <div className="rounded-lg border border-slate-700 bg-slate-900 p-4">
                <h3 className="mb-3 text-sm font-semibold text-slate-300">Monthly Trend</h3>
                <ResponsiveContainer width="100%" height={220}>
                  <LineChart data={monthlyData}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#334155" />
                    <XAxis dataKey="month" tick={{ fill: "#94a3b8", fontSize: 10 }} />
                    <YAxis tick={{ fill: "#94a3b8", fontSize: 10 }} allowDecimals={false} />
                    <Tooltip contentStyle={{ background: "#1e293b", border: "1px solid #334155" }} />
                    <Line type="monotone" dataKey="count" stroke="#22c55e" strokeWidth={2} />
                  </LineChart>
                </ResponsiveContainer>
              </div>
            </div>

            <div className="mt-4 rounded-lg border border-slate-700 bg-slate-900 p-4">
              <h3 className="mb-3 text-sm font-semibold text-slate-300">District Hotspots</h3>
              <div className="space-y-2">
                {patterns.district_hotspots.map((h: any) => (
                  <div key={h.district} className="flex items-center gap-3">
                    <span className="w-40 text-sm text-slate-300">{h.district}</span>
                    <div className="h-3 flex-1 rounded bg-slate-800">
                      <div
                        className="h-3 rounded bg-red-500"
                        style={{ width: `${(h.count / patterns.district_hotspots[0].count) * 100}%` }}
                      />
                    </div>
                    <span className="w-6 text-right text-sm text-slate-400">{h.count}</span>
                  </div>
                ))}
              </div>
            </div>

            {patterns.recurring_mo_clusters.length > 0 && (
              <div className="mt-4 rounded-lg border border-slate-700 bg-slate-900 p-4">
                <h3 className="mb-3 text-sm font-semibold text-slate-300">Recurring Modus-Operandi Clusters</h3>
                <div className="space-y-3">
                  {patterns.recurring_mo_clusters.map((cluster: any, i: number) => (
                    <div key={i} className="rounded border border-slate-700 bg-slate-800 p-3">
                      <p className="text-xs text-slate-500">
                        Shared terms: <span className="text-slate-300">{cluster.shared_tokens.join(", ")}</span>
                      </p>
                      <p className="mt-1 text-sm text-slate-200">
                        {cluster.cases.map((c: any) => `${c.fir_number} (${c.location})`).join("  •  ")}
                      </p>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
}

// --- Documents (§15) --------------------------------------------------------
export function DocumentsPage() {
  const [docs, setDocs] = useState<any[]>([]);
  const [error, setError] = useState("");

  useEffect(() => {
    casesAPI
      .getDocuments(CASE_ID)
      .then((r) => setDocs(r.data))
      .catch(() => setError("Could not load documents."));
  }, []);

  return (
    <div className="space-y-6">
      <h1 className="text-3xl font-bold text-slate-100">Documents</h1>
      <SourceNote>Case file — {docs.length} documents from the Document table.</SourceNote>
      {error && <p className="text-red-400">{error}</p>}
      <div className="grid grid-cols-2 gap-4">
        {docs.map((d) => (
          <div
            key={d.id}
            className="flex items-start gap-4 rounded-lg border border-slate-700 bg-slate-800 p-6 hover:border-slate-600"
          >
            <div className="text-3xl">📄</div>
            <div className="flex-1">
              <p className="font-medium text-slate-100">{d.title}</p>
              <p className="text-xs text-slate-500">
                {d.type} · {d.file_ref ?? "no file"}
              </p>
              {d.related_claim_id && (
                <span className="mt-2 inline-block rounded bg-blue-900/50 px-2 py-0.5 text-xs text-blue-300">
                  linked to Claim {d.related_claim_id}
                </span>
              )}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

// --- Notifications (§20) ----------------------------------------------------
const NOTIF_ICON: Record<string, string> = {
  fsl_delay: "⏱️",
  weak_assumption: "⚠️",
  bnss_alert: "🔴",
  handover: "📋",
  court_date: "📅",
};

export function NotificationsPage() {
  const [notes, setNotes] = useState<any[]>([]);
  const [error, setError] = useState("");

  useEffect(() => {
    casesAPI
      .getNotifications(CASE_ID)
      .then((r) => setNotes(r.data))
      .catch(() => setError("Could not load notifications."));
  }, []);

  return (
    <div className="space-y-6">
      <h1 className="text-3xl font-bold text-slate-100">Notifications</h1>
      <SourceNote>Live from the Notification table — {notes.filter((n) => !n.read).length} unread.</SourceNote>
      {error && <p className="text-red-400">{error}</p>}
      <div className="space-y-2">
        {notes.map((n) => (
          <div
            key={n.id}
            className={`flex items-center gap-3 rounded-lg border p-4 ${
              n.read ? "border-slate-700 bg-slate-800" : "border-blue-700 bg-blue-950/40"
            }`}
          >
            <span className="text-xl">{NOTIF_ICON[n.type] ?? "🔔"}</span>
            <div className="flex-1">
              <p className="text-sm text-slate-100">{n.message}</p>
              <p className="text-xs text-slate-500">Day {n.day}</p>
            </div>
            {!n.read && <span className="h-2 w-2 rounded-full bg-blue-400" />}
          </div>
        ))}
      </div>
    </div>
  );
}

// --- Live Activity Feed (§35) ----------------------------------------------
export function ActivityFeedPage() {
  const [items, setItems] = useState<any[]>([]);
  const [error, setError] = useState("");

  useEffect(() => {
    casesAPI
      .getActivity(CASE_ID)
      .then((r) => setItems(r.data))
      .catch(() => setError("Could not load activity."));
  }, []);

  return (
    <div className="space-y-6">
      <h1 className="text-3xl font-bold text-slate-100">Live Activity Feed (§35)</h1>
      <SourceNote>Audit trail from the ActivityLogEntry table, joined to officers.</SourceNote>
      {error && <p className="text-red-400">{error}</p>}
      <div className="space-y-1 border-l-2 border-blue-500 pl-6">
        {items.map((a) => (
          <div key={a.id} className="relative pb-6">
            <div className="absolute left-[-31px] top-1 h-6 w-6 rounded-full border-2 border-blue-500 bg-slate-900" />
            <p className="text-xs text-slate-500">{new Date(a.timestamp).toDateString()}</p>
            <p className="text-sm font-semibold text-slate-100">{a.officer}</p>
            <p className="text-sm text-slate-300">{a.action}</p>
          </div>
        ))}
      </div>
    </div>
  );
}

// --- Settings (§19) ---------------------------------------------------------
export function SettingsPage() {
  const { username, role } = useAuthStore();
  const { t, i18n } = useTranslation();

  return (
    <div className="space-y-6">
      <h1 className="text-3xl font-bold text-slate-100">{t("settings.title")}</h1>

      <div className="rounded-lg border border-slate-700 bg-slate-800 p-6">
        <h2 className="mb-4 font-semibold text-slate-100">{t("settings.signedInOfficer")}</h2>
        <div className="space-y-2 text-sm">
          <p>
            <span className="text-slate-400">{t("settings.username")}:</span>{" "}
            <span className="font-mono text-slate-100">{username ?? "—"}</span>
          </p>
          <p>
            <span className="text-slate-400">{t("settings.role")}:</span>{" "}
            <span className="text-slate-100">{role ?? "—"}</span>
          </p>
        </div>
      </div>

      <div className="rounded-lg border border-slate-700 bg-slate-800 p-6">
        <h2 className="mb-4 font-semibold text-slate-100">{t("settings.preferences")}</h2>
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <span className="text-sm text-slate-300">{t("settings.theme")}</span>
            <span className="rounded bg-slate-700 px-3 py-1 text-sm text-slate-200">{t("settings.dark")}</span>
          </div>
          <div className="flex items-center justify-between">
            <span className="text-sm text-slate-300">{t("settings.language")}</span>
            <select
              value={i18n.language}
              onChange={(e) => i18n.changeLanguage(e.target.value)}
              className="rounded bg-slate-700 px-3 py-2 text-sm text-slate-100"
            >
              <option value="en">English</option>
              <option value="kn">ಕನ್ನಡ (Kannada)</option>
            </select>
          </div>
        </div>
      </div>
    </div>
  );
}
