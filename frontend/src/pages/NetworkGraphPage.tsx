import { useState } from "react";
import { CriminalNetworkPage } from "./CriminalNetworkPage";
import { OffenderNetworkPage } from "./OffenderNetworkPage";

type Tab = "evidence" | "offenders";

/** Two distinct graphs over two distinct relationships, kept as one nav
 * entry: the evidence dependency graph (claims/evidence for FIR 142/2026)
 * and the cross-case offender association graph (organized groups, repeat
 * offenders across all 13 seeded cases). Merged here rather than deleting
 * either, since they answer different questions and both carry real data. */
export function NetworkGraphPage() {
  const [tab, setTab] = useState<Tab>("evidence");

  return (
    <div className="space-y-6">
      <div className="flex gap-2 border-b border-slate-800 pb-2">
        <button
          onClick={() => setTab("evidence")}
          className={`rounded px-4 py-2 text-sm font-medium ${
            tab === "evidence" ? "bg-blue-600 text-white" : "bg-slate-800 text-slate-300 hover:bg-slate-700"
          }`}
        >
          Evidence Graph (Case 142/2026)
        </button>
        <button
          onClick={() => setTab("offenders")}
          className={`rounded px-4 py-2 text-sm font-medium ${
            tab === "offenders" ? "bg-blue-600 text-white" : "bg-slate-800 text-slate-300 hover:bg-slate-700"
          }`}
        >
          Criminal Network (Cross-Case)
        </button>
      </div>

      {tab === "evidence" ? <CriminalNetworkPage /> : <OffenderNetworkPage />}
    </div>
  );
}
