import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { casesAPI } from "../api/client";

const CASE_ID = 1;

interface ActivityEntry {
  id: number;
  timestamp: string;
  officer: string;
  officer_id: number;
  action: string;
}

interface OfficerLane {
  officerId: number;
  officerName: string;
  entries: ActivityEntry[];
}

/**
 * Same ActivityLogEntry rows /activity already fetches successfully
 * (spec §35), regrouped per officer instead of one chronological stream —
 * the two-lane per-officer view from spec §27. No new data source.
 */
function groupIntoLanes(entries: ActivityEntry[]): OfficerLane[] {
  const order: number[] = [];
  const byOfficer = new Map<number, ActivityEntry[]>();
  for (const e of entries) {
    if (!byOfficer.has(e.officer_id)) {
      byOfficer.set(e.officer_id, []);
      order.push(e.officer_id);
    }
    byOfficer.get(e.officer_id)!.push(e);
  }
  return order.map((id) => ({
    officerId: id,
    officerName: byOfficer.get(id)![0].officer,
    entries: byOfficer.get(id)!,
  }));
}

export function OfficerActivityPage() {
  const [entries, setEntries] = useState<ActivityEntry[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    casesAPI
      .getActivity(CASE_ID)
      .then((r) => setEntries(r.data))
      .catch((e) => {
        console.error("Failed to fetch officer activity", e);
        setError("Could not load officer activity for this case.");
      })
      .finally(() => setLoading(false));
  }, []);

  const lanes = groupIntoLanes(entries);

  // Elapsed-day labels computed client-side from the same timestamps, using
  // the earliest logged entry (Day 0: FIR filed) as the reference point.
  const firstTs = entries.length > 0 ? new Date(entries[0].timestamp).getTime() : 0;
  const dayOf = (ts: string) => Math.round((new Date(ts).getTime() - firstTs) / 86_400_000);

  const transferEntry = entries.find((e) => /transfer/i.test(e.action));
  const transferDay = transferEntry ? dayOf(transferEntry.timestamp) : null;

  return (
    <div className="space-y-6">
      <h1 className="text-3xl font-bold text-slate-100">Officer Activity Timeline</h1>
      <p className="text-sm text-slate-400">
        The same audit trail as the{" "}
        <Link to="/activity" className="text-blue-400 hover:underline">
          Live Activity Feed
        </Link>
        , grouped per officer (spec §27) instead of as one chronological stream.
      </p>

      {error && <p className="text-red-400">{error}</p>}

      {loading ? (
        <p className="text-slate-400">Loading officer activity…</p>
      ) : lanes.length === 0 ? (
        <p className="text-slate-400">No activity recorded for this case yet.</p>
      ) : (
        <div className="space-y-2">
          {lanes.map((lane, idx) => {
            const laneStart = dayOf(lane.entries[0].timestamp);
            const laneEnd = dayOf(lane.entries[lane.entries.length - 1].timestamp);

            return (
              <div key={lane.officerId}>
                {idx > 0 && (
                  <div className="my-6 flex items-center gap-3">
                    <div className="h-px flex-1 bg-orange-700" />
                    <span className="whitespace-nowrap rounded-full border border-orange-600 bg-orange-900/40 px-4 py-1 text-xs font-semibold uppercase tracking-wide text-orange-200">
                      Transferred{transferDay != null ? ` — Day ${transferDay}` : ""}
                    </span>
                    <div className="h-px flex-1 bg-orange-700" />
                  </div>
                )}

                <div className="rounded-lg border border-slate-700 bg-slate-800 p-6">
                  <div className="mb-4 flex items-baseline justify-between">
                    <h2 className="text-lg font-semibold text-slate-100">{lane.officerName}</h2>
                    <span className="text-xs text-slate-400">
                      Day {laneStart}–{laneEnd}
                    </span>
                  </div>

                  <div className="space-y-2">
                    {lane.entries.map((e) => {
                      const isTransfer = /transfer/i.test(e.action);
                      return (
                        <div
                          key={e.id}
                          className={`flex items-start gap-3 rounded border p-3 ${
                            isTransfer
                              ? "border-orange-700 bg-orange-900/20"
                              : "border-slate-700 bg-slate-900"
                          }`}
                        >
                          <span className="mt-0.5 shrink-0 rounded bg-slate-700 px-2 py-0.5 font-mono text-xs text-slate-300">
                            Day {dayOf(e.timestamp)}
                          </span>
                          <p className={`text-sm ${isTransfer ? "font-semibold text-orange-200" : "text-slate-100"}`}>
                            {e.action}
                          </p>
                        </div>
                      );
                    })}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
