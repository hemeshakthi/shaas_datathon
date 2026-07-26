import { useEffect, useState } from "react";
import { useCaseStore } from "../state/useCaseStore";
import { casesAPI } from "../api/client";
import { WhyButton } from "../components/shared/WhyButton";

interface Health {
  evidence: number;
  witness: number;
  procedural: number;
  timeline: number;
  confidence: number;
  overall: number;
}

interface Survival {
  score: number;
  reasoning: string;
}

export function Dashboard() {
  const { caseData, setCaseData } = useCaseStore();
  const [health, setHealth] = useState<Health | null>(null);
  const [survival, setSurvival] = useState<Survival | null>(null);
  const [compliance, setCompliance] = useState<any[]>([]);

  useEffect(() => {
    const fetchData = async () => {
      try {
        const [caseRes, healthRes, survivalRes, complianceRes] = await Promise.all([
          casesAPI.getCase(1),
          casesAPI.getHealth(1),
          casesAPI.getSurvival(1),
          casesAPI.getBnssCompliance(1),
        ]);
        setCaseData(caseRes.data);
        setHealth(healthRes.data);
        setSurvival(survivalRes.data);
        setCompliance(complianceRes.data);
      } catch (error) {
        console.error("Failed to fetch case data", error);
      }
    };
    fetchData();
  }, [setCaseData]);

  const riskLevel = survival && survival.score > 70 ? "Low" : survival && survival.score > 50 ? "Medium" : "High";
  const riskColor = riskLevel === "Low" ? "text-green-500" : riskLevel === "Medium" ? "text-yellow-500" : "text-red-500";

  return (
    <div className="space-y-6">
      <div className="flex items-baseline justify-between">
        <h1 className="text-3xl font-bold text-slate-100">Dashboard</h1>
        {caseData && (
          <p className="text-sm text-slate-400">
            FIR {caseData.fir_number} • Day {caseData.day_in_investigation}/90
          </p>
        )}
      </div>

      {caseData && (
        <div className="grid grid-cols-3 gap-4">
          <div className="rounded-lg border border-slate-700 bg-slate-800 p-6">
            <div className="flex items-baseline justify-between">
              <div className="flex items-center">
                <span className="text-sm text-slate-400">Case Health</span>
                <WhyButton
                  label="Case Health"
                  metric="overall"
                  explanation="Health is computed from evidence quality, witness reliability, procedural compliance, timeline consistency, and confidence scores. 82% indicates strong foundation with minor gaps."
                />
              </div>
              <span className={`text-3xl font-bold ${health?.overall! > 80 ? "text-green-500" : health?.overall! > 60 ? "text-yellow-500" : "text-red-500"}`}>
                {health?.overall}%
              </span>
            </div>
            <p className="mt-2 text-xs text-slate-500">{caseData.status}</p>
          </div>

          <div className="rounded-lg border border-slate-700 bg-slate-800 p-6">
            <div className="flex items-baseline justify-between">
              <div className="flex items-center">
                <span className="text-sm text-slate-400">Survival Score</span>
                <WhyButton
                  label="Survival Score"
                  metric="conviction_likelihood"
                  explanation="Survival probability based on verified evidence strength (Claim 1: 94%), weak assumptions (Claim 2: 41% flagged), and procedural compliance gaps. 68% reflects moderate conviction risk."
                />
              </div>
              <span className={`text-3xl font-bold ${riskColor}`}>{survival?.score}%</span>
            </div>
            <p className="mt-2 text-xs text-slate-500">Risk: {riskLevel}</p>
          </div>

          <div className="rounded-lg border border-slate-700 bg-slate-800 p-6">
            <span className="text-sm text-slate-400">Officer</span>
            <p className="mt-2 text-lg font-semibold text-slate-100">Priya Nair</p>
            <p className="text-xs text-slate-500">Whitefield PS</p>
          </div>
        </div>
      )}

      {health && (
        <div className="grid grid-cols-5 gap-3">
          {[
            { label: "Evidence", value: health.evidence },
            { label: "Witness", value: health.witness },
            { label: "Procedural", value: health.procedural },
            { label: "Timeline", value: health.timeline },
            { label: "Confidence", value: health.confidence },
          ].map((item) => (
            <div key={item.label} className="rounded border border-slate-700 bg-slate-900 p-3">
              <p className="text-xs text-slate-400">{item.label}</p>
              <p className="mt-1 text-xl font-bold text-slate-100">{item.value}%</p>
            </div>
          ))}
        </div>
      )}

      {survival && (
        <div className="rounded-lg border border-slate-700 bg-slate-800 p-6">
          <p className="text-sm font-semibold text-slate-300">Survival Reasoning</p>
          <p className="mt-2 text-sm text-slate-400">{survival.reasoning}</p>
        </div>
      )}

      {compliance.length > 0 && (
        <div className="rounded-lg border border-slate-700 bg-slate-800 p-6">
          <p className="mb-4 text-sm font-semibold text-slate-300">BNSS Compliance</p>
          <div className="space-y-2">
            {compliance.map((item) => (
              <div key={item.id} className="flex items-center justify-between text-sm">
                <span className="text-slate-300">{item.requirement}</span>
                <span
                  className={`rounded px-2 py-1 text-xs font-medium ${
                    item.status === "Done"
                      ? "bg-green-900 text-green-200"
                      : item.status === "Delayed"
                        ? "bg-yellow-900 text-yellow-200"
                        : "bg-red-900 text-red-200"
                  }`}
                >
                  {item.status}
                </span>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
