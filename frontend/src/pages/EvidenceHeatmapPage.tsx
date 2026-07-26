import { useEffect, useState } from "react";
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from "recharts";
import { casesAPI } from "../api/client";

const CASE_ID = 1;

interface Row {
  name: string;
  reliability: string;
  credibility: number;
  confidence: number; // evidentiary weight ×100
}

export function EvidenceHeatmapPage() {
  const [data, setData] = useState<Row[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    // Evidence nodes carry the NATO-admiralty weight the engine computes.
    casesAPI
      .getNetwork(CASE_ID)
      .then((r) => {
        const rows: Row[] = r.data.nodes
          .filter((n: any) => n.kind === "evidence")
          .map((n: any) => ({
            name: n.label,
            reliability: n.reliability ?? "?",
            credibility: n.credibility ?? 0,
            confidence: Math.round((n.weight ?? 0) * 100),
          }))
          .sort((a: Row, b: Row) => b.confidence - a.confidence);
        setData(rows);
      })
      .catch((e) => console.error("Failed to fetch evidence", e))
      .finally(() => setLoading(false));
  }, []);

  if (loading) {
    return <p className="text-slate-400">Loading heatmap...</p>;
  }

  return (
    <div className="space-y-6">
      <h1 className="text-3xl font-bold text-slate-100">Evidence Confidence Heatmap</h1>
      <p className="text-sm text-slate-400">
        Evidentiary weight per item — reliability × credibility on the NATO Admiralty Code, as used by the scoring engine.
      </p>

      <div className="rounded-lg border border-slate-700 bg-slate-800 p-6">
        <ResponsiveContainer width="100%" height={400}>
          <BarChart data={data}>
            <CartesianGrid strokeDasharray="3 3" stroke="#475569" />
            <XAxis dataKey="name" stroke="#cbd5e1" />
            <YAxis stroke="#cbd5e1" />
            <Tooltip
              contentStyle={{ backgroundColor: "#1e293b", border: "1px solid #475569", borderRadius: "0.5rem" }}
              labelStyle={{ color: "#e2e8f0" }}
            />
            <Bar dataKey="confidence" fill="#3b82f6" radius={[8, 8, 0, 0]} />
          </BarChart>
        </ResponsiveContainer>
      </div>

      <div className="grid grid-cols-2 gap-4">
        {data.map((item, idx) => (
          <div key={idx} className="rounded border border-slate-700 bg-slate-900 p-4">
            <p className="font-medium text-slate-100">{item.name}</p>
            <div className="mt-2 flex items-center gap-2">
              <div className="h-2 w-24 overflow-hidden rounded-full bg-slate-700">
                <div
                  className="h-full bg-blue-500"
                  style={{ width: `${item.confidence}%` }}
                />
              </div>
              <span className="text-sm font-bold text-slate-300">{item.confidence}%</span>
            </div>
            <p className="mt-2 text-xs text-slate-400">
              Grade: <span className="font-bold">{item.reliability}{item.credibility}</span>
            </p>
          </div>
        ))}
      </div>
    </div>
  );
}
