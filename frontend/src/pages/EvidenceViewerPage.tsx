import { useEffect, useState } from "react";
import { casesAPI } from "../api/client";
import {
  CCTVEvidenceDetail,
  PhoneEvidenceDetail,
  GenericEvidenceDetail,
  LinkedClaim,
} from "../components/evidence/EvidenceTypeDetail";

const CASE_ID = 1;

interface EvidenceItem {
  id: number;
  type: string;
  description: string;
  day_logged: number;
  officer: string | null;
  reliability_grade: string;
  credibility_grade: number;
  file_ref: string | null;
  metadata: Record<string, any> | null;
  linked_claims: LinkedClaim[];
}

const TYPE_ICON: Record<string, string> = {
  Witness: "🗣️",
  Tower: "📡",
  Phone: "📱",
  Bank: "🏦",
  CCTV: "🎥",
  Forensic: "🧪",
  Document: "📄",
};

function getGradeColor(grade: string) {
  switch (grade[0]) {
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
}

/**
 * One component, dispatched by evidence type (Phase 6 spec) — CCTV items get
 * the shared CCTV player, Phone items get the shared phone-forensics layout,
 * everything else gets a grade/description/linked-claims readout. No item
 * type gets a bespoke sixth viewer built from scratch.
 */
function EvidenceDetail({ item }: { item: EvidenceItem }) {
  if (item.type === "CCTV") {
    const meta = item.metadata ?? {};
    return (
      <CCTVEvidenceDetail
        showHeading={false}
        description={item.description}
        dayLogged={item.day_logged}
        plate={meta.plate ?? null}
        detectionConfidence={meta.detection_confidence ?? null}
        timestamp={meta.timestamp ?? null}
        linkedClaims={item.linked_claims}
      />
    );
  }
  if (item.type === "Phone") {
    const meta = item.metadata ?? {};
    return (
      <PhoneEvidenceDetail
        showHeading={false}
        description={item.description}
        dayLogged={item.day_logged}
        imei={meta.imei ?? null}
        sim={meta.sim ?? null}
        linkedClaims={item.linked_claims}
      />
    );
  }
  return (
    <GenericEvidenceDetail
      type={item.type}
      description={item.description}
      dayLogged={item.day_logged}
      officer={item.officer}
      reliabilityGrade={item.reliability_grade}
      credibilityGrade={item.credibility_grade}
      fileRef={item.file_ref}
      linkedClaims={item.linked_claims}
    />
  );
}

export function EvidenceViewerPage() {
  const [items, setItems] = useState<EvidenceItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [expandedId, setExpandedId] = useState<number | null>(null);

  useEffect(() => {
    casesAPI
      .getEvidence(CASE_ID)
      .then((r) => setItems(r.data))
      .catch((e) => {
        console.error("Failed to fetch evidence", e);
        setError("Could not load evidence for this case.");
      })
      .finally(() => setLoading(false));
  }, []);

  return (
    <div className="space-y-6">
      <h1 className="text-3xl font-bold text-slate-100">Evidence Viewer</h1>
      <p className="text-sm text-slate-400">
        Every item logged against this case{items.length > 0 ? ` — ${items.length} total` : ""}. Click a card to open
        its full detail.
      </p>

      {error && <p className="text-red-400">{error}</p>}

      {loading ? (
        <p className="text-slate-400">Loading evidence…</p>
      ) : items.length === 0 ? (
        <p className="text-slate-400">No evidence has been logged for this case yet.</p>
      ) : (
        <div className="grid grid-cols-2 gap-4">
          {items.map((item) => {
            const isOpen = expandedId === item.id;
            return (
              <div
                key={item.id}
                onClick={() => setExpandedId(isOpen ? null : item.id)}
                className={`cursor-pointer rounded-lg border p-6 transition-all ${
                  isOpen ? "col-span-2 border-blue-600 bg-slate-800" : "border-slate-700 bg-slate-800 hover:border-slate-600"
                }`}
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-start gap-3">
                    <span className="text-2xl">{TYPE_ICON[item.type] ?? "📎"}</span>
                    <div>
                      <span className="rounded bg-slate-700 px-2 py-0.5 text-xs text-slate-300">{item.type}</span>
                      <p className="mt-2 text-sm font-medium text-slate-100">{item.description}</p>
                      <p className="mt-1 text-xs text-slate-500">
                        Day {item.day_logged}
                        {item.officer ? ` · ${item.officer}` : ""}
                      </p>
                    </div>
                  </div>
                  <div className="flex shrink-0 flex-col items-end gap-2">
                    <span className={`font-mono font-bold ${getGradeColor(item.reliability_grade)}`}>
                      {item.reliability_grade}
                      {item.credibility_grade}
                    </span>
                    {item.linked_claims.length > 0 ? (
                      <span className="whitespace-nowrap rounded bg-blue-900/50 px-2 py-1 text-xs text-blue-300">
                        Claim {item.linked_claims.map((c) => c.id).join(", ")}
                      </span>
                    ) : (
                      <span className="whitespace-nowrap rounded bg-slate-700 px-2 py-1 text-xs text-slate-400">
                        No claim linked
                      </span>
                    )}
                  </div>
                </div>

                {isOpen && (
                  <div className="mt-6 border-t border-slate-700 pt-6" onClick={(e) => e.stopPropagation()}>
                    <EvidenceDetail item={item} />
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
