import { useState } from "react";
import { motion } from "framer-motion";

interface ProcessingStep {
  step: string;
  status: "pending" | "processing" | "complete";
  timestamp: number;
}

export function CameraPage() {
  const [file, setFile] = useState<File | null>(null);
  const [processing, setProcessing] = useState(false);
  const [steps, setSteps] = useState<ProcessingStep[]>([]);
  const [healthBefore, setHealthBefore] = useState(82);
  const [healthAfter, setHealthAfter] = useState(82);
  const [confidenceBefore, setConfidenceBefore] = useState(94);
  const [confidenceAfter, setConfidenceAfter] = useState(94);

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files?.[0]) {
      setFile(e.target.files[0]);
      setSteps([]);
    }
  };

  const processEvidence = async () => {
    if (!file) return;

    setProcessing(true);
    const newSteps: ProcessingStep[] = [
      { step: "Uploading image...", status: "processing", timestamp: Date.now() },
      { step: "Running OCR (pytesseract)...", status: "pending", timestamp: Date.now() },
      { step: "Object detection (YOLOv8n)...", status: "pending", timestamp: Date.now() },
      { step: "Suggesting evidence type...", status: "pending", timestamp: Date.now() },
      { step: "Linking to Claim 1...", status: "pending", timestamp: Date.now() },
      { step: "Updating confidence...", status: "pending", timestamp: Date.now() },
      { step: "Recalculating health...", status: "pending", timestamp: Date.now() },
      { step: "Generating notification...", status: "pending", timestamp: Date.now() },
    ];

    setSteps(newSteps);

    // Simulate processing steps
    for (let i = 0; i < newSteps.length; i++) {
      await new Promise((resolve) => setTimeout(resolve, 1000));

      setSteps((prev) => {
        const updated = [...prev];
        if (i > 0) updated[i - 1].status = "complete";
        if (i < updated.length) updated[i].status = "processing";
        return updated;
      });

      // Update scores on specific steps
      if (i === 5) setConfidenceAfter(98); // Confidence updated
      if (i === 6) setHealthAfter(86); // Health updated
    }

    setSteps((prev) => prev.map((s) => ({ ...s, status: "complete" })));
    setProcessing(false);
  };

  return (
    <div className="space-y-6">
      <h1 className="text-3xl font-bold text-slate-100">Camera / Evidence Upload</h1>

      <div className="grid grid-cols-2 gap-6">
        {/* Upload panel */}
        <div className="rounded-lg border border-slate-700 bg-slate-800 p-6">
          <h2 className="mb-4 font-semibold text-slate-100">Upload Evidence</h2>

          <div className="mb-4 rounded border-2 border-dashed border-slate-600 p-8 text-center">
            {file ? (
              <div>
                <p className="text-sm text-slate-300">Selected: {file.name}</p>
                <p className="mt-1 text-xs text-slate-500">{(file.size / 1024).toFixed(1)} KB</p>
              </div>
            ) : (
              <p className="text-slate-400">No file selected</p>
            )}

            <input
              type="file"
              onChange={handleFileSelect}
              accept="image/*"
              className="mt-4 w-full cursor-pointer"
            />
          </div>

          <button
            onClick={processEvidence}
            disabled={!file || processing}
            className="w-full rounded-lg bg-blue-600 px-4 py-3 font-medium text-white hover:bg-blue-700 disabled:opacity-50"
          >
            {processing ? "Processing..." : "Process Evidence"}
          </button>
        </div>

        {/* Scores panel */}
        <div className="rounded-lg border border-slate-700 bg-slate-800 p-6">
          <h2 className="mb-4 font-semibold text-slate-100">Score Updates</h2>

          <div className="space-y-4">
            <div>
              <p className="text-xs text-slate-400">Claim 1 Confidence</p>
              <div className="mt-2 flex items-center justify-between">
                <div className="flex gap-4">
                  <div>
                    <p className="text-2xl font-bold text-slate-100">{confidenceBefore}%</p>
                    <p className="text-xs text-slate-500">Before</p>
                  </div>
                  <motion.div
                    animate={confidenceAfter !== confidenceBefore ? { x: 0 } : {}}
                    transition={{ duration: 0.5 }}
                    className="flex items-center text-green-400"
                  >
                    →
                  </motion.div>
                  <motion.div
                    initial={{ scale: 0.8, opacity: 0 }}
                    animate={
                      confidenceAfter !== confidenceBefore ? { scale: 1, opacity: 1 } : { scale: 0.8, opacity: 0 }
                    }
                  >
                    <p className="text-2xl font-bold text-green-400">{confidenceAfter}%</p>
                    <p className="text-xs text-slate-500">After</p>
                  </motion.div>
                </div>
              </div>
            </div>

            <div className="border-t border-slate-700 pt-4">
              <p className="text-xs text-slate-400">Case Health</p>
              <div className="mt-2 flex items-center justify-between">
                <div className="flex gap-4">
                  <div>
                    <p className="text-2xl font-bold text-slate-100">{healthBefore}%</p>
                    <p className="text-xs text-slate-500">Before</p>
                  </div>
                  <motion.div
                    animate={healthAfter !== healthBefore ? { x: 0 } : {}}
                    transition={{ duration: 0.5 }}
                    className="flex items-center text-green-400"
                  >
                    →
                  </motion.div>
                  <motion.div
                    initial={{ scale: 0.8, opacity: 0 }}
                    animate={healthAfter !== healthBefore ? { scale: 1, opacity: 1 } : { scale: 0.8, opacity: 0 }}
                  >
                    <p className="text-2xl font-bold text-green-400">{healthAfter}%</p>
                    <p className="text-xs text-slate-500">After</p>
                  </motion.div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Live Evidence Feed */}
      {steps.length > 0 && (
        <div className="rounded-lg border border-slate-700 bg-slate-800 p-6">
          <h2 className="mb-4 font-semibold text-slate-100">Live Evidence Feed (§33)</h2>

          <div className="space-y-3">
            {steps.map((step, idx) => (
              <motion.div
                key={idx}
                initial={{ opacity: 0, x: -20 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ delay: idx * 0.1 }}
                className={`flex items-center gap-3 rounded border p-3 ${
                  step.status === "complete"
                    ? "border-green-700 bg-green-900 bg-opacity-20"
                    : step.status === "processing"
                      ? "border-blue-700 bg-blue-900 bg-opacity-20"
                      : "border-slate-700 bg-slate-700"
                }`}
              >
                <motion.div
                  animate={step.status === "processing" ? { rotate: 360 } : {}}
                  transition={{ duration: 1, repeat: step.status === "processing" ? Infinity : 0 }}
                  className="text-lg"
                >
                  {step.status === "complete" ? "✓" : step.status === "processing" ? "⟳" : "○"}
                </motion.div>
                <span className="text-sm text-slate-100">{step.step}</span>
              </motion.div>
            ))}
          </div>
        </div>
      )}

      <div className="text-xs text-slate-500">
        <p>Demo flow: This simulates the chain reaction from spec §33 — Uploaded → OCR → Metadata → Linked → Reasoning Updated → Health Changed → Notification Generated</p>
      </div>
    </div>
  );
}
