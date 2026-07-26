import { useEffect, useRef, useState } from "react";
import { useLocation } from "react-router-dom";
import { motion, AnimatePresence } from "framer-motion";
import { casesAPI } from "../api/client";
import { useAuthStore } from "../state/useAuthStore";

interface Evidence {
  id: number;
  description: string;
  type: string;
  reliability: string;
  credibility: number;
  weight: number;
  relation: string;
  day_logged: number;
  marginal_pct: number;
}

interface ClaimChain {
  claim_id: number;
  claim_text: string;
  claim_status: string;
  confidence: number;
  model_confidence: number;
  reasoning: string;
  support_pct: number;
  contradiction_pct: number;
  single_source: boolean;
  evidence: Evidence[];
}

interface Claim {
  id: number;
  case_id: number;
  text: string;
  status: string;
  confidence_pct: number;
  created_day: number;
  resolved_day: number | null;
}

export function ReasoningLedger() {
  const { role } = useAuthStore();
  const location = useLocation();
  const [claims, setClaims] = useState<Claim[]>([]);
  const [chains, setChains] = useState<Record<number, ClaimChain>>({});
  const [expandedClaim, setExpandedClaim] = useState<number | null>(null);
  const [loading, setLoading] = useState(true);
  const [flashClaimId, setFlashClaimId] = useState<number | null>(null);
  const cardRefs = useRef<Record<number, HTMLDivElement | null>>({});

  useEffect(() => {
    const fetchData = async () => {
      try {
        const claimsRes = await casesAPI.getClaims(1);
        setClaims(claimsRes.data);

        const chainPromises = claimsRes.data.map((claim: Claim) =>
          casesAPI.getClaimChain(1, claim.id)
        );
        const chainResults = await Promise.all(chainPromises);
        const chainsMap: Record<number, ClaimChain> = {};
        chainResults.forEach((res, idx) => {
          chainsMap[claimsRes.data[idx].id] = res.data;
        });
        setChains(chainsMap);
      } catch (error) {
        console.error("Failed to fetch claims", error);
      } finally {
        setLoading(false);
      }
    };
    fetchData();
  }, []);

  // Deep-link from the Copilot panel ("Review evidence chain for Claim N"):
  // resolve a target claim id from route state or ?highlight=claim-N, then
  // expand + scroll + briefly flash that card once it's on the page.
  useEffect(() => {
    if (loading || claims.length === 0) return;

    const stateClaimId = (location.state as { highlightClaimId?: number } | null)?.highlightClaimId;
    const queryMatch = new URLSearchParams(location.search).get("highlight")?.match(/^claim-(\d+)$/);
    const targetId = stateClaimId ?? (queryMatch ? Number(queryMatch[1]) : null);
    if (targetId == null || !claims.some((c) => c.id === targetId)) return;

    setExpandedClaim(targetId);
    setFlashClaimId(targetId);
    const scrollTimer = setTimeout(() => {
      cardRefs.current[targetId]?.scrollIntoView({ behavior: "smooth", block: "center" });
    }, 50); // let the expand animation start laying out first
    const flashTimer = setTimeout(() => setFlashClaimId(null), 2500);

    return () => {
      clearTimeout(scrollTimer);
      clearTimeout(flashTimer);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [loading, claims, location.state, location.search]);

  const getStatusColor = (status: string) => {
    switch (status) {
      case "Verified":
        return "bg-green-900 text-green-200 border-green-700";
      case "Weak":
        return "bg-yellow-900 text-yellow-200 border-yellow-700";
      case "Discarded":
        return "bg-slate-700 text-slate-300 border-slate-600";
      default:
        return "bg-slate-800 text-slate-300 border-slate-700";
    }
  };

  const getGradeColor = (grade: string) => {
    const char = grade[0];
    switch (char) {
      case "A":
        return "text-green-400";
      case "B":
        return "text-blue-400";
      case "C":
        return "text-yellow-400";
      case "D":
        return "text-orange-400";
      case "E":
        return "text-red-400";
      default:
        return "text-slate-400";
    }
  };

  const filteredClaims = role === "Court" ? claims.filter((c) => c.status === "Verified") : claims;

  const isRestrictedAccess = role === "Court";

  return (
    <div className="space-y-6">
      <h1 className="text-3xl font-bold text-slate-100">Reasoning Ledger</h1>

      {isRestrictedAccess && (
        <div className="rounded-lg border border-blue-700 bg-blue-900 bg-opacity-30 p-4">
          <p className="text-sm text-blue-200">
            🔐 Court view: Showing verified claims only. Weak claims and discarded leads are hidden per §31.
          </p>
        </div>
      )}

      {loading ? (
        <p className="text-slate-400">Loading claims...</p>
      ) : (
        <div className="space-y-4">
          {filteredClaims.map((claim) => {
            const chain = chains[claim.id];
            const isExpanded = expandedClaim === claim.id;

            const isFlashing = flashClaimId === claim.id;

            return (
              <motion.div
                key={claim.id}
                ref={(el) => (cardRefs.current[claim.id] = el)}
                className={`rounded-lg border p-6 cursor-pointer transition-all ${getStatusColor(claim.status)} ${
                  isFlashing ? "ring-4 ring-blue-400 ring-opacity-90 shadow-lg shadow-blue-500/40" : ""
                }`}
                onClick={() => setExpandedClaim(isExpanded ? null : claim.id)}
                layout
              >
                <div className="flex items-start justify-between">
                  <div className="flex-1">
                    <div className="flex items-center gap-3">
                      <span
                        className={`rounded px-2 py-1 text-xs font-semibold ${
                          claim.status === "Verified"
                            ? "bg-green-700"
                            : claim.status === "Weak"
                              ? "bg-yellow-700"
                              : "bg-slate-600"
                        }`}
                      >
                        {claim.status} • {claim.confidence_pct}%
                      </span>
                    </div>
                    <p className="mt-3 text-base font-semibold">{claim.text}</p>
                    <p className="mt-2 text-xs opacity-75">Created Day {claim.created_day}</p>
                  </div>
                  <motion.div
                    animate={{ rotate: isExpanded ? 180 : 0 }}
                    transition={{ duration: 0.3 }}
                    className="text-xl"
                  >
                    ▼
                  </motion.div>
                </div>

                <AnimatePresence>
                  {isExpanded && chain && (
                    <motion.div
                      initial={{ opacity: 0, height: 0 }}
                      animate={{ opacity: 1, height: "auto" }}
                      exit={{ opacity: 0, height: 0 }}
                      transition={{ duration: 0.3 }}
                      className="mt-6 space-y-4 border-t border-current pt-4 opacity-90"
                    >
                      {/* Engine reasoning: model confidence vs stored, with narrative */}
                      <div className="rounded border border-current border-opacity-30 bg-black/20 p-3">
                        <div className="flex flex-wrap items-center gap-4 text-xs">
                          <span>
                            model confidence:{" "}
                            <span className="font-bold">{Math.round(chain.model_confidence)}%</span>
                          </span>
                          <span>support {Math.round(chain.support_pct)}%</span>
                          {chain.contradiction_pct > 0 && (
                            <span className="text-red-300">
                              contradiction {Math.round(chain.contradiction_pct)}%
                            </span>
                          )}
                          {chain.single_source && (
                            <span className="rounded bg-yellow-700/60 px-2 py-0.5 text-yellow-100">
                              single-source
                            </span>
                          )}
                        </div>
                        <p className="mt-2 text-sm italic">{chain.reasoning}</p>
                      </div>

                      <p className="text-xs font-semibold uppercase tracking-wider">Evidence Chain</p>
                      {chain.evidence.map((ev, idx) => (
                        <motion.div
                          key={ev.id}
                          initial={{ opacity: 0, x: -10 }}
                          animate={{ opacity: 1, x: 0 }}
                          transition={{ delay: idx * 0.05 }}
                          className="rounded border border-current border-opacity-30 bg-black bg-opacity-20 p-3"
                        >
                          <div className="flex items-center justify-between">
                            <div className="flex-1">
                              <p className="text-sm font-medium">{ev.description}</p>
                              <div className="mt-2 flex items-center gap-4 text-xs">
                                <span className="rounded bg-slate-700 px-2 py-1">{ev.type}</span>
                                <span className={`font-bold ${getGradeColor(ev.reliability)}`}>
                                  {ev.reliability}
                                  {ev.credibility}
                                </span>
                                <span className="text-slate-400">weight {ev.weight}</span>
                                <span
                                  className={ev.marginal_pct >= 0 ? "text-green-400" : "text-red-400"}
                                >
                                  {ev.marginal_pct >= 0 ? "+" : ""}
                                  {ev.marginal_pct} pts
                                </span>
                              </div>
                            </div>
                            <span className="ml-4 whitespace-nowrap rounded bg-current bg-opacity-20 px-2 py-1 text-xs font-medium">
                              {ev.relation}
                            </span>
                          </div>
                        </motion.div>
                      ))}
                    </motion.div>
                  )}
                </AnimatePresence>
              </motion.div>
            );
          })}
        </div>
      )}
    </div>
  );
}
