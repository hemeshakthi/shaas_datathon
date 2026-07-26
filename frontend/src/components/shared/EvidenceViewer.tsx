interface Evidence {
  id: number;
  description: string;
  type: string;
  reliability: string;
  credibility: number;
  day_logged: number;
  metadata_json?: Record<string, any>;
}

interface EvidenceViewerProps {
  evidence: Evidence;
  showRelation?: boolean;
  relation?: string;
}

export function EvidenceViewer({ evidence, showRelation, relation }: EvidenceViewerProps) {
  const getReliabilityColor = (grade: string) => {
    const char = grade[0];
    switch (char) {
      case "A":
        return "bg-green-900 text-green-200";
      case "B":
        return "bg-blue-900 text-blue-200";
      case "C":
        return "bg-yellow-900 text-yellow-200";
      case "D":
        return "bg-orange-900 text-orange-200";
      default:
        return "bg-slate-700 text-slate-300";
    }
  };

  return (
    <div className="rounded-lg border border-slate-700 bg-slate-800 p-6">
      <div className="flex items-start justify-between">
        <div className="flex-1">
          <div className="flex items-center gap-2">
            <span className="rounded bg-slate-700 px-2 py-1 text-xs font-medium text-slate-300">
              {evidence.type}
            </span>
            <span className={`rounded px-2 py-1 text-xs font-bold ${getReliabilityColor(evidence.reliability)}`}>
              {evidence.reliability}
            </span>
            <span className="text-xs text-slate-400">Credibility {evidence.credibility}/5</span>
          </div>
          <p className="mt-3 text-sm text-slate-100">{evidence.description}</p>
          <p className="mt-2 text-xs text-slate-500">Logged: Day {evidence.day_logged}</p>
        </div>
        {showRelation && relation && (
          <span className="ml-4 rounded bg-blue-900 px-3 py-1 text-xs font-medium text-blue-200">
            {relation}
          </span>
        )}
      </div>

      {evidence.metadata_json && Object.keys(evidence.metadata_json).length > 0 && (
        <div className="mt-4 border-t border-slate-700 pt-4">
          <p className="text-xs font-semibold text-slate-400 uppercase">Metadata</p>
          <div className="mt-2 grid grid-cols-2 gap-2 text-xs text-slate-300">
            {Object.entries(evidence.metadata_json).map(([key, value]) => (
              <div key={key} className="rounded bg-slate-700 bg-opacity-50 p-2">
                <span className="font-medium">{key}:</span> {String(value)}
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
