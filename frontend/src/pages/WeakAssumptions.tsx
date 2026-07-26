import { useEffect, useState } from "react";
import { casesAPI } from "../api/client";

const CASE_ID = 1;

interface WeakClaim {
  claim_id: number;
  text: string;
  status: string;
  stored_confidence: number;
  model_confidence: number;
  independent_support_count: number;
  reason: string;
}

interface BnssGap {
  requirement: string;
  status: string;
  detail: string;
  risk_level: string;
}

export function WeakAssumptions() {
  const [weakClaims, setWeakClaims] = useState<WeakClaim[]>([]);
  const [gaps, setGaps] = useState<BnssGap[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    casesAPI
      .getWeakAssumptions(CASE_ID)
      .then((r) => {
        setWeakClaims(r.data.weak_claims);
        setGaps(r.data.procedural_gaps);
      })
      .catch((e) => console.error("Failed to fetch weak assumptions", e))
      .finally(() => setLoading(false));
  }, []);

  const riskColor = (level: string) =>
    level === "Low"
      ? "bg-green-900 text-green-200"
      : level === "Medium"
        ? "bg-yellow-900 text-yellow-200"
        : level === "High"
          ? "bg-red-900 text-red-200"
          : "bg-slate-700 text-slate-300";

  return (
    <div className="space-y-6">
      <h1 className="text-3xl font-bold text-slate-100">Weak Assumption Detector</h1>
      <p className="text-sm text-slate-400">
        Flagged by the graph engine: claims resting on a single independent source, or scoring below 60% model confidence.
      </p>

      {loading ? (
        <p className="text-slate-400">Analysing the claim graph…</p>
      ) : (
        <>
          {weakClaims.length > 0 && (
            <div>
              <h2 className="mb-4 text-xl font-semibold text-slate-200">Flagged Claims</h2>
              <div className="space-y-4">
                {weakClaims.map((c) => (
                  <div
                    key={c.claim_id}
                    className="rounded-lg border border-yellow-700 bg-yellow-900/30 p-6"
                  >
                    <div className="flex items-start justify-between gap-4">
                      <p className="flex-1 font-semibold text-slate-100">{c.text}</p>
                      <div className="text-right">
                        <span className="rounded bg-yellow-700 px-2 py-1 text-xs text-yellow-100">
                          {c.status}
                        </span>
                        <p className="mt-1 text-lg font-bold text-yellow-400">
                          {Math.round(c.model_confidence)}%
                        </p>
                      </div>
                    </div>
                    <div className="mt-3 flex flex-wrap gap-4 text-xs text-slate-400">
                      <span>independent reliable sources: {c.independent_support_count}</span>
                      <span>stored confidence: {Math.round(c.stored_confidence)}%</span>
                    </div>
                    <p className="mt-3 rounded bg-black/20 p-3 text-sm text-yellow-100">
                      ⚠️ {c.reason}
                    </p>
                  </div>
                ))}
              </div>
            </div>
          )}

          {gaps.length > 0 && (
            <div>
              <h2 className="mb-4 text-xl font-semibold text-slate-200">Procedural Gaps (BNSS)</h2>
              <div className="space-y-3">
                {gaps.map((gap, i) => (
                  <div
                    key={i}
                    className={`rounded-lg border p-4 ${
                      gap.status === "Delayed"
                        ? "border-yellow-700 bg-yellow-900/20"
                        : "border-red-700 bg-red-900/20"
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <p className="font-medium text-slate-100">{gap.requirement}</p>
                      <span className={`rounded px-3 py-1 text-xs font-semibold ${riskColor(gap.risk_level)}`}>
                        {gap.status} — {gap.risk_level} Risk
                      </span>
                    </div>
                    {gap.detail && <p className="mt-2 text-sm text-slate-400">{gap.detail}</p>}
                  </div>
                ))}
              </div>
            </div>
          )}

          {weakClaims.length === 0 && gaps.length === 0 && (
            <div className="rounded-lg border border-green-700 bg-green-900/20 p-6 text-center">
              <p className="text-green-200">✓ No weak assumptions detected. Case is ready for progression.</p>
            </div>
          )}
        </>
      )}
    </div>
  );
}
