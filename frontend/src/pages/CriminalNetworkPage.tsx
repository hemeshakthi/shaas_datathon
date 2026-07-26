import { useEffect, useRef, useState } from "react";
import ForceGraph2D from "react-force-graph-2d";
import { casesAPI } from "../api/client";

const CASE_ID = 1;

interface Node {
  id: string;
  label: string;
  type: string; // "claim" | "evidence" | "person"
  confidence?: number;
  status?: string;
}

interface Link {
  source: string;
  target: string;
  relation: string;
}

interface GraphData {
  nodes: Node[];
  links: Link[];
}

/** force-graph rewrites link.source/target into node objects after simulation. */
function endpointId(v: string | { id: string }): string {
  return typeof v === "string" ? v : v.id;
}

export function CriminalNetworkPage() {
  const graphRef = useRef<any>();
  const [graphData, setGraphData] = useState<GraphData>({ nodes: [], links: [] });
  const [selectedClaim, setSelectedClaim] = useState<string | null>(null);

  useEffect(() => {
    casesAPI.getNetwork(CASE_ID).then((r) => {
      const nodes: Node[] = r.data.nodes.map((n: any) => ({
        id: n.id,
        label: n.label,
        type: n.kind, // backend "kind" is claim/evidence/person
        status: n.status,
        confidence: n.confidence,
      }));
      const links: Link[] = r.data.edges.map((e: any) => ({
        source: e.source,
        target: e.target,
        relation: e.relation,
      }));
      setGraphData({ nodes, links });
      setTimeout(() => graphRef.current?.zoomToFit(400), 500);
    });
  }, []);

  const handleNodeClick = (node: Node) => {
    if (node.type === "claim") {
      setSelectedClaim(selectedClaim === node.id ? null : node.id);
    }
  };

  // Filter to the selected claim's evidence subgraph (robust to object/string ids).
  const displayData = selectedClaim
    ? {
        nodes: graphData.nodes.filter(
          (n) =>
            n.id === selectedClaim ||
            graphData.links.some((l) => {
              const s = endpointId(l.source as any);
              const t = endpointId(l.target as any);
              return (s === selectedClaim && t === n.id) || (t === selectedClaim && s === n.id);
            })
        ),
        links: graphData.links.filter(
          (l) =>
            endpointId(l.source as any) === selectedClaim ||
            endpointId(l.target as any) === selectedClaim
        ),
      }
    : graphData;

  const getNodeColor = (node: Node) => {
    if (node.type === "claim") {
      switch (node.status) {
        case "Verified":
          return "#22c55e";
        case "Weak":
          return "#eab308";
        case "Discarded":
          return "#6b7280";
        default:
          return "#3b82f6";
      }
    }
    switch (node.type) {
      case "person":
        return "#ef4444";
      case "vehicle":
        return "#8b5cf6";
      case "phone":
        return "#06b6d4";
      case "account":
        return "#f59e0b";
      case "tower":
        return "#10b981";
      case "evidence":
        return "#3b82f6";
      default:
        return "#6b7280";
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-3xl font-bold text-slate-100">Criminal Network & Evidence Graph</h1>
        {selectedClaim && (
          <button
            onClick={() => setSelectedClaim(null)}
            className="rounded bg-slate-700 px-4 py-2 text-sm text-slate-300 hover:bg-slate-600"
          >
            Reset View
          </button>
        )}
      </div>

      <div className="rounded-lg border border-slate-700 bg-slate-900 p-6">
        <div className="mb-4 h-16 text-sm text-slate-400">
          {selectedClaim ? (
            <p>Showing evidence chain for selected claim. Click a node to explore, or Reset View to see full network.</p>
          ) : (
            <p>
              Full investigative network. <span className="font-medium text-blue-400">Click a Claim node to see its evidence dependency
              subgraph</span> (spec §39, 9-node chain for Claim 1).
            </p>
          )}
        </div>

        <div className="relative h-96 w-full overflow-hidden rounded border border-slate-700 bg-black">
          <ForceGraph2D
            ref={graphRef}
            graphData={displayData}
            nodeAutoColorBy={() => "type"}
            nodeCanvasObject={(node: any, ctx: any, globalScale: any) => {
              const size = node.type === "claim" ? 8 : 6;
              ctx.fillStyle = getNodeColor(node);
              ctx.beginPath();
              ctx.arc(node.x, node.y, size, 0, 2 * Math.PI);
              ctx.fill();

              // Label
              if (globalScale > 1.5) {
                ctx.fillStyle = "#e2e8f0";
                ctx.font = `${12 / globalScale}px sans-serif`;
                ctx.textAlign = "center";
                ctx.fillText(node.label, node.x, node.y + 12 / globalScale);
              }
            }}
            nodePointerAreaPaint={(node: any, color: any, ctx: any) => {
              ctx.fillStyle = color;
              ctx.beginPath();
              ctx.arc(node.x, node.y, 8, 0, 2 * Math.PI);
              ctx.fill();
            }}
            linkCanvasObjectMode={() => "after"}
            linkCanvasObject={(link: any, ctx: any, globalScale: any) => {
              const start = link.source;
              const end = link.target;

              ctx.strokeStyle = "#64748b";
              ctx.lineWidth = 1 / globalScale;
              ctx.beginPath();
              ctx.moveTo(start.x, start.y);
              ctx.lineTo(end.x, end.y);
              ctx.stroke();
            }}
            onNodeClick={handleNodeClick}
            cooldownTicks={selectedClaim ? 0 : 40}
            backgroundColor="#000000"
          />
        </div>
      </div>

      <div className="grid grid-cols-2 gap-4">
        <div className="rounded border border-slate-700 bg-slate-800 p-4">
          <p className="mb-2 text-sm font-semibold text-slate-300">Node Types</p>
          <div className="space-y-1 text-xs text-slate-400">
            <p><span className="inline-block h-2 w-2 rounded-full bg-green-500 mr-2"></span>Verified Claim</p>
            <p><span className="inline-block h-2 w-2 rounded-full bg-yellow-500 mr-2"></span>Weak Claim</p>
            <p><span className="inline-block h-2 w-2 rounded-full bg-gray-500 mr-2"></span>Discarded Claim</p>
            <p><span className="inline-block h-2 w-2 rounded-full bg-red-500 mr-2"></span>Person</p>
            <p><span className="inline-block h-2 w-2 rounded-full bg-blue-500 mr-2"></span>Evidence</p>
          </div>
        </div>
        <div className="rounded border border-slate-700 bg-slate-800 p-4">
          <p className="mb-2 text-sm font-semibold text-slate-300">Interaction</p>
          <p className="text-xs text-slate-400">
            Click any Claim node (green/amber/grey circles) to see its complete evidence dependency chain. Spec §39 defines Claim 1's 9-node subgraph.
          </p>
        </div>
      </div>
    </div>
  );
}
