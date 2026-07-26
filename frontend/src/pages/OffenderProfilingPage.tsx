import { useEffect, useState } from "react";
import { analyticsAPI } from "../api/client";

interface OffenderSummary {
  offender_id: number;
  name: string;
  age: number | null;
  gender: string | null;
  occupation: string | null;
  socio_economic_class: string | null;
  is_migrant: boolean;
  home_district: string | null;
  case_count: number;
  risk_score: number;
  risk_band: string | null;
}

interface CaseFactor {
  fir_number: string;
  category: string | null;
  role: string;
  severity_weight: number;
  role_weight: number;
  contribution: number;
}

interface LinkedClaim {
  claim_id: number;
  case_id: number;
  text: string;
  status: string;
  confidence_pct: number;
}

interface OffenderDetail extends OffenderSummary {
  education_level?: string | null;
  notes?: string | null;
  factors: {
    case_contributions: CaseFactor[];
    raw_case_score: number;
    case_count: number;
    repeat_offender_bonus: number;
    criminal_association_count: number;
    association_bonus: number;
    reasoning_ledger_claims: LinkedClaim[];
    reasoning_ledger_bonus: number;
    formula: string;
  };
}

const CLAIM_BADGE: Record<string, string> = {
  Verified: "bg-green-900/50 text-green-300 border-green-700",
  Weak: "bg-yellow-900/40 text-yellow-300 border-yellow-700",
  Discarded: "bg-slate-800 text-slate-400 border-slate-700",
};

const RISK_BADGE: Record<string, string> = {
  Severe: "bg-red-900/50 text-red-300 border-red-700",
  High: "bg-orange-900/50 text-orange-300 border-orange-700",
  Medium: "bg-yellow-900/40 text-yellow-300 border-yellow-700",
  Low: "bg-green-900/40 text-green-300 border-green-700",
};

export function OffenderProfilingPage() {
  const [offenders, setOffenders] = useState<OffenderSummary[]>([]);
  const [selected, setSelected] = useState<OffenderDetail | null>(null);
  const [error, setError] = useState("");

  useEffect(() => {
    analyticsAPI
      .getOffenders()
      .then((r) => setOffenders(r.data))
      .catch(() => setError("Could not load offender profiles."));
  }, []);

  const openDetail = (offenderId: number) => {
    analyticsAPI.getOffenderDetail(offenderId).then((r) => setSelected(r.data));
  };

  if (error) return <p className="text-red-400">{error}</p>;

  return (
    <div className="space-y-6">
      <h1 className="text-3xl font-bold text-slate-100">Criminology-Based Offender Profiling</h1>
      <p className="text-sm text-slate-400">
        Risk scores are computed from real case history — category severity × role in each case, plus a
        repeat-offender and known-criminal-association bonus. Click any offender to see the exact
        breakdown, not just the number.
      </p>

      <div className="rounded-lg border border-slate-700 bg-slate-900 overflow-x-auto">
        <table className="w-full text-sm">
          <thead>
            <tr className="text-left text-xs uppercase text-slate-500">
              <th className="p-3">Name</th>
              <th className="p-3">Age</th>
              <th className="p-3">Occupation</th>
              <th className="p-3">Class</th>
              <th className="p-3">Home District</th>
              <th className="p-3 text-right">Cases</th>
              <th className="p-3 text-right">Risk Score</th>
              <th className="p-3">Band</th>
            </tr>
          </thead>
          <tbody>
            {offenders.map((o) => (
              <tr
                key={o.offender_id}
                onClick={() => openDetail(o.offender_id)}
                className="cursor-pointer border-t border-slate-800 text-slate-300 hover:bg-slate-800"
              >
                <td className="p-3 font-medium text-slate-100">{o.name}</td>
                <td className="p-3">{o.age ?? "—"}</td>
                <td className="p-3">{o.occupation ?? "—"}</td>
                <td className="p-3">{o.socio_economic_class ?? "—"}</td>
                <td className="p-3">{o.home_district ?? "—"}{o.is_migrant && <span className="ml-1 text-xs text-slate-500">(migrant)</span>}</td>
                <td className="p-3 text-right">{o.case_count}</td>
                <td className="p-3 text-right font-mono">{o.risk_score}</td>
                <td className="p-3">
                  <span className={`rounded border px-2 py-0.5 text-xs ${RISK_BADGE[o.risk_band ?? "Low"]}`}>
                    {o.risk_band ?? "Low"}
                  </span>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {selected && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-8" onClick={() => setSelected(null)}>
          <div
            className="max-h-[80vh] w-full max-w-2xl overflow-y-auto rounded-lg border border-slate-700 bg-slate-900 p-6"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="mb-4 flex items-center justify-between">
              <h2 className="text-xl font-bold text-slate-100">{selected.name}</h2>
              <button onClick={() => setSelected(null)} className="text-slate-400 hover:text-slate-200">✕</button>
            </div>

            <div className="mb-4 grid grid-cols-2 gap-2 text-sm text-slate-300">
              <p><span className="text-slate-500">Age:</span> {selected.age ?? "—"}</p>
              <p><span className="text-slate-500">Gender:</span> {selected.gender ?? "—"}</p>
              <p><span className="text-slate-500">Education:</span> {selected.education_level ?? "—"}</p>
              <p><span className="text-slate-500">Occupation:</span> {selected.occupation ?? "—"}</p>
              <p><span className="text-slate-500">Class:</span> {selected.socio_economic_class ?? "—"}</p>
              <p><span className="text-slate-500">Home District:</span> {selected.home_district ?? "—"}</p>
            </div>

            <div className="mb-4 rounded border border-slate-700 bg-slate-800 p-4">
              <p className="text-sm text-slate-400">Risk Score</p>
              <p className="text-3xl font-bold text-slate-100">
                {selected.risk_score}{" "}
                <span className={`rounded border px-2 py-0.5 text-sm align-middle ${RISK_BADGE[selected.risk_band ?? "Low"]}`}>
                  {selected.risk_band}
                </span>
              </p>
            </div>

            <h3 className="mb-2 text-sm font-semibold text-slate-300">Case Contributions</h3>
            <table className="mb-4 w-full text-xs">
              <thead>
                <tr className="text-left text-slate-500">
                  <th className="pb-1">FIR</th>
                  <th className="pb-1">Category</th>
                  <th className="pb-1">Role</th>
                  <th className="pb-1 text-right">Severity</th>
                  <th className="pb-1 text-right">Role Wt.</th>
                  <th className="pb-1 text-right">Contribution</th>
                </tr>
              </thead>
              <tbody>
                {selected.factors.case_contributions.map((c, i) => (
                  <tr key={i} className="border-t border-slate-800 text-slate-300">
                    <td className="py-1">{c.fir_number}</td>
                    <td className="py-1">{c.category ?? "—"}</td>
                    <td className="py-1">{c.role}</td>
                    <td className="py-1 text-right">{c.severity_weight}</td>
                    <td className="py-1 text-right">{c.role_weight}</td>
                    <td className="py-1 text-right">{c.contribution}</td>
                  </tr>
                ))}
              </tbody>
            </table>

            {selected.factors.reasoning_ledger_claims.length > 0 && (
              <div className="mb-4">
                <h3 className="mb-2 text-sm font-semibold text-slate-300">Reasoning Ledger Claims</h3>
                <div className="space-y-2">
                  {selected.factors.reasoning_ledger_claims.map((c) => (
                    <div key={c.claim_id} className="rounded border border-slate-700 bg-slate-800 p-3">
                      <div className="flex items-center justify-between gap-3">
                        <p className="text-sm text-slate-200">{c.text}</p>
                        <span className={`shrink-0 rounded border px-2 py-0.5 text-xs ${CLAIM_BADGE[c.status] ?? ""}`}>
                          {c.status} · {c.confidence_pct}%
                        </span>
                      </div>
                      <p className="mt-1 text-xs text-slate-500">Claim {c.claim_id} · Case {c.case_id}</p>
                    </div>
                  ))}
                </div>
              </div>
            )}

            <div className="space-y-1 text-xs text-slate-400">
              <p>Raw case score: {selected.factors.raw_case_score}</p>
              <p>Repeat-offender bonus ({selected.factors.case_count} cases): +{selected.factors.repeat_offender_bonus}</p>
              <p>Criminal-association bonus ({selected.factors.criminal_association_count} ties): +{selected.factors.association_bonus}</p>
              {selected.factors.reasoning_ledger_claims.length > 0 && (
                <p>Reasoning Ledger bonus: +{selected.factors.reasoning_ledger_bonus}</p>
              )}
              <p className="pt-2 text-slate-500">{selected.factors.formula}</p>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
