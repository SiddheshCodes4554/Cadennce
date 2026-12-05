import React from "react";
import { Monitor, Layers, MousePointerClick } from "lucide-react";
import { useSettingsStore } from "@/stores/settingsStore";
import { usePlayerStore } from "@/stores/playerStore";
import { getActiveLineIndex } from "@/engines/lyrics/timeline";
import type { LyricAlignment, OverlayPositionPreset } from "@/types";

const POSITION_CLASSES: Record<OverlayPositionPreset, string> = {
  "bottom-center": "bottom-11 left-1/2 -translate-x-1/2",
  "top-center": "top-6 left-1/2 -translate-x-1/2",
  "bottom-left": "bottom-11 left-6",
  "bottom-right": "bottom-11 right-6",
};

const MONITORS = [
  { id: "display-1", label: "Display 1 · 2560 × 1440 (Primary)" },
  { id: "display-2", label: "Display 2 · 1920 × 1080" },
];

export const OverlaySettingsPage: React.FC = () => {
  const overlay = useSettingsStore((s) => s.overlay);
  const setOverlay = useSettingsStore((s) => s.setOverlay);
  const lyrics = usePlayerStore((s) => s.lyrics);
  const positionMs = usePlayerStore((s) => s.positionMs);
  const track = usePlayerStore((s) => s.track);

  const activeIdx = lyrics ? getActiveLineIndex(lyrics.lines, positionMs) : -1;
  const activeLine = lyrics && activeIdx >= 0 ? lyrics.lines[activeIdx] : undefined;
  const nextLine = lyrics && activeIdx >= 0 ? lyrics.lines[activeIdx + 1] : undefined;

  return (
    <div className="h-full overflow-y-auto px-8 lg:px-12 pt-8 pb-28">
      <div className="max-w-6xl mx-auto space-y-8">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <h1 className="text-2xl font-display font-bold tracking-tight text-white">
              Desktop Overlay
            </h1>
            <p className="text-sm text-zinc-400 mt-1">
              Preview how transparent synchronized lyrics float over your Windows desktop.
            </p>
          </div>
          <span className="px-3 py-1 rounded-full text-[11px] font-medium glass-pill text-zinc-300">
            Native Win32 Window · Milestone 3
          </span>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          {/* Realistic Windows Desktop Preview */}
          <div className="lg:col-span-7 space-y-3">
            <div className="relative aspect-[16/10] w-full rounded-2xl overflow-hidden border border-white/[0.12] shadow-2xl bg-[#0d111a]">
              {/* Simulated scenic dark desktop wallpaper */}
              <div
                className="absolute inset-0 opacity-75"
                style={{
                  background:
                    "radial-gradient(circle at 20% 25%, rgba(56,189,248,0.22), transparent 45%), radial-gradient(circle at 80% 70%, rgba(245,158,11,0.2), transparent 50%), linear-gradient(160deg, #090d16 0%, #111827 55%, #09090b 100%)",
                }}
              />

              {/* Simulated background app window */}
              <div className="absolute top-8 left-8 w-56 h-36 rounded-xl border border-white/[0.08] bg-zinc-950/60 backdrop-blur-md p-3 space-y-2 opacity-60">
                <div className="flex gap-1.5">
                  <span className="w-2 h-2 rounded-full bg-white/20" />
                  <span className="w-2 h-2 rounded-full bg-white/20" />
                  <span className="w-2 h-2 rounded-full bg-white/20" />
                </div>
                <div className="h-2 w-2/3 rounded bg-white/10" />
                <div className="h-2 w-1/2 rounded bg-white/10" />
              </div>

              {/* Live Overlay Preview */}
              {overlay.enabled && (
                <div
                  style={{
                    opacity: overlay.opacity,
                    width: `${Math.min(88, Math.round((overlay.width / 960) * 100))}%`,
                    textAlign: overlay.alignment,
                  }}
                  className={`absolute transition-all duration-300 px-5 py-3.5 rounded-2xl ${
                    POSITION_CLASSES[overlay.positionPreset]
                  } ${
                    overlay.blurBackground
                      ? "bg-black/45 backdrop-blur-xl border border-white/[0.12] shadow-2xl"
                      : ""
                  }`}
                >
                  <p
                    className="font-display font-semibold text-white leading-snug"
                    style={{
                      fontSize: `${Math.max(13, Math.round(overlay.fontSizePx * 0.62))}px`,
                      textShadow: !overlay.blurBackground
                        ? "0 2px 12px rgba(0,0,0,0.85)"
                        : "none",
                    }}
                  >
                    {activeLine?.text ?? track.title}
                  </p>
                  {nextLine && (
                    <p className="text-[11px] text-zinc-400 mt-1 truncate">
                      {nextLine.text}
                    </p>
                  )}
                </div>
              )}

              {/* Simulated Windows 11 Taskbar */}
              <div className="absolute bottom-0 inset-x-0 h-8 bg-zinc-950/80 backdrop-blur-xl border-t border-white/[0.08] flex items-center justify-center gap-2.5 px-4">
                <span className="w-3.5 h-3.5 rounded-sm bg-sky-400/70" />
                <span className="w-3.5 h-3.5 rounded-sm bg-white/20" />
                <span className="w-3.5 h-3.5 rounded-sm bg-amber-400/70" />
                <span className="w-3.5 h-3.5 rounded-sm bg-white/20" />
              </div>
            </div>
            <p className="text-[11px] text-zinc-500">
              Preview updates live with your current sample track lyrics and overlay geometry.
            </p>
          </div>

          {/* Controls */}
          <div className="lg:col-span-5 glass-surface rounded-2xl p-5 space-y-5">
            <div className="space-y-3.5">
              <ToggleOption
                icon={<Monitor className="w-4 h-4 text-amber-400" />}
                label="Enable Overlay"
                checked={overlay.enabled}
                onChange={(enabled) => setOverlay({ enabled })}
              />
              <ToggleOption
                icon={<Layers className="w-4 h-4 text-zinc-400" />}
                label="Always on Top"
                checked={overlay.alwaysOnTop}
                onChange={(alwaysOnTop) => setOverlay({ alwaysOnTop })}
              />
              <ToggleOption
                icon={<MousePointerClick className="w-4 h-4 text-zinc-400" />}
                label="Click-Through Mode"
                checked={overlay.clickThrough}
                onChange={(clickThrough) => setOverlay({ clickThrough })}
              />
              <ToggleOption
                icon={<Layers className="w-4 h-4 text-zinc-400" />}
                label="Frosted Glass Backing"
                checked={overlay.blurBackground}
                onChange={(blurBackground) => setOverlay({ blurBackground })}
              />
            </div>

            <div className="border-t border-white/[0.07] pt-4 space-y-3">
              <div className="space-y-1.5">
                <span className="text-[11px] text-zinc-400">Position</span>
                <div className="grid grid-cols-2 gap-1.5">
                  {(
                    [
                      { id: "bottom-center", label: "Bottom Center" },
                      { id: "top-center", label: "Top Center" },
                      { id: "bottom-left", label: "Bottom Left" },
                      { id: "bottom-right", label: "Bottom Right" },
                    ] as { id: OverlayPositionPreset; label: string }[]
                  ).map((pos) => (
                    <button
                      key={pos.id}
                      type="button"
                      onClick={() => setOverlay({ positionPreset: pos.id })}
                      className={`py-1.5 px-2.5 rounded-lg text-[11px] font-medium transition-colors cursor-pointer ${
                        overlay.positionPreset === pos.id
                          ? "bg-white/[0.14] text-white"
                          : "bg-white/[0.04] text-zinc-400 hover:text-zinc-200"
                      }`}
                    >
                      {pos.label}
                    </button>
                  ))}
                </div>
              </div>

              <div className="space-y-1.5">
                <span className="text-[11px] text-zinc-400">Alignment</span>
                <div className="grid grid-cols-3 gap-1.5">
                  {(["left", "center", "right"] as LyricAlignment[]).map((al) => (
                    <button
                      key={al}
                      type="button"
                      onClick={() => setOverlay({ alignment: al })}
                      className={`py-1.5 rounded-lg text-[11px] capitalize font-medium transition-colors cursor-pointer ${
                        overlay.alignment === al
                          ? "bg-white/[0.14] text-white"
                          : "bg-white/[0.04] text-zinc-400 hover:text-zinc-200"
                      }`}
                    >
                      {al}
                    </button>
                  ))}
                </div>
              </div>

              <div className="space-y-1.5">
                <span className="text-[11px] text-zinc-400">Target Monitor</span>
                <select
                  value={overlay.monitorId}
                  onChange={(e) => setOverlay({ monitorId: e.target.value })}
                  className="w-full rounded-lg bg-zinc-900 border border-white/10 px-3 py-1.5 text-xs text-zinc-200 outline-none"
                >
                  {MONITORS.map((m) => (
                    <option key={m.id} value={m.id}>
                      {m.label}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="border-t border-white/[0.07] pt-4 space-y-3">
              <OverlaySlider
                label="Opacity"
                valueText={`${Math.round(overlay.opacity * 100)}%`}
                min={0.3}
                max={1}
                step={0.02}
                value={overlay.opacity}
                onChange={(opacity) => setOverlay({ opacity })}
              />
              <OverlaySlider
                label="Width"
                valueText={`${overlay.width}px`}
                min={420}
                max={960}
                step={20}
                value={overlay.width}
                onChange={(width) => setOverlay({ width })}
              />
              <OverlaySlider
                label="Font Size"
                valueText={`${overlay.fontSizePx}px`}
                min={18}
                max={42}
                step={1}
                value={overlay.fontSizePx}
                onChange={(fontSizePx) => setOverlay({ fontSizePx })}
              />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

const ToggleOption: React.FC<{
  icon: React.ReactNode;
  label: string;
  checked: boolean;
  onChange: (v: boolean) => void;
}> = ({ icon, label, checked, onChange }) => (
  <div className="flex items-center justify-between">
    <span className="flex items-center gap-2.5 text-xs font-medium text-zinc-200">
      {icon}
      {label}
    </span>
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      onClick={() => onChange(!checked)}
      className={`w-10 h-5.5 rounded-full transition-colors p-0.5 cursor-pointer ${
        checked ? "bg-amber-400" : "bg-white/10"
      }`}
    >
      <div
        className={`w-4.5 h-4.5 rounded-full bg-zinc-950 transition-transform ${
          checked ? "translate-x-4.5" : "translate-x-0"
        }`}
      />
    </button>
  </div>
);

const OverlaySlider: React.FC<{
  label: string;
  valueText: string;
  min: number;
  max: number;
  step: number;
  value: number;
  onChange: (v: number) => void;
}> = ({ label, valueText, min, max, step, value, onChange }) => (
  <label className="block space-y-1">
    <div className="flex justify-between text-[11px]">
      <span className="text-zinc-400">{label}</span>
      <span className="font-mono-time text-zinc-200">{valueText}</span>
    </div>
    <input
      type="range"
      min={min}
      max={max}
      step={step}
      value={value}
      onChange={(e) => onChange(Number(e.target.value))}
      className="cadennce-slider w-full cursor-pointer"
    />
  </label>
);
