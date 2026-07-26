import { Fragment, useEffect, useRef, useState } from "react";
import ForceGraph2D from "react-force-graph-2d";
import { analyticsAPI, casesAPI } from "../api/client";

interface CaseOption {
  case_id: number;
  fir_number: string;
  offence: string;
}

interface AccountNode {
  id: number;
  label: string;
  holder: string | null;
  bank: string | null;
}

interface ReasoningLedgerLink {
  claim_id: number;
  claim_text: string;
  claim_status: string;
  claim_confidence_pct: number;
  evidence_code: string;
}

interface TxEdge {
  id: number;
  source: number;
  target: number;
  amount: number;
  occurred_at: string;
  channel: string | null;
  flag_reason: string | null;
  reasoning_ledger_link: ReasoningLedgerLink | null;
}

interface FinancialData {
  nodes: AccountNode[];
  edges: TxEdge[];
  flagged_transaction_count: number;
  basis: string;
}

export function FinancialCrimePage() {
  const graphRef = useRef<any>();
  const [cases, setCases] = useState<CaseOption[]>([]);
  const [caseId, setCaseId] = useState<number | "all">("all");
  const [data, setData] = useState<FinancialData | null>(null);
  const [error, setError] = useState("");

  useEffect(() => {
    casesAPI.listAll().then((r) => setCases(r.data)).catch(() => {});
  }, []);

  useEffect(() => {
    analyticsAPI
      .getFinancial(caseId === "all" ? undefined : caseId)
      .then((r) => setData(r.data))
      .catch(() => setError("Could not load financial link analysis."));
  }, [caseId]);

  if (error) return <p className="text-red-400">{error}</p>;
  if (!data) return <p className="text-slate-400">Loading financial graph…</p>;

  const graphData = {
    nodes: data.nodes.map((n) => ({ ...n })),
    links: data.edges.map((e) => ({ ...e })),
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-3xl font-bold text-slate-100">Financial Crime & Transaction Link Analysis</h1>
        <select
          value={caseId}
          onChange={(e) => setCaseId(e.target.value === "all" ? "all" : Number(e.target.value))}
          className="rounded bg-slate-800 px-3 py-2 text-sm text-slate-100"
        >
          <option value="all">All cases</option>
          {cases.map((c) => (
            <option key={c.case_id} value={c.case_id}>{c.fir_number} — {c.offence}</option>
          ))}
        </select>
      </div>

      <p className="text-sm text-slate-400">{data.basis}</p>

      <div className="grid grid-cols-3 gap-4">
        <div className="rounded-lg border border-slate-700 bg-slate-900 p-6 col-span-2">
          <div className="relative h-96 w-full overflow-hidden rounded border border-slate-700 bg-black">
            {data.nodes.length === 0 ? (
              <div className="flex h-full items-center justify-center text-sm text-slate-500">
                No financial accounts linked to this case.
              </div>
            ) : (
              <ForceGraph2D
                ref={graphRef}
                graphData={graphData}
                nodeCanvasObject={(node: any, ctx: any, globalScale: any) => {
                  ctx.fillStyle = "#f59e0b";
                  ctx.beginPath();
                  ctx.arc(node.x, node.y, 6, 0, 2 * Math.PI);
                  ctx.fill();
                  if (globalScale > 1) {
                    ctx.fillStyle = "#e2e8f0";
                    ctx.font = `${10 / globalScale}px sans-serif`;
                    ctx.textAlign = "center";
                    ctx.fillText(node.label, node.x, node.y + 14 / globalScale);
                  }
                }}
                linkColor={(l: any) => (l.flag_reason ? "#ef4444" : "#475569")}
                linkWidth={(l: any) => (l.flag_reason ? 2.5 : 1)}
                linkDirectionalArrowLength={4}
                linkDirectionalArrowRelPos={1}
                cooldownTicks={100}
                onEngineStop={() => graphRef.current?.zoomToFit(400, 40)}
                backgroundColor="#000000"
              />
            )}
          </div>
        </div>

        <div className="space-y-4">
          <div className="rounded-lg border border-slate-700 bg-slate-800 p-4 text-center">
            <p className="text-3xl font-bold text-red-400">{data.flagged_transaction_count}</p>
            <p className="text-xs text-slate-400">Flagged transactions</p>
          </div>
        </div>
      </div>

      <div className="rounded-lg border border-slate-700 bg-slate-900 overflow-x-auto">
        <table className="w-full text-sm">
          <thead>
            <tr className="text-left text-xs uppercase text-slate-500">
              <th className="p-3">Date</th>
              <th className="p-3">From</th>
              <th className="p-3">To</th>
              <th className="p-3 text-right">Amount</th>
              <th className="p-3">Channel</th>
              <th className="p-3">Flag</th>
            </tr>
          </thead>
          <tbody>
            {data.edges.map((e) => {
              const from = data.nodes.find((n) => n.id === e.source);
              const to = data.nodes.find((n) => n.id === e.target);
              return (
                <Fragment key={e.id}>
                  <tr className={`border-t border-slate-800 text-slate-300 ${e.flag_reason ? "bg-red-950/20" : ""}`}>
                    <td className="p-3 text-xs">{new Date(e.occurred_at).toLocaleDateString()}</td>
                    <td className="p-3">{from?.label} <span className="text-xs text-slate-500">({from?.holder})</span></td>
                    <td className="p-3">{to?.label} <span className="text-xs text-slate-500">({to?.holder})</span></td>
                    <td className="p-3 text-right font-mono">₹{e.amount.toLocaleString()}</td>
                    <td className="p-3 text-xs">{e.channel}</td>
                    <td className="p-3 text-xs text-red-300">{e.flag_reason ?? ""}</td>
                  </tr>
                  {e.reasoning_ledger_link && (
                    <tr className="border-t border-slate-800/50 bg-blue-950/20">
                      <td colSpan={6} className="px-3 py-2 text-xs text-blue-300">
                        🔗 Reasoning Ledger: Claim {e.reasoning_ledger_link.claim_id} — "{e.reasoning_ledger_link.claim_text}"
                        {" "}({e.reasoning_ledger_link.claim_status} · {e.reasoning_ledger_link.claim_confidence_pct}%) via
                        {" "}Evidence {e.reasoning_ledger_link.evidence_code}
                      </td>
                    </tr>
                  )}
                </Fragment>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}
