import { useEffect, useState } from "react";
import { motion } from "framer-motion";
import { casesAPI } from "../api/client";

const CASE_ID = 1;

interface SearchResult {
  type: string;
  id: number;
  title: string;
  description: string;
  detail: string;
}

export function EvidenceSearch() {
  const [query, setQuery] = useState("");
  const [results, setResults] = useState<SearchResult[]>([]);
  const [loading, setLoading] = useState(false);
  const [searched, setSearched] = useState(false);

  const handleSearch = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!query.trim()) return;

    setLoading(true);
    setSearched(true);

    try {
      const res = await casesAPI.search(CASE_ID, query);
      setResults(res.data.results);
    } catch (error) {
      console.error("Search failed", error);
    } finally {
      setLoading(false);
    }
  };

  const getTypeColor = (type: string) => {
    switch (type) {
      case "evidence":
        return "bg-blue-900 text-blue-200";
      case "document":
        return "bg-green-900 text-green-200";
      case "timeline":
        return "bg-purple-900 text-purple-200";
      case "claim":
        return "bg-yellow-900 text-yellow-200";
      default:
        return "bg-slate-700 text-slate-300";
    }
  };

  return (
    <div className="space-y-6">
      <h1 className="text-3xl font-bold text-slate-100">Evidence Search</h1>

      <form onSubmit={handleSearch} className="flex gap-3">
        <input
          type="text"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Search evidence, documents, timeline... (e.g., 'rope', 'tower', 'witness')"
          className="flex-1 rounded-lg border border-slate-700 bg-slate-800 px-4 py-3 text-slate-100 placeholder-slate-500 focus:border-blue-500 focus:outline-none"
        />
        <button
          type="submit"
          disabled={loading}
          className="rounded-lg bg-blue-600 px-6 py-3 font-medium text-white hover:bg-blue-700 disabled:opacity-50"
        >
          {loading ? "Searching..." : "Search"}
        </button>
      </form>

      {searched && (
        <div className="rounded-lg border border-slate-700 bg-slate-800 p-4">
          <p className="text-sm text-slate-400">
            {loading ? "Searching..." : `Found ${results.length} result${results.length !== 1 ? "s" : ""}`}
          </p>
        </div>
      )}

      {!loading && results.length > 0 && (
        <div className="space-y-3">
          {results.map((result, idx) => (
            <motion.div
              key={`${result.type}-${result.id}`}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: idx * 0.05 }}
              className="rounded-lg border border-slate-700 bg-slate-800 p-6 hover:border-slate-600"
            >
              <div className="flex items-start justify-between">
                <div className="flex-1">
                  <div className="flex items-center gap-2">
                    <span className={`rounded px-2 py-1 text-xs font-semibold ${getTypeColor(result.type)}`}>
                      {result.type}
                    </span>
                  </div>
                  <p className="mt-2 font-semibold text-slate-100">{result.title}</p>
                  <p className="mt-1 text-sm text-slate-300">{result.description}</p>
                  <p className="mt-2 text-xs text-slate-500">{result.detail}</p>
                </div>
              </div>
            </motion.div>
          ))}
        </div>
      )}

      {!loading && searched && results.length === 0 && (
        <div className="rounded-lg border border-slate-700 bg-slate-900 p-8 text-center">
          <p className="text-slate-400">No results found for "{query}"</p>
        </div>
      )}
    </div>
  );
}
