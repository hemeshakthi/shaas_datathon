import { useEffect, useMemo, useRef, useState } from "react";
import ForceGraph2D from "react-force-graph-2d";
import { analyticsAPI } from "../api/client";

interface NetworkNode {
  id: number;
  label: string;
  risk_band: string | null;
  case_count: number;
}

interface NetworkEdge {
  source: number;
  target: number;
  type: string;
  basis: string;
}

interface NetworkData {
  nodes: NetworkNode[];
  edges: NetworkEdge[];
  organized_groups: { offender_ids: number[]; names: string[]; size: number }[];
  repeat_offenders: { offender_id: number; name: string; case_count: number }[];
  basis: string;
}

const RISK_COLOR: Record<string, string> = {
  Severe: "#dc2626",
  High: "#f97316",
  Medium: "#eab308",
  Low: "#22c55e",
};

export function OffenderNetworkPage() {
  const graphRef = useRef<any>();
  const [data, setData] = useState<NetworkData | null>(null);
  const [error, setError] = useState("");
  const [selectedEdges, setSelectedEdges] = useState<NetworkEdge[]>([]);

  useEffect(() => {
    analyticsAPI
      .getNetwork()
      .then((r) => setData(r.data))
      .catch(() => setError("Could not load the criminal network — check that the backend is running."));
  }, []);

  // react-force-graph-2d treats a new node/link object identity as a brand
  // new element and resets the simulation — memoizing on `data` (which only
  // changes once, when the fetch resolves) keeps the same objects across
  // re-renders so the layout actually settles instead of restarting.
  const graphData = useMemo(() => {
    if (!data) return { nodes: [], links: [] };
    return {
      nodes: data.nodes.map((n) => ({ ...n })),
      links: data.edges.map((e) => ({ ...e })),
    };
  }, [data]);

  if (error) return <p className="text-red-400">{error}</p>;
  if (!data) return <p className="text-slate-400">Loading network…</p>;

  const handleNodeClick = (node: any) => {
    const related = data.edges.filter(
      (e) => (e.source === node.id || e.target === node.id) ||
        (typeof e.source === "object" && (e.source as any).id === node.id) ||
        (typeof e.target === "object" && (e.target as any).id === node.id)
    );
    setSelectedEdges(related);
  };

  return (
    <div className="space-y-6">
      <h1 className="text-3xl font-bold text-slate-100">Criminal Network — Cross-Case</h1>
      <p className="text-sm text-slate-400">{data.basis}</p>

      <div className="grid grid-cols-3 gap-4">
        <div className="rounded-lg border border-slate-700 bg-slate-900 p-6 col-span-2">
          <div className="relative h-[28rem] w-full overflow-hidden rounded border border-slate-700 bg-black">
            <ForceGraph2D
              ref={graphRef}
              graphData={graphData}
              nodeCanvasObject={(node: any, ctx: any, globalScale: any) => {
                const color = RISK_COLOR[node.risk_band] ?? "#64748b";
                const size = 5 + Math.min(node.case_count, 5);
                ctx.fillStyle = color;
                ctx.beginPath();
                ctx.arc(node.x, node.y, size, 0, 2 * Math.PI);
                ctx.fill();
                if (globalScale > 1.2) {
                  ctx.fillStyle = "#e2e8f0";
                  ctx.font = `${11 / globalScale}px sans-serif`;
                  ctx.textAlign = "center";
                  ctx.fillText(node.label, node.x, node.y + size + 8 / globalScale);
                }
              }}
              linkColor={(l: any) => (l.type === "SharedCase" ? "#475569" : "#3b82f6")}
              linkWidth={(l: any) => (l.type === "SharedCase" ? 1 : 2)}
              onNodeClick={handleNodeClick}
              cooldownTicks={100}
              onEngineStop={() => graphRef.current?.zoomToFit(400, 40)}
              backgroundColor="#000000"
            />
          </div>
          <div className="mt-3 flex flex-wrap gap-4 text-xs text-slate-400">
            {Object.entries(RISK_COLOR).map(([band, color]) => (
              <span key={band} className="flex items-center gap-1">
                <span className="inline-block h-2 w-2 rounded-full" style={{ background: color }} />
                {band} risk
              </span>
            ))}
            <span className="flex items-center gap-1">
              <span className="inline-block h-0.5 w-4 bg-blue-500" /> Recorded tie
            </span>
            <span className="flex items-center gap-1">
              <span className="inline-block h-0.5 w-4 bg-slate-500" /> Shared case (inferred)
            </span>
          </div>
        </div>

        <div className="space-y-4">
          <div className="rounded-lg border border-slate-700 bg-slate-800 p-4">
            <h2 className="mb-2 font-semibold text-slate-100">Repeat Offenders</h2>
            <div className="space-y-1 text-sm">
              {data.repeat_offenders.map((r) => (
                <div key={r.offender_id} className="flex justify-between text-slate-300">
                  <span>{r.name}</span>
                  <span className="text-slate-500">{r.case_count} cases</span>
                </div>
              ))}
            </div>
          </div>

          <div className="rounded-lg border border-slate-700 bg-slate-800 p-4">
            <h2 className="mb-2 font-semibold text-slate-100">Organized Groups Detected</h2>
            {data.organized_groups.length === 0 && (
              <p className="text-xs text-slate-500">No cluster of 3+ connected offenders found.</p>
            )}
            <div className="space-y-2 text-sm">
              {data.organized_groups.map((g, i) => (
                <div key={i} className="rounded bg-slate-900 p-2">
                  <p className="text-slate-300">{g.names.join(", ")}</p>
                  <p className="text-xs text-slate-500">{g.size} connected offenders</p>
                </div>
              ))}
            </div>
          </div>

          {selectedEdges.length > 0 && (
            <div className="rounded-lg border border-slate-700 bg-slate-800 p-4">
              <h2 className="mb-2 font-semibold text-slate-100">Selected node's ties</h2>
              <div className="space-y-1 text-xs text-slate-400">
                {selectedEdges.map((e, i) => (
                  <p key={i}>{e.basis}</p>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
