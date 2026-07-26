import { useEffect, useState } from "react";
import { motion } from "framer-motion";
import { casesAPI } from "../api/client";

const CASE_ID = 1;

interface TimelineEvent {
  id: number;
  day: number;
  title: string;
  description: string;
  confidence_delta: number | null;
}

export function Replay() {
  const [events, setEvents] = useState<TimelineEvent[]>([]);
  const [currentDay, setCurrentDay] = useState(0);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    casesAPI
      .getTimeline(CASE_ID)
      .then((r) => {
        setEvents(r.data);
        if (r.data.length > 0) setCurrentDay(r.data[0].day);
      })
      .catch((e) => console.error("Failed to fetch timeline", e))
      .finally(() => setLoading(false));
  }, []);

  const visibleEvents = events.filter((e) => e.day <= currentDay);
  const maxDay = events.length > 0 ? events[events.length - 1].day : 45;

  return (
    <div className="space-y-6">
      <h1 className="text-3xl font-bold text-slate-100">Investigation Replay</h1>

      {loading ? (
        <p className="text-slate-400">Loading replay...</p>
      ) : (
        <>
          <div className="rounded-lg border border-slate-700 bg-slate-800 p-6">
            <div className="mb-4 flex items-center justify-between">
              <div>
                <p className="text-sm text-slate-400">Current Day</p>
                <p className="text-4xl font-bold text-blue-400">{currentDay}</p>
              </div>
              <div className="text-right">
                <p className="text-sm text-slate-400">Investigation Progress</p>
                <p className="text-lg text-slate-300">{Math.round((currentDay / maxDay) * 100)}%</p>
              </div>
            </div>

            <div className="space-y-2">
              <input
                type="range"
                min="0"
                max={maxDay}
                value={currentDay}
                onChange={(e) => setCurrentDay(Number(e.target.value))}
                className="w-full cursor-pointer accent-blue-500"
              />
              <div className="flex justify-between text-xs text-slate-500">
                <span>Day 0</span>
                <span>Day {maxDay}</span>
              </div>
            </div>

            <div className="mt-4 flex gap-2">
              <button
                onClick={() => setCurrentDay(Math.max(0, currentDay - 5))}
                className="rounded bg-slate-700 px-4 py-2 text-sm hover:bg-slate-600"
              >
                -5 Days
              </button>
              <button
                onClick={() => setCurrentDay(Math.min(maxDay, currentDay + 5))}
                className="rounded bg-slate-700 px-4 py-2 text-sm hover:bg-slate-600"
              >
                +5 Days
              </button>
            </div>
          </div>

          <div className="space-y-4">
            {visibleEvents.map((event, idx) => (
              <motion.div
                key={event.id}
                initial={{ opacity: 0, x: -20 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ delay: idx * 0.03 }}
                className={`relative rounded-lg border p-6 pl-12 ${
                  event.day === currentDay
                    ? "border-blue-500 bg-blue-900 bg-opacity-30"
                    : "border-slate-700 bg-slate-800"
                }`}
              >
                <div className="absolute left-4 top-6 h-3 w-3 rounded-full border-2 border-blue-500 bg-slate-900" />

                <div>
                  <p className="text-xs text-slate-400">Day {event.day}</p>
                  <p className="mt-1 font-semibold text-slate-100">{event.title}</p>
                  <p className="mt-2 text-sm text-slate-300">{event.description}</p>

                  {event.confidence_delta && (
                    <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="mt-3 flex items-center gap-2">
                      <span className="rounded bg-blue-700 px-2 py-1 text-xs font-medium text-blue-200">
                        AI Insight
                      </span>
                      <span className="text-sm text-blue-300">Confidence +{event.confidence_delta}%</span>
                    </motion.div>
                  )}
                </div>
              </motion.div>
            ))}
          </div>

          {visibleEvents.length === 0 && (
            <div className="rounded-lg border border-slate-700 bg-slate-800 p-6 text-center text-slate-400">
              Investigation hasn't started yet. Scrub to Day 0 or later.
            </div>
          )}
        </>
      )}
    </div>
  );
}
