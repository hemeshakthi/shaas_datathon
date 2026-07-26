export function CallAnalysisPage() {
  return (
    <div className="space-y-6">
      <h1 className="text-3xl font-bold text-slate-100">Call Analysis — Ravi Kumar</h1>

      <div className="grid grid-cols-3 gap-4">
        <div className="rounded-lg border border-slate-700 bg-slate-800 p-6">
          <p className="text-xs text-slate-400">Incoming</p>
          <p className="mt-2 text-3xl font-bold text-slate-100">41</p>
        </div>
        <div className="rounded-lg border border-slate-700 bg-slate-800 p-6">
          <p className="text-xs text-slate-400">Outgoing</p>
          <p className="mt-2 text-3xl font-bold text-slate-100">53</p>
        </div>
        <div className="rounded-lg border border-yellow-700 bg-yellow-900 bg-opacity-30 p-6">
          <p className="text-xs text-yellow-400">Calls to Suresh N</p>
          <p className="mt-2 text-3xl font-bold text-yellow-300">12</p>
          <p className="mt-2 text-xs text-yellow-200">Past 7 days (clustered)</p>
        </div>
      </div>

      <div className="rounded-lg border border-yellow-700 bg-yellow-900 bg-opacity-30 p-6">
        <h2 className="font-semibold text-yellow-200">Cluster Analysis: Ravi → Suresh N</h2>
        <div className="mt-4 space-y-2 text-sm text-yellow-200">
          <p>
            <span className="font-medium">Frequency:</span> 12 calls in 7 days preceding incident (Day -7 to Day -1)
          </p>
          <p>
            <span className="font-medium">Pattern:</span> Calls then cease (silence Day 0–2, consistent with post-incident caution)
          </p>
          <p>
            <span className="font-medium">Peak hours:</span> 21:00–22:00 (matches incident window 22:10–22:40)
          </p>
          <p className="mt-2 text-yellow-300">
            ⚠️ Pattern establishes contact but is not independent proof of involvement. Requires corroboration (Claim 2
            flagged).
          </p>
        </div>
      </div>

      <div className="rounded-lg border border-slate-700 bg-slate-800 p-6">
        <h2 className="font-semibold text-slate-100">Unknown Numbers</h2>
        <div className="mt-4 space-y-2 text-sm text-slate-300">
          <p>3 unresolved calls from unknown numbers</p>
          <p className="text-xs text-slate-500">Analysis: None resolved; flagged for further investigation</p>
        </div>
      </div>

      <div className="rounded-lg border border-slate-700 bg-slate-800 p-6">
        <h2 className="font-semibold text-slate-100">Network Summary</h2>
        <p className="mt-2 text-sm text-slate-300">
          Small contact network, Ravi at center, Suresh N as the one high-frequency contact (flagged node in criminal
          network graph).
        </p>
      </div>
    </div>
  );
}
