import { useState } from "react";

export interface LinkedClaim {
  id: number;
  text: string;
  status: string;
  relation: string;
}

function LinkedClaimsNote({ linkedClaims }: { linkedClaims?: LinkedClaim[] }) {
  if (!linkedClaims || linkedClaims.length === 0) {
    return (
      <div className="rounded-lg border border-slate-700 bg-slate-800 p-4 text-sm text-slate-400">
        Not currently linked to any claim in the Reasoning Ledger.
      </div>
    );
  }
  return (
    <div className="space-y-2">
      {linkedClaims.map((c) => (
        <div key={c.id} className="rounded-lg border border-slate-700 bg-slate-800 p-4 text-sm">
          <span className="text-slate-300">{c.relation} Claim {c.id}: </span>
          <span className="text-slate-100">{c.text}</span>
          <span className="ml-2 rounded bg-slate-700 px-2 py-0.5 text-xs text-slate-300">{c.status}</span>
        </div>
      ))}
    </div>
  );
}

// --- CCTV -------------------------------------------------------------------

/** Decorative-only: renders a "HH:MM / HH:MM" clip-window label from a single
 *  timestamp. The end time is a fixed +6min offset for display purposes —
 *  it has never been backed by real data, same as before this pass. */
function formatClipRange(ts?: string | null): string {
  if (!ts) return "—";
  const match = ts.match(/^(\d{1,2}):(\d{2})$/);
  if (!match) return ts;
  const totalStart = parseInt(match[1], 10) * 60 + parseInt(match[2], 10);
  const totalEnd = totalStart + 6;
  const fmt = (mins: number) =>
    `${String(Math.floor(mins / 60) % 24).padStart(2, "0")}:${String(mins % 60).padStart(2, "0")}`;
  return `${fmt(totalStart)} / ${fmt(totalEnd)}`;
}

export interface CCTVEvidenceDetailProps {
  title?: string;
  description: string;
  dayLogged: number;
  plate?: string | null;
  detectionConfidence?: number | null; // 0..1
  timestamp?: string | null;
  vehicleType?: string | null;
  claimNote?: string;
  linkedClaims?: LinkedClaim[];
  showHeading?: boolean;
}

/** Shared CCTV player + detection readout, reused by the standalone CCTV
 *  Viewer page (spec §6a) and by the generic Evidence Viewer (spec §14). */
export function CCTVEvidenceDetail({
  title,
  description,
  dayLogged,
  plate,
  detectionConfidence,
  timestamp,
  vehicleType,
  claimNote,
  linkedClaims,
  showHeading = true,
}: CCTVEvidenceDetailProps) {
  const [isPlaying, setIsPlaying] = useState(false);
  const hasDetection = Boolean(plate && detectionConfidence != null && timestamp);

  return (
    <div className="space-y-6">
      {showHeading && <h1 className="text-3xl font-bold text-slate-100">{title ?? "CCTV Evidence"}</h1>}

      <div className="rounded-lg border border-slate-700 bg-slate-900 p-6">
        <div className="relative bg-black">
          <div className="aspect-video w-full bg-gradient-to-b from-slate-800 to-black flex items-center justify-center relative">
            <div className="absolute inset-0 flex items-center justify-center">
              <svg className="w-full h-full" viewBox="0 0 640 360" preserveAspectRatio="none">
                <defs>
                  {/* Muted vignette standing in for a real captured frame */}
                  <radialGradient id="ike-cctv-vignette" cx="50%" cy="45%" r="75%">
                    <stop offset="0%" stopColor="#3a4152" />
                    <stop offset="55%" stopColor="#1b202b" />
                    <stop offset="100%" stopColor="#05060a" />
                  </radialGradient>
                  {/* Film-grain texture (no external image asset needed) */}
                  <filter id="ike-cctv-grain">
                    <feTurbulence type="fractalNoise" baseFrequency="0.9" numOctaves="2" stitchTiles="stitch" result="noise" />
                    <feColorMatrix in="noise" type="matrix" values="0 0 0 0 1  0 0 0 0 1  0 0 0 0 1  0 0 0 0.05 0" />
                  </filter>
                </defs>

                {/* Background frame: vignette + a suggested entrance silhouette + grain */}
                <rect width="640" height="360" fill="url(#ike-cctv-vignette)" />
                <rect x="0" y="230" width="640" height="130" fill="#12151d" opacity="0.6" />
                <rect x="60" y="40" width="180" height="200" rx="4" fill="#1e2430" opacity="0.5" />
                <rect x="400" y="40" width="180" height="200" rx="4" fill="#1e2430" opacity="0.5" />
                <line x1="0" y1="230" x2="640" y2="230" stroke="#2a3140" strokeWidth="2" opacity="0.6" />
                <rect width="640" height="360" fill="#ffffff" filter="url(#ike-cctv-grain)" />

                {hasDetection && (
                  <g className="animate-pulse drop-shadow-[0_0_6px_rgba(34,197,94,0.65)]">
                    {/* Corner-bracket detection box instead of a full dashed rectangle */}
                    <path d="M 200 176 L 200 150 L 226 150" fill="none" stroke="#22c55e" strokeWidth="3" strokeLinecap="round" />
                    <path d="M 414 150 L 440 150 L 440 176" fill="none" stroke="#22c55e" strokeWidth="3" strokeLinecap="round" />
                    <path d="M 200 264 L 200 290 L 226 290" fill="none" stroke="#22c55e" strokeWidth="3" strokeLinecap="round" />
                    <path d="M 414 290 L 440 290 L 440 264" fill="none" stroke="#22c55e" strokeWidth="3" strokeLinecap="round" />

                    {/* Semi-transparent label chip instead of bare text */}
                    <rect x="202" y="116" width="232" height="32" rx="4" fill="#000000" fillOpacity="0.55" />
                    <text x="210" y="129" fill="#22c55e" fontSize="13" fontFamily="monospace" fontWeight="bold">
                      Vehicle Detected
                    </text>
                    <text x="210" y="143" fill="#86efac" fontSize="11" fontFamily="monospace">
                      Plate: {plate} · {Math.round((detectionConfidence ?? 0) * 100)}% confidence
                    </text>
                  </g>
                )}

                <text x="10" y="30" fill="#ffffff" fontSize="18" fontFamily="monospace" fontWeight="bold">
                  {timestamp ?? `Day ${dayLogged}`}
                </text>
                <text x="10" y="50" fill="#cccccc" fontSize="12" fontFamily="monospace">
                  Day {dayLogged} {!hasDetection && "— no frame-level detection recorded"}
                </text>
              </svg>
            </div>
          </div>

          <div className="mt-4 flex items-center justify-between bg-slate-800 p-4">
            <button
              onClick={() => setIsPlaying(!isPlaying)}
              className="rounded bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700"
            >
              {isPlaying ? "⏸ Pause" : "▶ Play"}
            </button>
            <div className="flex items-center gap-2 text-sm text-slate-300">
              <div className="h-2 w-64 bg-slate-700 rounded">
                <div className="h-full w-1/3 bg-blue-500" />
              </div>
              <span className="font-mono">{formatClipRange(timestamp)}</span>
            </div>
            <button className="rounded bg-slate-700 px-4 py-2 text-sm text-slate-300 hover:bg-slate-600">
              Fullscreen
            </button>
          </div>
        </div>
      </div>

      <div className="rounded-lg border border-slate-700 bg-slate-800 p-6">
        <h2 className="font-semibold text-slate-100">Detection Data</h2>
        <p className="mt-2 text-sm text-slate-400">{description}</p>
        <div className="mt-4 grid grid-cols-2 gap-4">
          <div>
            <p className="text-xs text-slate-400">Vehicle Type</p>
            <p className="mt-1 font-medium text-slate-100">{vehicleType ?? "—"}</p>
          </div>
          <div>
            <p className="text-xs text-slate-400">License Plate</p>
            <p className="mt-1 font-mono font-bold text-green-400">{plate ?? "—"}</p>
          </div>
          <div>
            <p className="text-xs text-slate-400">Detection Confidence</p>
            <p className="mt-1 text-lg font-bold text-green-400">
              {detectionConfidence != null ? `${Math.round(detectionConfidence * 100)}%` : "—"}
            </p>
          </div>
          <div>
            <p className="text-xs text-slate-400">Timestamp</p>
            <p className="mt-1 text-slate-100">Day {dayLogged}{timestamp ? `, ${timestamp}` : ""}</p>
          </div>
        </div>
      </div>

      {claimNote ? (
        <div className="rounded-lg border border-green-700 bg-green-900 bg-opacity-30 p-6">
          <h2 className="font-semibold text-green-200">Forensic Relevance</h2>
          <p className="mt-2 text-sm text-green-200">{claimNote}</p>
        </div>
      ) : (
        <div>
          <h2 className="mb-3 font-semibold text-slate-100">Forensic Relevance</h2>
          <LinkedClaimsNote linkedClaims={linkedClaims} />
        </div>
      )}
    </div>
  );
}

// --- Phone -------------------------------------------------------------------

export interface PhoneExtendedForensics {
  calls: number;
  sms: number;
  tower: string;
  towerWindow: string;
  towerMatchNote: string;
  bluetooth: string;
  bluetoothNote: string;
  locationTimeline: { time: string; label: string }[];
}

export interface PhoneEvidenceDetailProps {
  title?: string;
  description: string;
  dayLogged: number;
  imei?: string | null;
  sim?: string | null;
  extended?: PhoneExtendedForensics;
  linkedClaims?: LinkedClaim[];
  showHeading?: boolean;
}

/** Shared phone-forensics readout, reused by the standalone Phone Forensics
 *  page (spec §6b) and by the generic Evidence Viewer (spec §14). Only shows
 *  the richer call/tower/Bluetooth/location breakdown when `extended` data is
 *  supplied — the DB only carries that depth for the seized-phone item, so
 *  other phone-type evidence (e.g. the call-pattern cluster) never fabricates
 *  fields it doesn't have. */
export function PhoneEvidenceDetail({
  title,
  description,
  dayLogged,
  imei,
  sim,
  extended,
  linkedClaims,
  showHeading = true,
}: PhoneEvidenceDetailProps) {
  return (
    <div className="space-y-6">
      {showHeading && <h1 className="text-3xl font-bold text-slate-100">{title ?? "Phone Evidence"}</h1>}

      <div className="grid grid-cols-2 gap-4">
        <div className="rounded-lg border border-slate-700 bg-slate-800 p-6">
          <p className="text-xs text-slate-400">IMEI</p>
          <p className="mt-2 font-mono text-lg text-slate-100">{imei ?? "—"}</p>
        </div>
        <div className="rounded-lg border border-slate-700 bg-slate-800 p-6">
          <p className="text-xs text-slate-400">SIM</p>
          <p className="mt-2 text-slate-100">{sim ?? "—"}</p>
        </div>
        {extended && (
          <>
            <div className="rounded-lg border border-slate-700 bg-slate-800 p-6">
              <p className="text-xs text-slate-400">Outgoing Calls (30 days)</p>
              <p className="mt-2 text-3xl font-bold text-blue-400">{extended.calls}</p>
            </div>
            <div className="rounded-lg border border-slate-700 bg-slate-800 p-6">
              <p className="text-xs text-slate-400">SMS Messages</p>
              <p className="mt-2 text-3xl font-bold text-blue-400">{extended.sms}</p>
            </div>
          </>
        )}
      </div>

      {extended ? (
        <>
          <div className="rounded-lg border border-blue-700 bg-blue-900 bg-opacity-30 p-6">
            <h2 className="font-semibold text-blue-200">Tower Data — Crime Scene Match</h2>
            <div className="mt-4 space-y-2 text-sm">
              <p><span className="font-medium">Cell ID:</span> {extended.tower}</p>
              <p><span className="font-medium">Time Window:</span> {extended.towerWindow}</p>
              <p className="text-blue-300">{extended.towerMatchNote}</p>
            </div>
          </div>

          <div className="rounded-lg border border-slate-700 bg-slate-800 p-6">
            <h2 className="font-semibold text-slate-100">Bluetooth & Devices</h2>
            <p className="mt-2 text-sm text-slate-300">{extended.bluetooth}</p>
            <p className="mt-2 text-xs text-slate-500">{extended.bluetoothNote}</p>
          </div>

          <div className="rounded-lg border border-slate-700 bg-slate-800 p-6">
            <h2 className="font-semibold text-slate-100">Location Timeline</h2>
            <div className="mt-4 space-y-3 text-sm text-slate-300">
              {extended.locationTimeline.map((point, idx) => (
                <div key={idx}>
                  <span className="font-mono">{point.time}</span> — {point.label}
                </div>
              ))}
            </div>
          </div>
        </>
      ) : (
        <div className="rounded-lg border border-slate-700 bg-slate-800 p-6">
          <h2 className="font-semibold text-slate-100">Evidence Description</h2>
          <p className="mt-2 text-sm text-slate-300">{description}</p>
          <p className="mt-2 text-xs text-slate-500">Logged Day {dayLogged}</p>
        </div>
      )}

      <div>
        <h2 className="mb-3 font-semibold text-slate-100">Linked Claims</h2>
        <LinkedClaimsNote linkedClaims={linkedClaims} />
      </div>
    </div>
  );
}

// --- Generic fallback (Witness, Tower, Bank, Forensic, Document) ------------

export interface GenericEvidenceDetailProps {
  type: string;
  description: string;
  dayLogged: number;
  officer?: string | null;
  reliabilityGrade: string;
  credibilityGrade: number;
  fileRef?: string | null;
  linkedClaims?: LinkedClaim[];
}

export function GenericEvidenceDetail({
  type,
  description,
  dayLogged,
  officer,
  reliabilityGrade,
  credibilityGrade,
  fileRef,
  linkedClaims,
}: GenericEvidenceDetailProps) {
  return (
    <div className="space-y-4">
      <div className="rounded-lg border border-slate-700 bg-slate-800 p-6">
        <h2 className="font-semibold text-slate-100">{type} Evidence</h2>
        <p className="mt-2 text-sm text-slate-300">{description}</p>
        <div className="mt-4 grid grid-cols-2 gap-4 text-sm">
          <div>
            <p className="text-xs text-slate-400">Logged</p>
            <p className="mt-1 text-slate-100">Day {dayLogged}{officer ? ` by ${officer}` : ""}</p>
          </div>
          <div>
            <p className="text-xs text-slate-400">Grade</p>
            <p className="mt-1 font-mono font-bold text-slate-100">
              {reliabilityGrade}{credibilityGrade}
            </p>
          </div>
          {fileRef && (
            <div className="col-span-2">
              <p className="text-xs text-slate-400">File</p>
              <p className="mt-1 font-mono text-slate-300">{fileRef}</p>
            </div>
          )}
        </div>
      </div>
      <div>
        <h2 className="mb-3 font-semibold text-slate-100">Linked Claims</h2>
        <LinkedClaimsNote linkedClaims={linkedClaims} />
      </div>
    </div>
  );
}
