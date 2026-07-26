import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { casesAPI } from "../../api/client";

const CASE_ID = 1;

interface CopilotSuggestion {
  type: "weak_assumption" | "compliance_gap" | "upcoming_deadline";
  title: string;
  detail: string;
  priority: "high" | "medium" | "low";
  action: string;
}

export function CopilotPanel() {
  const navigate = useNavigate();
  const [suggestions, setSuggestions] = useState<CopilotSuggestion[]>([]);
  const [loading, setLoading] = useState(true);
  const [collapsed, setCollapsed] = useState(false);

  useEffect(() => {
    const fetchSuggestions = () => {
      casesAPI
        .getCopilot(CASE_ID)
        .then((r) => setSuggestions(r.data.suggestions))
        .catch((e) => console.error("Failed to fetch copilot suggestions", e))
        .finally(() => setLoading(false));
    };

    fetchSuggestions();
    const interval = setInterval(fetchSuggestions, 30000); // Poll every 30s
    return () => clearInterval(interval);
  }, []);

  const getPriorityColor = (priority: string) => {
    switch (priority) {
      case "high":
        return "border-red-600 bg-red-900 bg-opacity-20";
      case "medium":
        return "border-yellow-600 bg-yellow-900 bg-opacity-20";
      default:
        return "border-blue-600 bg-blue-900 bg-opacity-20";
    }
  };

  const getPriorityIcon = (priority: string) => {
    switch (priority) {
      case "high":
        return "🔴";
      case "medium":
        return "🟡";
      default:
        return "🔵";
    }
  };

  /**
   * Suggestion "action" text is generated server-side from real ids
   * (e.g. "Review evidence chain for Claim 2", "Address §183 BNSS
   * statement — Suresh N immediately"). Rather than change that payload,
   * recover the target from the text that's already rendered and route to
   * the page that owns it, passing a highlight target via both a query
   * param (bookmarkable) and route state (robust for special characters).
   */
  const handleAction = (s: CopilotSuggestion) => {
    if (s.type === "weak_assumption") {
      const match = s.action.match(/Claim\s+(\d+)/i);
      if (!match) return;
      const claimId = Number(match[1]);
      navigate(`/reasoning-ledger?highlight=claim-${claimId}`, {
        state: { highlightClaimId: claimId },
      });
      return;
    }
    if (s.type === "compliance_gap") {
      const requirement = s.action.replace(/^Address\s+/i, "").replace(/\s+immediately$/i, "").trim();
      if (!requirement) return;
      navigate(`/bnss-compliance?highlight=${encodeURIComponent(requirement)}`, {
        state: { highlightRequirement: requirement },
      });
    }
  };

  return (
    <div
      className={`shrink-0 h-full border-l border-slate-700 bg-slate-900 overflow-auto transition-all duration-300 ${
        collapsed ? "w-16" : "w-80"
      }`}
    >
      <div className="p-4">
        <div className="flex items-center justify-between mb-4">
          {!collapsed && <h2 className="font-bold text-slate-100">🤖 Copilot</h2>}
          <button
            onClick={() => setCollapsed(!collapsed)}
            className="text-slate-400 hover:text-slate-100"
            aria-label={collapsed ? "Expand" : "Collapse"}
          >
            {collapsed ? "→" : "←"}
          </button>
        </div>

        {!collapsed && (
          <>
            {loading ? (
              <p className="text-sm text-slate-400">Loading suggestions...</p>
            ) : suggestions.length > 0 ? (
              <div className="space-y-3">
                {suggestions.map((suggestion, idx) => (
                  <div
                    key={idx}
                    className={`rounded-lg border p-3 text-xs ${getPriorityColor(suggestion.priority)}`}
                  >
                    <div className="flex items-start gap-2">
                      <span className="text-lg">{getPriorityIcon(suggestion.priority)}</span>
                      <div className="flex-1">
                        <p className="font-semibold text-slate-100">{suggestion.title}</p>
                        <p className="mt-1 text-slate-300">{suggestion.detail}</p>
                        <button
                          onClick={() => handleAction(suggestion)}
                          className="mt-2 rounded bg-slate-700 hover:bg-slate-600 px-2 py-1 text-slate-200"
                        >
                          {suggestion.action}
                        </button>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-sm text-slate-400">No actionable items. Case proceeding normally.</p>
            )}
          </>
        )}
      </div>
    </div>
  );
}
