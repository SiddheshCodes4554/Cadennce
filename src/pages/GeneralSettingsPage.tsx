import React from "react";
import { useSettingsStore } from "@/stores/settingsStore";

export const GeneralSettingsPage: React.FC = () => {
  const general = useSettingsStore((s) => s.general);
  const setGeneral = useSettingsStore((s) => s.setGeneral);

  return (
    <div className="h-full overflow-y-auto px-8 lg:px-12 pt-8 pb-28">
      <div className="max-w-3xl mx-auto space-y-8">
        <div>
          <h1 className="text-2xl font-display font-bold tracking-tight text-white">
            Settings
          </h1>
          <p className="text-sm text-zinc-400 mt-1">
            Desktop lifecycle, media session source, and lyrics provider configuration.
          </p>
        </div>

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

          <div className="p-5 grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
            <div>
              <p className="text-zinc-500 uppercase tracking-wider text-[10px]">
                Music Source
              </p>
              <p className="text-zinc-200 font-medium mt-1">
                Development Sample Simulator
              </p>
              <p className="text-zinc-500 mt-0.5">
                Windows GSMTC integration arrives in Milestone 4.
              </p>
            </div>
            <div>
              <p className="text-zinc-500 uppercase tracking-wider text-[10px]">
                Lyrics Provider
              </p>
              <p className="text-zinc-200 font-medium mt-1">
                LRCLIB (Modular Provider)
              </p>
              <p className="text-zinc-500 mt-0.5">
                Local SQLite caching arrives in Milestone 4.
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
