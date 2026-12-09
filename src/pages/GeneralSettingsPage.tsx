import React from "react";
import { useSettingsStore } from "@/stores/settingsStore";
import { usePlayerStore } from "@/stores/playerStore";
import type {
  InstrumentalBehavior,
  LanguageDisplayMode,
  MusicProviderMode,
} from "@/types";

export const GeneralSettingsPage: React.FC = () => {
  const general = useSettingsStore((s) => s.general);
  const setGeneral = useSettingsStore((s) => s.setGeneral);

  const providerMode = usePlayerStore((s) => s.providerMode);
  const setProviderMode = usePlayerStore((s) => s.setProviderMode);
  const connectionStatus = usePlayerStore((s) => s.connectionStatus);
  const connectionReason = usePlayerStore((s) => s.connectionReason);
  const sessions = usePlayerStore((s) => s.sessions);
  const preferredAppId = usePlayerStore((s) => s.preferredAppId);
  const setPreferredAppId = usePlayerStore((s) => s.setPreferredAppId);

  return (
    <div className="h-full overflow-y-auto px-8 lg:px-12 pt-8 pb-32">
      <div className="max-w-3xl mx-auto space-y-8">
        <div>
          <p className="text-[11px] font-mono-time uppercase tracking-[0.18em] text-[var(--cad-muted)]">
            System &amp; Providers
          </p>
          <h1 className="text-3xl font-editorial tracking-tight text-[var(--cad-text)] mt-1">
            Settings
          </h1>
          <p className="text-sm text-[var(--cad-muted)] mt-1">
            Music provider selection, Windows GSMTC session preferences, bilingual display, and instrumental detection.
          </p>
        </div>

        {/* Music Provider Selection */}
        <div className="glass-surface rounded-2xl p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <p className="text-sm font-medium text-zinc-100">Music Source</p>
              <p className="text-xs text-zinc-400 mt-0.5">
                Switch between live Windows GSMTC media sessions and the built-in simulator.
              </p>
            </div>
            <div className="flex items-center gap-1 p-1 rounded-full bg-white/[0.04] border border-white/[0.08]">
              {(
                [
                  { id: "windows", label: "Windows Media" },
                  { id: "simulator", label: "Dev Simulator" },
                ] as { id: MusicProviderMode; label: string }[]
              ).map((m) => (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => setProviderMode(m.id)}
                  className={`px-3 py-1 rounded-full text-xs font-medium transition-colors cursor-pointer ${
                    providerMode === m.id
                      ? "bg-white text-zinc-950 font-semibold"
                      : "text-zinc-400 hover:text-white"
                  }`}
                >
                  {m.label}
                </button>
              ))}
            </div>
          </div>

          {providerMode === "windows" && (
            <div className="pt-3 border-t border-white/[0.06] space-y-3 text-xs">
              <div className="flex items-center justify-between">
                <span className="text-zinc-400">Session Status</span>
                <span
                  className={`font-mono-time px-2 py-0.5 rounded-full text-[10px] uppercase ${
                    connectionStatus === "connected"
                      ? "bg-emerald-500/15 text-emerald-300"
                      : connectionStatus === "no-session"
                      ? "bg-amber-500/15 text-amber-300"
                      : "bg-zinc-500/20 text-zinc-300"
                  }`}
                >
                  {connectionStatus}
                </span>
              </div>
              {connectionReason && (
                <p className="text-zinc-400 leading-relaxed">{connectionReason}</p>
              )}
              {sessions.length > 0 && (
                <div className="space-y-1.5">
                  <span className="text-zinc-400">Preferred Music App</span>
                  <select
                    value={preferredAppId ?? ""}
                    onChange={(e) =>
                      void setPreferredAppId(e.target.value || null)
                    }
                    className="w-full rounded-lg bg-zinc-900 border border-white/10 px-3 py-1.5 text-xs text-zinc-200 outline-none"
                  >
                    <option value="">Auto-select active playing session</option>
                    {sessions.map((s) => (
                      <option key={s.appId} value={s.appId}>
                        {s.displayName} ({s.status})
                      </option>
                    ))}
                  </select>
                </div>
              )}
            </div>
          )}
        </div>

        {/* Desktop Lifecycle */}
        <div className="glass-surface rounded-2xl divide-y divide-white/[0.06]">
          <div className="p-5 flex items-center justify-between gap-4">
            <div>
              <p className="text-sm font-medium text-zinc-100">
                Minimize to System Tray
              </p>
              <p className="text-xs text-zinc-400 mt-0.5">
                Keep Cadennce running quietly in the background when the main window is closed.
              </p>
            </div>
            <button
              type="button"
              role="switch"
              aria-checked={general.minimizeToTray}
              onClick={() =>
                setGeneral({ minimizeToTray: !general.minimizeToTray })
              }
              className={`w-10 h-5.5 rounded-full transition-colors p-0.5 cursor-pointer shrink-0 ${
                general.minimizeToTray ? "bg-amber-400" : "bg-white/10"
              }`}
            >
              <div
                className={`w-4.5 h-4.5 rounded-full bg-zinc-950 transition-transform ${
                  general.minimizeToTray ? "translate-x-4.5" : "translate-x-0"
                }`}
              />
            </button>
          </div>

          <div className="p-5 flex items-center justify-between gap-4">
            <div>
              <p className="text-sm font-medium text-zinc-100">
                Launch on Windows Startup
              </p>
              <p className="text-xs text-zinc-400 mt-0.5">
                Start Cadennce automatically when you sign in to Windows.
              </p>
            </div>
            <button
              type="button"
              role="switch"
              aria-checked={general.launchOnStartup}
              onClick={() =>
                setGeneral({ launchOnStartup: !general.launchOnStartup })
              }
              className={`w-10 h-5.5 rounded-full transition-colors p-0.5 cursor-pointer shrink-0 ${
                general.launchOnStartup ? "bg-amber-400" : "bg-white/10"
              }`}
            >
              <div
                className={`w-4.5 h-4.5 rounded-full bg-zinc-950 transition-transform ${
                  general.launchOnStartup ? "translate-x-4.5" : "translate-x-0"
                }`}
              />
            </button>
          </div>

          <div className="p-5 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <p className="text-sm font-medium text-zinc-100">
                  Bilingual &amp; Translation Display
                </p>
                <p className="text-xs text-zinc-400 mt-0.5">
                  Choose how provided translations appear. Use Translate to English during playback to send lyric text to Google Translate when needed.
                </p>
              </div>
              <select
                value={general.languageMode}
                onChange={(e) =>
                  setGeneral({
                    languageMode: e.target.value as LanguageDisplayMode,
                  })
                }
                className="rounded-lg bg-zinc-900 border border-white/10 px-3 py-1.5 text-xs text-zinc-200 outline-none"
              >
                <option value="bilingual">Bilingual (Both)</option>
                <option value="original">Original Only</option>
                <option value="translation">Translation Only</option>
              </select>
            </div>

            <div className="pt-3 border-t border-white/[0.06] space-y-3">
              <div className="flex items-center justify-between gap-4">
                <div>
                  <p className="text-sm font-medium text-zinc-100">
                    Instrumental Section Detection
                  </p>
                  <p className="text-xs text-zinc-400 mt-0.5">
                    Detect instrumental intros, breaks, and outros so stale lyrics don&apos;t linger.
                  </p>
                </div>
                <button
                  type="button"
                  role="switch"
                  aria-checked={general.instrumental.enabled}
                  onClick={() =>
                    setGeneral({
                      instrumental: {
                        ...general.instrumental,
                        enabled: !general.instrumental.enabled,
                      },
                    })
                  }
                  className={`w-10 h-5.5 rounded-full transition-colors p-0.5 cursor-pointer shrink-0 ${
                    general.instrumental.enabled ? "bg-amber-400" : "bg-white/10"
                  }`}
                >
                  <div
                    className={`w-4.5 h-4.5 rounded-full bg-zinc-950 transition-transform ${
                      general.instrumental.enabled
                        ? "translate-x-4.5"
                        : "translate-x-0"
                    }`}
                  />
                </button>
              </div>

              {general.instrumental.enabled && (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                  <div className="space-y-1">
                    <span className="text-zinc-400">During Instrumentals</span>
                    <select
                      value={general.instrumental.behavior}
                      onChange={(e) =>
                        setGeneral({
                          instrumental: {
                            ...general.instrumental,
                            behavior: e.target.value as InstrumentalBehavior,
                          },
                        })
                      }
                      className="w-full rounded-lg bg-zinc-900 border border-white/10 px-3 py-1.5 text-xs text-zinc-200 outline-none"
                    >
                      <option value="indicator">Show Instrumental Indicator</option>
                      <option value="hide">Hide Lyrics</option>
                      <option value="dim">Dim Previous Line</option>
                    </select>
                  </div>
                  <div className="space-y-1">
                    <div className="flex justify-between text-zinc-400">
                      <span>Break Threshold</span>
                      <span className="font-mono-time text-zinc-200">
                        {(general.instrumental.gapThresholdMs / 1000).toFixed(1)}s
                      </span>
                    </div>
                    <input
                      type="range"
                      min={3500}
                      max={10000}
                      step={500}
                      value={general.instrumental.gapThresholdMs}
                      onChange={(e) =>
                        setGeneral({
                          instrumental: {
                            ...general.instrumental,
                            gapThresholdMs: Number(e.target.value),
                          },
                        })
                      }
                      className="cadennce-slider w-full cursor-pointer mt-2"
                    />
                  </div>
                </div>
              )}
            </div>
          </div>

          <div className="p-5 text-xs">
            <p className="text-zinc-500 uppercase tracking-wider text-[10px]">
              Lyrics Provider &amp; Cache
            </p>
            <p className="text-zinc-200 font-medium mt-1">
              LRCLIB (https://lrclib.net) + Local Persistent Cache
            </p>
            <p className="text-zinc-500 mt-0.5">
              Strict title/artist/duration matching with SQLite persistence in native Tauri mode.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};
