import { useEffect } from "react";
import { ArrowDownToLine, RefreshCw, X } from "lucide-react";
import { version } from "../../../package.json";
import { supportsUpdates, useUpdates } from "@/stores/updateStore";
import { useNavigationStore } from "@/stores/navigationStore";
import { isLinuxDesktop } from "@/services/linuxDesktop";

export function UpdateNotice() {
  const { automatic, offer, status, check, dismissed, dismiss } = useUpdates();
  const activeRoute = useNavigationStore(s => s.activeRoute);
  const setRoute = useNavigationStore(s => s.setRoute);

  useEffect(() => {
    if (!automatic || !supportsUpdates) return;
    const first = setTimeout(check, 5000);
    const recurring = setInterval(check, 6 * 60 * 60 * 1000);
    return () => { clearTimeout(first); clearInterval(recurring); };
  }, [automatic, check]);

  if (!offer || status !== "available" || dismissed === offer.version ||
      activeRoute === "settings" || activeRoute === "immersive") return null;
  return <aside className="update-notice" aria-label="Update available">
    <button type="button" onClick={() => setRoute("settings")}>
      <ArrowDownToLine size={17} /> Cadennce {offer.version} available <strong>Review</strong>
    </button>
    <button type="button" aria-label="Remind me next launch" onClick={dismiss}><X size={16} /></button>
  </aside>;
}

export function UpdateSettings() {
  const { offer, status, automatic, setAutomatic, check, install } = useUpdates();
  if (!supportsUpdates) return null;
  const busy = status === "checking" || status === "installing";
  const messages = {
    idle: "Get new versions from GitHub Releases.",
    checking: "Checking GitHub Releases…",
    current: "You’re up to date.",
    available: `Version ${offer?.version} is ready · ${((offer?.size ?? 0) / 1048576).toFixed(1)} MB. ` +
      (isLinuxDesktop ? "Approve the system prompt to upgrade and restart." : "Cadennce will restart after installation."),
    installing: "Downloading and verifying the update. Keep Cadennce open until it restarts.",
    "check-error": "Couldn’t confirm the latest release. Check your connection or try again later.",
    "install-error": isLinuxDesktop ? "Update canceled or failed. Check package permissions and try again."
      : "Update failed. Check your connection and that the app folder is writable, then try again.",
  };
  return <section className="settings-section p-5" aria-label="Cadennce updates">
    <div className="flex flex-wrap items-center justify-between gap-4">
      <div>
        <h2 className="text-sm font-medium">App updates <span className="update-version">v{version}</span></h2>
        <p role="status" className="text-xs text-zinc-400 mt-1">{messages[status]}</p>
      </div>
      <button type="button" className="listening-action listening-action-primary"
        disabled={busy} onClick={status === "available" ? install : check}>
        {status === "available" ? <ArrowDownToLine size={16}/> : <RefreshCw size={15}/>}
        {status === "available" ? "Update and restart" : busy ? (status === "checking" ? "Checking…" : "Updating…") : "Check for updates"}
      </button>
    </div>
    <label className="mt-3 inline-flex items-center gap-2 text-xs cursor-pointer">
      <input type="checkbox" checked={automatic} onChange={e => setAutomatic(e.target.checked)} />
      Automatically check on launch and every six hours
    </label>
  </section>;
}
