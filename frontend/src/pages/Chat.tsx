import { useState, useEffect, useRef } from "react";
import { motion } from "framer-motion";
import { useTranslation } from "react-i18next";
import jsPDF from "jspdf";
import { chatAPI } from "../api/client";

const CASE_ID = 1;

interface Message {
  id: string;
  type: "user" | "assistant";
  content: string;
  engine?: string;
}

export function Chat() {
  const { t } = useTranslation();
  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [sessionId, setSessionId] = useState<number | null>(null);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  const handleSendMessage = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!input.trim()) return;

    const userMessage: Message = {
      id: Date.now().toString(),
      type: "user",
      content: input,
    };

    setMessages((prev) => [...prev, userMessage]);
    setInput("");
    setLoading(true);

    try {
      // Passing sessionId keeps every turn in the same ChatSession so the
      // engine retains the active case/offender context across questions —
      // omitting it would silently start a brand-new session every message.
      const response = await chatAPI.ask(CASE_ID, input, sessionId);

      setSessionId(response.data.session_id);

      const assistantMessage: Message = {
        id: (Date.now() + 1).toString(),
        type: "assistant",
        content: response.data.response,
        engine: response.data.engine,
      };

      setMessages((prev) => [...prev, assistantMessage]);
    } catch (error) {
      console.error("Chat error:", error);
      const errorMessage: Message = {
        id: (Date.now() + 1).toString(),
        type: "assistant",
        content: "Sorry, I couldn't process that question. Try asking about the claims or case health.",
      };
      setMessages((prev) => [...prev, errorMessage]);
    } finally {
      setLoading(false);
    }
  };

  const handleNewConversation = () => {
    setMessages([]);
    setSessionId(null);
  };

  const handleExportPdf = () => {
    if (messages.length === 0) return;

    const doc = new jsPDF({ unit: "pt", format: "a4" });
    const pageWidth = doc.internal.pageSize.getWidth();
    const margin = 48;
    const maxWidth = pageWidth - margin * 2;
    let y = margin;

    const ensureSpace = (lines: number, lineHeight: number) => {
      const pageHeight = doc.internal.pageSize.getHeight();
      if (y + lines * lineHeight > pageHeight - margin) {
        doc.addPage();
        y = margin;
      }
    };

    doc.setFontSize(16);
    doc.setFont("helvetica", "bold");
    doc.text("IKE — Conversation History", margin, y);
    y += 22;

    doc.setFontSize(9);
    doc.setFont("helvetica", "normal");
    doc.setTextColor(100);
    doc.text(`Session #${sessionId ?? "-"} · Exported ${new Date().toLocaleString()}`, margin, y);
    y += 24;
    doc.setTextColor(20);

    for (const msg of messages) {
      const label = msg.type === "user" ? "Officer" : "IKE Assistant";
      doc.setFont("helvetica", "bold");
      doc.setFontSize(10);
      ensureSpace(1, 14);
      doc.text(label, margin, y);
      y += 14;

      doc.setFont("helvetica", "normal");
      doc.setFontSize(10);
      const wrapped = doc.splitTextToSize(msg.content.replace(/\*\*/g, ""), maxWidth);
      ensureSpace(wrapped.length, 13);
      doc.text(wrapped, margin, y);
      y += wrapped.length * 13 + 12;
    }

    doc.save(`ike-conversation-session-${sessionId ?? "draft"}.pdf`);
  };

  return (
    <div className="flex h-full flex-col">
      <div className="mb-6 flex items-center justify-between">
        <h1 className="text-3xl font-bold text-slate-100">{t("chat.title")}</h1>
        <div className="flex gap-3">
          <button
            onClick={handleExportPdf}
            disabled={messages.length === 0}
            className="rounded-lg border border-slate-700 bg-slate-800 px-4 py-2 text-sm font-medium text-slate-200 hover:bg-slate-700 disabled:opacity-40"
          >
            {t("chat.exportPdf")}
          </button>
          <button
            onClick={handleNewConversation}
            disabled={messages.length === 0}
            className="rounded-lg border border-slate-700 bg-slate-800 px-4 py-2 text-sm font-medium text-slate-200 hover:bg-slate-700 disabled:opacity-40"
          >
            {t("chat.newConversation")}
          </button>
        </div>
      </div>

      <div className="flex-1 space-y-4 overflow-y-auto rounded-lg border border-slate-700 bg-slate-900 p-6">
        {messages.length === 0 && (
          <div className="flex items-center justify-center py-12 text-slate-400">
            <p>{t("chat.emptyHint")}</p>
          </div>
        )}

        {messages.map((msg) => (
          <motion.div
            key={msg.id}
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            className={`flex ${msg.type === "user" ? "justify-end" : "justify-start"}`}
          >
            <div
              className={`max-w-xl rounded-lg px-4 py-3 ${
                msg.type === "user"
                  ? "bg-blue-600 text-white"
                  : "border border-slate-700 bg-slate-800 text-slate-100"
              }`}
            >
              <p className="whitespace-pre-wrap text-sm">{msg.content}</p>
              {msg.engine && (
                <p className="mt-2 text-[10px] uppercase tracking-wide text-slate-500">
                  via {msg.engine}
                </p>
              )}
            </div>
          </motion.div>
        ))}

        {loading && (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="flex justify-start">
            <div className="rounded-lg border border-slate-700 bg-slate-800 px-4 py-3">
              <div className="flex items-center gap-2">
                <div className="h-2 w-2 animate-bounce rounded-full bg-slate-400" />
                <div className="h-2 w-2 animate-bounce rounded-full bg-slate-400" style={{ animationDelay: "0.2s" }} />
                <div className="h-2 w-2 animate-bounce rounded-full bg-slate-400" style={{ animationDelay: "0.4s" }} />
              </div>
            </div>
          </motion.div>
        )}

        <div ref={messagesEndRef} />
      </div>

      <form onSubmit={handleSendMessage} className="mt-6 flex gap-3">
        <input
          type="text"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder={t("chat.placeholder")}
          disabled={loading}
          className="flex-1 rounded-lg border border-slate-700 bg-slate-800 px-4 py-3 text-slate-100 placeholder-slate-500 focus:border-blue-500 focus:outline-none"
        />
        <button
          type="submit"
          disabled={loading || !input.trim()}
          className="rounded-lg bg-blue-600 px-6 py-3 font-medium text-white hover:bg-blue-700 disabled:opacity-50"
        >
          {t("chat.send")}
        </button>
      </form>
    </div>
  );
}
