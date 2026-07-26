import { useEffect, useState } from "react";
import { analyticsAPI } from "../api/client";

interface Projection {
  category: string;
  observed_months: number;
  total_incidents: number;
  trend: string;
  projected_next_month_count: number;
}

interface Alert {
  type: string;
  district?: string;
  severity: string;
  message: string;
}

interface ForecastData {
  category_projections: Projection[];
  early_warning_alerts: Alert[];
  basis: string;
}

const TREND_COLOR: Record<string, string> = {
  rising: "text-red-400",
  falling: "text-green-400",
  stable: "text-slate-300",
  "insufficient data": "text-slate-500",
};

const SEVERITY_BADGE: Record<string, string> = {
  High: "bg-red-900/50 text-red-300 border-red-700",
  Medium: "bg-yellow-900/40 text-yellow-300 border-yellow-700",
};

export function ForecastingPage() {
  const [data, setData] = useState<ForecastData | null>(null);
  const [error, setError] = useState("");

  useEffect(() => {
    analyticsAPI
      .getForecast()
      .then((r) => setData(r.data))
      .catch(() => setError("Could not load forecasting data."));
  }, []);

  if (error) return <p className="text-red-400">{error}</p>;
  if (!data) return <p className="text-slate-400">Loading forecast…</p>;

  return (
    <div className="space-y-6">
      <h1 className="text-3xl font-bold text-slate-100">Crime Forecasting & Early Warning</h1>
      <p className="text-sm text-slate-400">{data.basis}</p>

      <div className="rounded-lg border border-slate-700 bg-slate-900 p-4">
        <h2 className="mb-3 text-sm font-semibold text-slate-300">Early Warning Alerts</h2>
        {data.early_warning_alerts.length === 0 && (
          <p className="text-xs text-slate-500">No thresholds crossed in the current dataset.</p>
        )}
        <div className="space-y-2">
          {data.early_warning_alerts.map((a, i) => (
            <div key={i} className="flex items-start gap-3 rounded border border-slate-700 bg-slate-800 p-3">
              <span className={`rounded border px-2 py-0.5 text-xs shrink-0 ${SEVERITY_BADGE[a.severity] ?? ""}`}>
                {a.severity}
              </span>
              <p className="text-sm text-slate-200">{a.message}</p>
            </div>
          ))}
        </div>
      </div>

      <div className="rounded-lg border border-slate-700 bg-slate-900 overflow-x-auto">
        <h2 className="p-4 pb-0 text-sm font-semibold text-slate-300">Category Trend Projections</h2>
        <table className="w-full text-sm">
          <thead>
            <tr className="text-left text-xs uppercase text-slate-500">
              <th className="p-3">Category</th>
              <th className="p-3 text-right">Observed Months</th>
              <th className="p-3 text-right">Total Incidents</th>
              <th className="p-3">Trend</th>
              <th className="p-3 text-right">Projected Next Month</th>
            </tr>
          </thead>
          <tbody>
            {data.category_projections.map((p) => (
              <tr key={p.category} className="border-t border-slate-800 text-slate-300">
                <td className="p-3 font-medium text-slate-100">{p.category}</td>
                <td className="p-3 text-right">{p.observed_months}</td>
                <td className="p-3 text-right">{p.total_incidents}</td>
                <td className={`p-3 font-medium ${TREND_COLOR[p.trend] ?? "text-slate-300"}`}>{p.trend}</td>
                <td className="p-3 text-right font-mono">{p.projected_next_month_count}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
