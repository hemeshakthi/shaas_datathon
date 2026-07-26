import { useState } from "react";
import { useTranslation } from "react-i18next";
import { useAuthStore } from "../../state/useAuthStore";
import { authAPI } from "../../api/client";

// Each role maps to a real seeded officer account (§10: role switching must
// re-authenticate as that officer, never just relabel the current session —
// the backend enforces permissions from the JWT's real role, so a client-side
// toggle would lie about what's actually authorized).
const DEMO_ACCOUNTS: Record<string, string> = {
  Inspector: "priya.nair",
  ACP: "acp",
  DCP: "dcp",
  SCRB: "scrb",
  Admin: "admin",
  Court: "court",
  Forensics: "forensics",
};

export function TopBar() {
  const { username, role, clearAuth, setAuth } = useAuthStore();
  const { t, i18n } = useTranslation();
  const [switching, setSwitching] = useState(false);
  const [error, setError] = useState("");

  const handleSwitch = async (nextRole: string) => {
    const demoUsername = DEMO_ACCOUNTS[nextRole];
    if (!demoUsername || demoUsername === username) return;
    setSwitching(true);
    setError("");
    try {
      const res = await authAPI.login(demoUsername, "demo123");
      const { access_token, role: grantedRole, username: grantedUser } = res.data;
      setAuth(access_token, grantedUser, grantedRole);
    } catch {
      setError(`Could not switch to ${nextRole} (demo account unavailable).`);
    } finally {
      setSwitching(false);
    }
  };

  return (
    <div className="flex items-center justify-between border-b border-slate-700 bg-slate-900 px-6 py-3">
      <div className="text-lg font-semibold text-slate-100">{t("app.title")}</div>
      <div className="flex items-center gap-6">
        <div className="flex items-center gap-2">
          <label className="text-sm text-slate-400">{t("topbar.role")}:</label>
          <select
            className="rounded bg-slate-800 px-2 py-1 text-sm text-slate-100 disabled:opacity-60"
            value={role || "Inspector"}
            disabled={switching}
            onChange={(e) => handleSwitch(e.target.value)}
            title={t("topbar.switchHint")}
          >
            {Object.keys(DEMO_ACCOUNTS).map((r) => (
              <option key={r} value={r}>
                {r}
              </option>
            ))}
          </select>
          {error && <span className="text-xs text-red-400">{error}</span>}
        </div>
        <div className="flex items-center gap-2">
          <label className="text-sm text-slate-400">{t("topbar.language")}:</label>
          <select
            className="rounded bg-slate-800 px-2 py-1 text-sm text-slate-100"
            value={i18n.language}
            onChange={(e) => i18n.changeLanguage(e.target.value)}
          >
            <option value="en">English</option>
            <option value="kn">ಕನ್ನಡ</option>
          </select>
        </div>
        <div className="flex items-center gap-2">
          <label className="text-sm text-slate-400">{t("topbar.mode")}:</label>
          <button className="rounded bg-slate-800 px-3 py-1 text-sm text-slate-100">
            🟢 {t("topbar.online")}
          </button>
        </div>
        <div className="h-6 border-l border-slate-700"></div>
        <div className="text-sm text-slate-300">{username}</div>
        <button
          onClick={clearAuth}
          className="text-sm text-slate-400 hover:text-slate-200"
        >
          {t("topbar.logout")}
        </button>
      </div>
    </div>
  );
}
