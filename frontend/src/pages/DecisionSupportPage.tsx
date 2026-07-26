import { useEffect, useState } from "react";
import { analyticsAPI, casesAPI } from "../api/client";

interface CaseOption {
  case_id: number;
  fir_number: string;
  offence: string;
  status: string;
  district: string;
  category: string | null;
}

interface SimilarCase {
  fir_number: string;
  offence: string;
  status: string;
  similarity_score: number;
  reasons: string[];
}

interface Lead {
  offender_id: number;
  name: string;
  relation: string;
  lead: string;
}

interface DecisionSupportData {
  case_fir?: string;
  error?: string;
  similar_cases: SimilarCase[];
  generalized_leads: Lead[];
  basis: string;
}

export function DecisionSupportPage() {
  const [cases, setCases] = useState<CaseOption[]>([]);
  const [caseId, setCaseId] = useState<number | null>(null);
  const [data, setData] = useState<DecisionSupportData | null>(null);
  const [error, setError] = useState("");

  useEffect(() => {
    casesAPI
      .listAll()
      .then((r) => {
        setCases(r.data);
        if (r.data.length > 0) setCaseId(r.data[0].case_id);
      })
      .catch(() => setError("Could not load the case list."));
  }, []);

  useEffect(() => {
    if (caseId === null) return;
    analyticsAPI
      .getDecisionSupport(caseId)
      .then((r) => setData(r.data))
      .catch(() => setError("Could not load decision support for this case."));
  }, [caseId]);

  if (error) return <p className="text-red-400">{error}</p>;

  return (
    <div className="space-y-6">
      <h1 className="text-3xl font-bold text-slate-100">Investigator Decision Support</h1>

      <div className="flex items-center gap-3">
        <label className="text-sm text-slate-400">Case:</label>
        <select
          value={caseId ?? ""}
          onChange={(e) => setCaseId(Number(e.target.value))}
          className="rounded bg-slate-800 px-3 py-2 text-sm text-slate-100"
        >
          {cases.map((c) => (
            <option key={c.case_id} value={c.case_id}>
              {c.fir_number} — {c.offence}
            </option>
          ))}
        </select>
      </div>

      {data?.error && <p className="text-yellow-400">{data.error}</p>}

      {data && !data.error && (
        <>
          <p className="text-sm text-slate-400">{data.basis}</p>

          <div className="rounded-lg border border-slate-700 bg-slate-900 p-4">
            <h2 className="mb-3 text-sm font-semibold text-slate-300">Similar Past Cases</h2>
            {data.similar_cases.length === 0 && (
              <p className="text-xs text-slate-500">No sufficiently similar cases found in the current dataset.</p>
            )}
            <div className="space-y-2">
              {data.similar_cases.map((sc) => (
                <div key={sc.fir_number} className="rounded border border-slate-700 bg-slate-800 p-3">
                  <div className="flex items-center justify-between">
                    <p className="font-medium text-slate-100">{sc.fir_number} — {sc.offence}</p>
                    <span className="rounded bg-blue-900/50 px-2 py-0.5 text-xs text-blue-300">
                      score {sc.similarity_score}
                    </span>
                  </div>
                  <p className="mt-1 text-xs text-slate-500">{sc.status}</p>
                  <p className="mt-1 text-xs text-slate-400">{sc.reasons.join(" · ")}</p>
                </div>
              ))}
            </div>
          </div>

          <div className="rounded-lg border border-slate-700 bg-slate-900 p-4">
            <h2 className="mb-3 text-sm font-semibold text-slate-300">Generalized Leads</h2>
            {data.generalized_leads.length === 0 && (
              <p className="text-xs text-slate-500">No unexplored associate leads for this case's offenders.</p>
            )}
            <div className="space-y-2">
              {data.generalized_leads.map((lead, i) => (
                <div key={i} className="rounded border border-yellow-800 bg-yellow-950/20 p-3 text-sm text-yellow-200">
                  {lead.lead}
                </div>
              ))}
            </div>
          </div>
        </>
      )}
    </div>
  );
}
