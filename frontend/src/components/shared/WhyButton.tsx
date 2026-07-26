import { useState } from "react";

interface WhyButtonProps {
  label: string;
  claimId?: number;
  metric?: string;
  explanation: string;
}

export function WhyButton({ label, claimId, metric, explanation }: WhyButtonProps) {
  const [showTooltip, setShowTooltip] = useState(false);

  return (
    <div className="relative inline-block">
      <button
        onMouseEnter={() => setShowTooltip(true)}
        onMouseLeave={() => setShowTooltip(false)}
        onClick={() => setShowTooltip(!showTooltip)}
        className="ml-2 rounded-full bg-slate-700 hover:bg-slate-600 px-2 py-1 text-xs text-slate-300 hover:text-slate-100 transition-colors"
        aria-label={`Explanation for ${label}`}
      >
        ?
      </button>

      {showTooltip && (
        <div className="absolute left-0 top-full mt-2 z-50 w-64 rounded-lg border border-blue-600 bg-blue-900 bg-opacity-95 p-4 text-sm text-blue-100 shadow-lg">
          <p className="font-semibold text-blue-200 mb-2">Why "{label}"?</p>
          <p>{explanation}</p>
          {claimId && <p className="mt-2 text-xs text-blue-300">Claim #{claimId}</p>}
          {metric && <p className="mt-2 text-xs text-blue-300">Metric: {metric}</p>}
          <div className="mt-3 h-1 w-full bg-blue-700 rounded"></div>
          <p className="mt-2 text-xs text-blue-300 italic">This explanation is derived from database evidence, not AI-generated.</p>
        </div>
      )}
    </div>
  );
}
