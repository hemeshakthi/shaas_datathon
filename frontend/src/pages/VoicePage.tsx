import { useState, useRef, useEffect } from "react";
import { motion } from "framer-motion";
import { useTranslation } from "react-i18next";
import { chatAPI } from "../api/client";

const CASE_ID = 1;

type VoiceState = "idle" | "listening" | "transcribing" | "thinking" | "speaking" | "error";
type Lang = "kn-IN" | "en-US";

// The Web Speech API has no synchronous "is this language supported" check —
// assigning `.lang` and reading it back always echoes what you set, it never
// validates against the engine's installed language packs. The only honest
// signal is a `language-not-supported` (or `no-speech` immediately paired
// with a language switch on some engines) error fired at runtime, so real
// capability detection has to be reactive, not a readback check.
export function VoicePage() {
  const { t } = useTranslation();
  const [state, setState] = useState<VoiceState>("idle");
  const [transcript, setTranscript] = useState("");
  const [response, setResponse] = useState("");
  const [engine, setEngine] = useState<string | null>(null);
  const [lang, setLang] = useState<Lang>("kn-IN");
  const [kannadaUnavailable, setKannadaUnavailable] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [sessionId, setSessionId] = useState<number | null>(null);
  const recognitionRef = useRef<any>(null);
  const synthRef = useRef<any>(null);
  const finalTranscriptRef = useRef("");

  const supported = !!((window as any).SpeechRecognition || (window as any).webkitSpeechRecognition);

  useEffect(() => {
    synthRef.current = window.speechSynthesis;
  }, []);

  const buildRecognition = (recognitionLang: Lang) => {
    const SpeechRecognition = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
    if (!SpeechRecognition) return null;

    const recognition = new SpeechRecognition();
    recognition.continuous = false;
    recognition.interimResults = true;
    recognition.lang = recognitionLang;

    recognition.onstart = () => {
      setState("listening");
      setErrorMessage(null);
    };

    recognition.onresult = (event: any) => {
      let finalText = "";
      for (let i = event.resultIndex; i < event.results.length; i++) {
        if (event.results[i].isFinal) {
          finalText += event.results[i][0].transcript;
        }
      }
      if (finalText) {
        finalTranscriptRef.current = finalText;
        setTranscript(finalText);
      }
    };

    recognition.onerror = (event: any) => {
      // Real, reactive capability detection: Chrome/Edge report
      // "language-not-supported" only after actually trying to use the
      // engine with that BCP-47 tag — that is the genuine signal, not a
      // property readback.
      if (event.error === "language-not-supported" && recognitionLang === "kn-IN") {
        setKannadaUnavailable(true);
        setLang("en-US");
        setErrorMessage("Kannada speech recognition isn't available in this browser — switched to English. Try Chrome or Edge with a Kannada language pack installed.");
        setState("idle");
        return;
      }
      const messages: Record<string, string> = {
        "no-speech": "No speech detected — try again and speak right after the mic activates.",
        "audio-capture": "No microphone found. Check your input device and permissions.",
        "not-allowed": "Microphone access was denied. Allow microphone permission for this site and retry.",
        network: "Speech recognition needs a network connection — check your connection and retry.",
        aborted: "",
      };
      const msg = messages[event.error] ?? `Speech recognition error: ${event.error}`;
      if (msg) setErrorMessage(msg);
      setState(event.error === "aborted" ? "idle" : "error");
    };

    recognition.onend = () => {
      if (finalTranscriptRef.current) {
        const text = finalTranscriptRef.current;
        finalTranscriptRef.current = "";
        handleQuery(text);
      } else {
        setState((prev) => (prev === "listening" ? "idle" : prev));
      }
    };

    return recognition;
  };

  const startListening = () => {
    if (!supported) return;
    setTranscript("");
    setResponse("");
    setEngine(null);
    setErrorMessage(null);
    finalTranscriptRef.current = "";

    const recognition = buildRecognition(lang);
    recognitionRef.current = recognition;
    recognition?.start();
  };

  const stopListening = () => {
    recognitionRef.current?.stop();
  };

  const handleQuery = async (question: string) => {
    setState("thinking");

    try {
      // Same session-tracked chat API the text Chat page uses, so a voice
      // conversation keeps the same active-case context across turns instead
      // of restarting a session every question.
      const res = await chatAPI.ask(CASE_ID, question, sessionId);
      setSessionId(res.data.session_id);
      setEngine(res.data.engine);
      setResponse(res.data.response);
      setState("speaking");

      if (synthRef.current) {
        const utterance = new SpeechSynthesisUtterance(
          res.data.response.replace(/\*\*/g, "").replace(/\n/g, " ")
        );
        utterance.lang = lang;
        utterance.onend = () => setState("idle");
        utterance.onerror = () => setState("idle");
        synthRef.current.speak(utterance);
      } else {
        setState("idle");
      }
    } catch (error) {
      console.error("Query failed", error);
      setErrorMessage("Couldn't reach the assistant — check your connection and try again.");
      setState("error");
    }
  };

  const toggleLang = () => {
    if (state !== "idle") return;
    setLang((prev) => (prev === "kn-IN" ? "en-US" : "kn-IN"));
    setKannadaUnavailable(false);
    setErrorMessage(null);
  };

  const getStateIcon = () => {
    switch (state) {
      case "idle":
        return "🎤";
      case "listening":
        return "👂";
      case "transcribing":
        return "✍️";
      case "thinking":
        return "🤔";
      case "speaking":
        return "🔊";
      case "error":
        return "⚠️";
      default:
        return "🎤";
    }
  };

  const getStateLabel = () => {
    switch (state) {
      case "idle":
        return "Ready to listen";
      case "listening":
        return "Listening...";
      case "transcribing":
        return "Transcribing...";
      case "thinking":
        return "Analyzing question...";
      case "speaking":
        return "Speaking response...";
      case "error":
        return "Something went wrong";
      default:
        return "";
    }
  };

  if (!supported) {
    return (
      <div className="space-y-6">
        <h1 className="text-3xl font-bold text-slate-100">{t("voice.title")}</h1>
        <div className="rounded-lg border border-yellow-700 bg-yellow-900 bg-opacity-30 p-4">
          <p className="text-sm text-yellow-200">
            This browser doesn't support the Web Speech API. Try Chrome or Edge, or use the text chat instead.
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-3xl font-bold text-slate-100">{t("voice.title")}</h1>
        <button
          onClick={toggleLang}
          disabled={state !== "idle"}
          className="rounded-lg border border-slate-700 bg-slate-800 px-4 py-2 text-sm font-medium text-slate-200 hover:bg-slate-700 disabled:opacity-40"
        >
          {lang === "kn-IN" ? "ಕನ್ನಡ (Kannada)" : "English"} · switch
        </button>
      </div>

      {kannadaUnavailable && (
        <div className="rounded-lg border border-yellow-700 bg-yellow-900 bg-opacity-30 p-4">
          <p className="text-sm text-yellow-200">⚠️ {errorMessage}</p>
        </div>
      )}

      {!kannadaUnavailable && errorMessage && (
        <div className="rounded-lg border border-red-700 bg-red-900 bg-opacity-30 p-4">
          <p className="text-sm text-red-200">⚠️ {errorMessage}</p>
        </div>
      )}

      <div className="flex flex-col items-center justify-center rounded-lg border border-slate-700 bg-slate-800 p-12">
        <motion.div
          animate={{
            scale: state === "listening" ? [1, 1.2, 1] : 1,
            opacity: state === "idle" ? 0.7 : 1,
          }}
          transition={{ duration: 0.8, repeat: state === "listening" ? Infinity : 0 }}
          className="mb-6 text-8xl"
        >
          {getStateIcon()}
        </motion.div>

        <p className="text-2xl font-semibold text-slate-100">{getStateLabel()}</p>

        {transcript && (
          <div className="mt-6 max-w-2xl rounded bg-slate-700 p-4">
            <p className="text-sm text-slate-400">You said:</p>
            <p className="mt-2 text-slate-100">{transcript}</p>
          </div>
        )}

        {response && (
          <div className="mt-6 max-w-2xl rounded bg-slate-700 p-4">
            <p className="text-sm text-slate-400">Response:</p>
            <p className="mt-2 whitespace-pre-wrap text-sm text-slate-100">{response}</p>
            {engine && (
              <p className="mt-2 text-[10px] uppercase tracking-wide text-slate-500">via {engine}</p>
            )}
          </div>
        )}

        {state === "listening" ? (
          <button
            onClick={stopListening}
            className="mt-8 rounded-lg bg-red-600 px-8 py-4 font-medium text-white hover:bg-red-700"
          >
            Stop
          </button>
        ) : (
          <button
            onClick={startListening}
            disabled={state === "thinking" || state === "speaking"}
            className="mt-8 rounded-lg bg-blue-600 px-8 py-4 font-medium text-white hover:bg-blue-700 disabled:opacity-50"
          >
            {state === "idle" || state === "error" ? "Start Listening" : "Processing..."}
          </button>
        )}
      </div>

      <div className="text-sm text-slate-400">
        <p>Try asking:</p>
        <ul className="mt-2 space-y-1">
          <li>• "Why is Ravi a suspect?"</li>
          <li>• "What are the weak assumptions?"</li>
          <li>• "What's the case health?"</li>
          <li>• "ಈ ಪ್ರಕರಣದ ಆರೋಗ್ಯ ಏನು" (Kannada)</li>
        </ul>
      </div>
    </div>
  );
}
