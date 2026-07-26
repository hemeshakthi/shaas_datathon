import { useEffect, useState } from "react";
import { motion } from "framer-motion";
import { casesAPI } from "../api/client";

interface TimelineEvent {
  id: number;
  day: number;
  title: string;
  description: string;
  confidence_delta: number | null;
}

export function PlaceholderPage({ title }: { title: string }) {
  return (
    <div className="space-y-6">
      <h1 className="text-3xl font-bold text-slate-100">{title}</h1>
      <div className="rounded-lg border border-slate-700 bg-slate-800 p-6">
        <p className="text-slate-400">Placeholder for {title}</p>
      </div>
    </div>
  );
}

export function Timeline() {
  const [events, setEvents] = useState<TimelineEvent[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchEvents = async () => {
      try {
        const res = await casesAPI.getTimeline(1);
        setEvents(res.data);
      } catch (error) {
        console.error("Failed to fetch timeline", error);
      } finally {
        setLoading(false);
      }
    };
    fetchEvents();
  }, []);

  return (
    <div className="space-y-6">
      <h1 className="text-3xl font-bold text-slate-100">Investigation Timeline</h1>

      {loading ? (
        <p className="text-slate-400">Loading timeline...</p>
      ) : (
        <div className="relative space-y-4 pl-8">
          <div className="absolute left-0 top-0 bottom-0 w-0.5 bg-gradient-to-b from-blue-500 to-slate-700"></div>

          {events.map((event, idx) => (
            <motion.div
              key={event.id}
              initial={{ opacity: 0, x: -20 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ delay: idx * 0.05 }}
              className="group relative rounded-lg border border-slate-700 bg-slate-800 p-4 hover:border-slate-600"
            >
              <div className="absolute -left-6 top-5 h-4 w-4 rounded-full border-2 border-blue-500 bg-slate-900 group-hover:bg-blue-500 group-hover:shadow-lg group-hover:shadow-blue-500/50"></div>

              <div className="flex items-start justify-between">
                <div className="flex-1">
                  <p className="text-xs text-slate-400">Day {event.day}</p>
                  <p className="mt-1 font-semibold text-slate-100">{event.title}</p>
                  <p className="mt-2 text-sm text-slate-300">{event.description}</p>
                </div>
                {event.confidence_delta && (
                  <div className="ml-4 rounded bg-slate-700 px-3 py-1 text-xs font-medium text-blue-300">
                    +{event.confidence_delta}%
                  </div>
                )}
              </div>
            </motion.div>
          ))}
        </div>
      )}
    </div>
  );
}
export const Replay = () => <PlaceholderPage title="Investigation Replay" />;
export const ReasoningLedger = () => <PlaceholderPage title="Reasoning Ledger" />;
export const Chat = () => <PlaceholderPage title="Explainable AI Chat" />;
export const WeakAssumptions = () => <PlaceholderPage title="Weak Assumption Detector" />;
export const OfficerHandover = () => <PlaceholderPage title="Officer Handover" />;
export const NetworkGraph = () => <PlaceholderPage title="Criminal Network" />;
export const Voice = () => <PlaceholderPage title="Voice Assistant" />;
export const Camera = () => <PlaceholderPage title="Camera / OCR" />;
export const Learning = () => <PlaceholderPage title="Institutional Learning" />;
export const BNSSCompliance = () => <PlaceholderPage title="BNSS Compliance" />;
export const CourtPrep = () => <PlaceholderPage title="Court Preparation" />;
export const PostReview = () => <PlaceholderPage title="Post-Investigation Review" />;
export const Maps = () => <PlaceholderPage title="Maps" />;
export const Analytics = () => <PlaceholderPage title="Analytics" />;
export const Documents = () => <PlaceholderPage title="Documents" />;
export const Settings = () => <PlaceholderPage title="Settings" />;
export const AdminDashboard = () => <PlaceholderPage title="Admin Dashboard" />;
