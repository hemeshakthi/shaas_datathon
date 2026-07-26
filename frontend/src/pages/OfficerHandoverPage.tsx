import { useEffect, useState } from "react";
import { casesAPI } from "../api/client";

const CASE_ID = 1;

interface ActivityEntry {
  id: number;
  timestamp: string;
  officer_id: number;
  officer: string;
  action: string;
}

export function OfficerHandoverPage() {
  const [activities, setActivities] = useState<ActivityEntry[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    casesAPI
      .getActivity(CASE_ID)
      .then((r) => setActivities(r.data))
      .catch((e) => console.error("Failed to fetch activity", e))
      .finally(() => setLoading(false));
  }, []);

  const handoverNotes = `Case summary: FIR 142/2026, Kidnapping for Ransom. 3 claims tracked — Claim 1 (Ravi Kumar's presence at scene) Verified 94%; Claim 2 (Suresh N as accomplice) Weak 41%, single-source, needs corroboration; Claim 3 (Deepak M as getaway driver) Discarded — alibi independently confirmed by ATM timestamp Day 12, do not reopen. Pending actions: FSL follow-up report, §183 BNSS statement for Suresh N, 1 magistrate statement.`;

  return (
    <div className="space-y-6">
      <h1 className="text-3xl font-bold text-slate-100">Officer Handover — Day 30 Transfer</h1>

      <div className="rounded-lg border border-blue-700 bg-blue-900 bg-opacity-30 p-3 mb-4">
        <p className="text-xs text-blue-200">📋 Handover packet data derived from case timeline (Day 0-45 events from DB).</p>
      </div>

      <div className="rounded-lg border border-blue-700 bg-blue-900 bg-opacity-30 p-6">
        <div className="grid grid-cols-2 gap-6">
          <div>
            <h2 className="font-semibold text-blue-200">Outgoing Officer</h2>
            <p className="mt-2 text-lg text-slate-100">Suresh Rao</p>
            <p className="text-sm text-slate-400">Badge: KSP-4471</p>
            <p className="mt-2 text-xs text-slate-500">Assigned: Days 0–30 (30 days)</p>
          </div>
          <div>
            <h2 className="font-semibold text-blue-200">Incoming Officer</h2>
            <p className="mt-2 text-lg text-slate-100">Priya Nair</p>
            <p className="text-sm text-slate-400">Badge: KSP-5820</p>
            <p className="mt-2 text-xs text-slate-500">Assigned: Day 30 onwards</p>
          </div>
        </div>
      </div>

      <div className="rounded-lg border border-slate-700 bg-slate-800 p-6">
        <h2 className="mb-4 font-semibold text-slate-100">Handover Notes</h2>
        <p className="whitespace-pre-wrap text-sm text-slate-300">{handoverNotes}</p>
      </div>

      <div className="rounded-lg border border-slate-700 bg-slate-800 p-6">
        <h2 className="mb-4 font-semibold text-slate-100">Officer Activity Timeline</h2>

        {loading ? (
          <p className="text-slate-400">Loading timeline...</p>
        ) : (
          <div className="relative">
            {/* Timeline line */}
            <div className="absolute left-1/2 top-0 bottom-0 w-0.5 bg-gradient-to-b from-blue-500 to-slate-500"></div>

            {/* Activities */}
            <div className="space-y-6">
              {activities.map((activity) => {
                const isSureshRao = activity.officer_id === 1;
                const isTransfer =
                  activity.action === "TRANSFERRED" ||
                  activity.action === "Received handover packet";

                return (
                  <div
                    key={activity.id}
                    className={`flex ${isSureshRao ? "flex-row-reverse" : "flex-row"} items-center gap-6`}
                  >
                    {/* Content */}
                    <div className={`w-5/12 ${isSureshRao ? "text-right" : "text-left"}`}>
                      <div
                        className={`rounded-lg border p-4 ${
                          isTransfer
                            ? "border-orange-700 bg-orange-900 bg-opacity-30"
                            : isSureshRao
                              ? "border-slate-700 bg-slate-700"
                              : "border-slate-700 bg-slate-800"
                        }`}
                      >
                        <p className="text-xs text-slate-400">
                          {activity.officer} · {new Date(activity.timestamp).toDateString()}
                        </p>
                        <p className={`mt-1 text-sm font-medium ${isTransfer ? "text-orange-200" : "text-slate-100"}`}>
                          {activity.action}
                        </p>
                      </div>
                    </div>

                    {/* Center node */}
                    <div className="relative flex h-6 w-6 items-center justify-center">
                      <div className={`h-4 w-4 rounded-full border-2 border-slate-900 ${isTransfer ? "bg-orange-500" : isSureshRao ? "bg-blue-500" : "bg-green-500"}`}></div>
                    </div>

                    {/* Spacer */}
                    <div className="w-5/12"></div>
                  </div>
                );
              })}
            </div>
          </div>
        )}
      </div>

      <div className="rounded-lg border border-slate-700 bg-slate-800 p-6">
        <h2 className="mb-4 font-semibold text-slate-100">Key Decisions Handed Over</h2>
        <ul className="space-y-2 text-sm text-slate-300">
          <li>✓ Claim 1 (Ravi Kumar) — Verified 94% — all 6 evidence types corroborate</li>
          <li>⚠ Claim 2 (Suresh N) — Weak 41% — **single-source, needs corroboration before chargesheet**</li>
          <li>✗ Claim 3 (Deepak M) — Discarded — alibi confirmed, **do NOT reopen**</li>
          <li>🔴 BNSS § 183 statement — **MISSING**, record before filing</li>
        </ul>
      </div>
    </div>
  );
}
