import { useEffect, useRef, useState } from "react";
import { useLocation } from "react-router-dom";
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from "recharts";
import { casesAPI, adminAPI, analyticsAPI } from "../api/client";

const CASE_ID = 1;

interface LearningPattern {
  pattern_text: string;
  correlation_pct: number;
  baseline_pct: number;
  sample_size: number;
  is_synthetic: boolean;
}

interface ReviewSection {
  title: string;
  text: string;
  source: string;
}

const INDICATOR_LABELS: Record<string, string> = {
  urbanization_index: "Urbanization Index",
  literacy_rate: "Literacy Rate",
  unemployment_rate: "Unemployment Rate",
  migrant_population_pct: "Migrant Population %",
};

function CorrelationBar({ label, value }: { label: string; value: number | null }) {
  if (value === null) return null;
  const pct = Math.abs(value) * 100;
  const positive = value >= 0;
  return (
    <div className="flex items-center gap-3">
      <span className="w-44 text-sm text-slate-300">{label}</span>
      <div className="h-3 flex-1 rounded bg-slate-800">
        <div className={`h-3 rounded ${positive ? "bg-red-500" : "bg-blue-500"}`} style={{ width: `${pct}%` }} />
      </div>
      <span className="w-14 text-right text-sm text-slate-400">{value.toFixed(2)}</span>
    </div>
  );
}

export function InstitutionalLearningPage() {
  const [patterns, setPatterns] = useState<LearningPattern[]>([]);
  const [loading, setLoading] = useState(true);
  const [sociological, setSociological] = useState<any>(null);
  const [sociologicalError, setSociologicalError] = useState("");

  useEffect(() => {
    adminAPI
      .getLearningPatterns()
      .then((r) => setPatterns(r.data))
      .catch((e) => console.error("Failed to fetch patterns", e))
      .finally(() => setLoading(false));
    analyticsAPI
      .getSociological()
      .then((r) => setSociological(r.data))
      .catch(() => setSociologicalError("Could not load sociological crime insights."));
  }, []);

  const ageBandData = sociological ? Object.entries(sociological.offender_age_bands).map(([band, count]) => ({ band, count })) : [];
  const classData = sociological ? Object.entries(sociological.offender_socio_economic_class).map(([cls, count]) => ({ cls, count })) : [];

  return (
    <div className="space-y-6">
      <h1 className="text-3xl font-bold text-slate-100">Institutional Learning</h1>

      <div className="rounded-lg border border-yellow-700 bg-yellow-900 bg-opacity-30 p-4">
        <p className="text-sm text-yellow-200">
          <strong>⚠️ SYNTHETIC DATA LABEL:</strong> The following learning patterns were trained on synthetic case data (n=1,200).
          They demonstrate the learning mechanism, not deployed on real KSP history. Illustrative model only.
        </p>
      </div>

      {loading ? (
        <p className="text-slate-400">Loading patterns...</p>
      ) : (
        <div className="space-y-4">
          {patterns.map((pattern, idx) => (
            <div key={idx} className="rounded-lg border border-slate-700 bg-slate-800 p-6">
              <p className="font-medium text-slate-100">{pattern.pattern_text}</p>

              <div className="mt-4 grid grid-cols-3 gap-4">
                <div>
                  <p className="text-xs text-slate-400">Correlation</p>
                  <p className="text-2xl font-bold text-blue-400">{pattern.correlation_pct}%</p>
                </div>
                <div>
                  <p className="text-xs text-slate-400">Baseline</p>
                  <p className="text-2xl font-bold text-slate-300">{pattern.baseline_pct}%</p>
                </div>
                <div>
                  <p className="text-xs text-slate-400">Sample Size</p>
                  <p className="text-2xl font-bold text-slate-300">{pattern.sample_size.toLocaleString()}</p>
                </div>
              </div>

              <div className="mt-3 rounded bg-slate-700 bg-opacity-50 p-2 text-xs text-slate-400">
                {pattern.is_synthetic && "🤖 Synthetic model"}
              </div>
            </div>
          ))}
        </div>
      )}

      <div className="border-t border-slate-800 pt-6">
        <h2 className="mb-1 text-2xl font-bold text-slate-100">Sociological Crime Insights</h2>
        <p className="mb-4 text-xs text-slate-400">
          Unlike the synthetic patterns above, this section is computed live from the seeded Location
          and Offender tables — real correlations over real (if small) sample sizes, not a trained model.
        </p>
        {sociologicalError && <p className="text-red-400">{sociologicalError}</p>}
        {sociological && (
          <>
            <div className="rounded-lg border border-slate-700 bg-slate-900 p-4">
              <h3 className="mb-3 text-sm font-semibold text-slate-300">
                Correlation: Location Indicators vs. Crime Count
              </h3>
              <div className="space-y-3">
                {Object.entries(sociological.correlations_with_crime_count).map(([key, value]) => (
                  <CorrelationBar key={key} label={INDICATOR_LABELS[key] ?? key} value={value as number | null} />
                ))}
              </div>
              <p className="mt-3 text-xs text-slate-500">{sociological.correlation_note}</p>
            </div>

            <div className="mt-4 grid grid-cols-2 gap-4">
              <div className="rounded-lg border border-slate-700 bg-slate-900 p-4">
                <h3 className="mb-3 text-sm font-semibold text-slate-300">Offender Age Bands</h3>
                <ResponsiveContainer width="100%" height={200}>
                  <BarChart data={ageBandData}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#334155" />
                    <XAxis dataKey="band" tick={{ fill: "#94a3b8", fontSize: 10 }} />
                    <YAxis tick={{ fill: "#94a3b8", fontSize: 10 }} allowDecimals={false} />
                    <Tooltip contentStyle={{ background: "#1e293b", border: "1px solid #334155" }} />
                    <Bar dataKey="count" fill="#06b6d4" />
                  </BarChart>
                </ResponsiveContainer>
              </div>
              <div className="rounded-lg border border-slate-700 bg-slate-900 p-4">
                <h3 className="mb-3 text-sm font-semibold text-slate-300">Socio-Economic Class</h3>
                <ResponsiveContainer width="100%" height={200}>
                  <BarChart data={classData}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#334155" />
                    <XAxis dataKey="cls" tick={{ fill: "#94a3b8", fontSize: 10 }} />
                    <YAxis tick={{ fill: "#94a3b8", fontSize: 10 }} allowDecimals={false} />
                    <Tooltip contentStyle={{ background: "#1e293b", border: "1px solid #334155" }} />
                    <Bar dataKey="count" fill="#f59e0b" />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>

            <div className="mt-4 rounded-lg border border-slate-700 bg-slate-900 p-4">
              <p className="text-sm text-slate-400">Migrant Offenders</p>
              <p className="text-2xl font-bold text-slate-100">{sociological.offender_migrant_share_pct}%</p>
              <p className="text-xs text-slate-500">of all seeded offenders are recorded as migrants to Bengaluru.</p>
            </div>
          </>
        )}
      </div>
    </div>
  );
}

export function BNSSCompliancePage() {
  const location = useLocation();
  const [items, setItems] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [flashId, setFlashId] = useState<number | null>(null);
  const rowRefs = useRef<Record<number, HTMLDivElement | null>>({});

  useEffect(() => {
    const fetchData = async () => {
      try {
        const res = await casesAPI.getBnssCompliance(CASE_ID);
        setItems(res.data);
      } catch (error) {
        console.error("Failed to fetch compliance items", error);
      } finally {
        setLoading(false);
      }
    };
    fetchData();
  }, []);

  // Deep-link from the Copilot panel ("Address {requirement} immediately"):
  // resolve the target row from route state or ?highlight=<requirement>,
  // then scroll to it and flash it once the checklist has loaded.
  useEffect(() => {
    if (loading || items.length === 0) return;

    const stateReq = (location.state as { highlightRequirement?: string } | null)?.highlightRequirement;
    const queryReq = new URLSearchParams(location.search).get("highlight");
    const target = (stateReq ?? (queryReq ? decodeURIComponent(queryReq) : null))?.trim().toLowerCase();
    if (!target) return;

    const match = items.find((i) => i.requirement?.trim().toLowerCase() === target)
      ?? items.find((i) => i.requirement?.toLowerCase().includes(target));
    if (!match) return;

    setFlashId(match.id);
    const scrollTimer = setTimeout(() => {
      rowRefs.current[match.id]?.scrollIntoView({ behavior: "smooth", block: "center" });
    }, 50);
    const flashTimer = setTimeout(() => setFlashId(null), 2500);

    return () => {
      clearTimeout(scrollTimer);
      clearTimeout(flashTimer);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [loading, items, location.state, location.search]);

  const getRiskBg = (level: string) => {
    switch (level) {
      case "Low":
        return "bg-green-900";
      case "Medium":
        return "bg-yellow-900";
      case "High":
        return "bg-red-900";
      default:
        return "bg-slate-700";
    }
  };

  return (
    <div className="space-y-6">
      <h1 className="text-3xl font-bold text-slate-100">BNSS Compliance Checklist</h1>

      {loading ? (
        <p className="text-slate-400">Loading checklist...</p>
      ) : (
        <div className="space-y-3">
          {items.map((item) => (
            <div
              key={item.id}
              ref={(el) => (rowRefs.current[item.id] = el)}
              className={`rounded-lg border p-6 transition-all ${
                item.status === "Done"
                  ? "border-green-700 bg-green-900 bg-opacity-20"
                  : item.status === "Delayed"
                    ? "border-yellow-700 bg-yellow-900 bg-opacity-20"
                    : "border-red-700 bg-red-900 bg-opacity-20"
              } ${flashId === item.id ? "ring-4 ring-blue-400 ring-opacity-90 shadow-lg shadow-blue-500/40" : ""}`}
            >
              <div className="flex items-start justify-between">
                <div>
                  <p className="font-medium text-slate-100">{item.requirement}</p>
                  {item.detail && <p className="mt-2 text-sm text-slate-300">{item.detail}</p>}
                </div>
                <div className="text-right">
                  <span
                    className={`rounded px-3 py-1 text-xs font-semibold text-white ${getRiskBg(
                      item.risk_level
                    )}`}
                  >
                    {item.status} — {item.risk_level}
                  </span>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

export function PostInvestigationReviewPage() {
  const [review, setReview] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchData = async () => {
      try {
        const res = await casesAPI.getPostReview(CASE_ID);
        setReview(res.data);
      } catch (error) {
        console.error("Failed to fetch review", error);
      } finally {
        setLoading(false);
      }
    };
    fetchData();
  }, []);

  return (
    <div className="space-y-6">
      <h1 className="text-3xl font-bold text-slate-100">AI Post-Investigation Review (§21)</h1>

      {loading ? (
        <p className="text-slate-400">Loading review...</p>
      ) : review ? (
        <>
          <div className="space-y-6">
            {review.sections.map((section: ReviewSection, idx: number) => (
              <div key={idx} className="rounded-lg border border-slate-700 bg-slate-800 p-6">
                <h2 className="mb-3 font-semibold text-slate-100">{section.title}</h2>
                <p className="whitespace-pre-wrap text-sm text-slate-300">{section.text}</p>
                <div className="mt-4 rounded bg-slate-700 bg-opacity-50 p-3 text-xs text-slate-500">
                  <strong>Source:</strong> {section.source}
                </div>
              </div>
            ))}
          </div>

          <div className="rounded-lg border border-green-700 bg-green-900 bg-opacity-20 p-6">
            <p className="text-center italic text-green-200">"{review.closing}"</p>
          </div>
        </>
      ) : (
        <p className="text-slate-400">Could not load review.</p>
      )}
    </div>
  );
}

export function CourtPrepPage() {
  return (
    <div className="space-y-6">
      <h1 className="text-3xl font-bold text-slate-100">Court Preparation (§40)</h1>

      <div className="rounded-lg border border-blue-700 bg-blue-900 bg-opacity-30 p-6">
        <h2 className="font-semibold text-blue-200">Readiness Assessment</h2>
        <p className="mt-2 text-sm text-blue-100">
          This case is ready for trial with verified evidence and documented reasoning. Key considerations:
        </p>
      </div>

      <div className="space-y-4">
        <div className="rounded-lg border border-green-700 bg-green-900 bg-opacity-20 p-6">
          <h3 className="font-semibold text-green-200">✓ Verified Evidence Chain</h3>
          <p className="mt-2 text-sm text-slate-300">
            Claim 1 (Ravi Kumar) is supported by 6 independent evidence types (A1 grades), creating a strong prosecutorial foundation.
          </p>
        </div>

        <div className="rounded-lg border border-yellow-700 bg-yellow-900 bg-opacity-20 p-6">
          <h3 className="font-semibold text-yellow-200">⚠️ Weak Claim Risk</h3>
          <p className="mt-2 text-sm text-slate-300">
            Claim 2 (Suresh N) rests on single-witness testimony with no independent corroboration. Recommendation: do not include in chargesheet until corroborated.
          </p>
        </div>

        <div className="rounded-lg border border-slate-700 bg-slate-800 p-6">
          <h3 className="font-semibold text-slate-100">✗ Abandoned Lead (Not in Chargesheet)</h3>
          <p className="mt-2 text-sm text-slate-300">
            Claim 3 (Deepak M) was discarded after ATM alibi contradiction. Properly documented and excluded from prosecution.
          </p>
        </div>

        <div className="rounded-lg border border-slate-700 bg-slate-800 p-6">
          <h3 className="font-semibold text-slate-100">Procedural Completeness</h3>
          <ul className="mt-3 space-y-2 text-sm text-slate-300">
            <li>✓ MLC filed same-day (no delay)</li>
            <li>✓ Witnesses corroborated</li>
            <li>⚠️ FSL sample delayed by 2 days</li>
            <li>✗ §183 statement still missing for co-suspect</li>
          </ul>
        </div>
      </div>

      <div className="rounded-lg border border-blue-700 bg-blue-900 bg-opacity-20 p-6">
        <p className="text-sm text-blue-200">
          <strong>Recommendation:</strong> File chargesheet with verified Claim 1 evidence only. Address §183 gap post-filing or before trial.
          Anticipate defence arguments on Claim 2 (single-witness) and ensure prosecution strategy accounts for corroboration gaps.
        </p>
      </div>
    </div>
  );
}
