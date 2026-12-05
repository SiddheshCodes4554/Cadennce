import React, { useEffect, useState } from "react";
import { Monitor, Layers, MousePointerClick, Keyboard } from "lucide-react";
import { useSettingsStore } from "@/stores/settingsStore";
import { usePlayerStore } from "@/stores/playerStore";
import { getActiveLineIndex } from "@/engines/lyrics/timeline";
import { ANIMATION_STYLE_META } from "@/components/lyrics/types";
import {
  fetchMonitors,
  fetchShortcutConfig,
} from "@/services/overlay/overlayBridge";
import type {
  LyricAlignment,
  LyricStyleId,
  MonitorInfo,
  OverlayNoSessionBehavior,
  OverlayPositionPreset,
  ShortcutConfig,
} from "@/types";

const POSITION_CLASSES: Record<OverlayPositionPreset, string> = {
  "bottom-center": "bottom-11 left-1/2 -translate-x-1/2",
  "top-center": "top-6 left-1/2 -translate-x-1/2",
  "bottom-left": "bottom-11 left-6",
  "bottom-right": "bottom-11 right-6",
  center: "top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2",
};

export const OverlaySettingsPage: React.FC = () => {
  const overlay = useSettingsStore((s) => s.overlay);
  const setOverlay = useSettingsStore((s) => s.setOverlay);
  const animationConfig = useSettingsStore((s) => s.animationConfig);
  const setStyle = useSettingsStore((s) => s.setStyle);

  const lyrics = usePlayerStore((s) => s.lyrics);
  const positionMs = usePlayerStore((s) => s.positionMs);
  const track = usePlayerStore((s) => s.track);

  const [monitors, setMonitors] = useState<MonitorInfo[]>([]);
  const [shortcuts, setShortcuts] = useState<ShortcutConfig | null>(null);

  useEffect(() => {
    void fetchMonitors().then(setMonitors);
    void fetchShortcutConfig().then(setShortcuts);
  }, []);

  const activeIdx = lyrics ? getActiveLineIndex(lyrics.lines, positionMs) : -1;
  const activeLine =
    lyrics && activeIdx >= 0 ? lyrics.lines[activeIdx] : undefined;
  const nextLine =
    lyrics && activeIdx >= 0 ? lyrics.lines[activeIdx + 1] : undefined;

  return (
    <div className="h-full overflow-y-auto px-8 lg:px-12 pt-8 pb-32">
      <div className="max-w-6xl mx-auto space-y-8">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="text-[11px] font-mono-time uppercase tracking-[0.18em] text-[var(--cad-muted)]">
              Windows Desktop
            </p>
            <h1 className="text-3xl font-editorial tracking-tight text-[var(--cad-text)] mt-1">
              Desktop Overlay
            </h1>
            <p className="text-sm text-[var(--cad-muted)] mt-1">
              Transparent, always-on-top Windows lyrics window with click-through and global shortcuts.
            </p>
          </div>
          <button
            type="button"
            onClick={() => setOverlay({ enabled: !overlay.enabled })}
            className={`px-4 py-2 rounded-full text-xs font-semibold transition-colors cursor-pointer ${
              overlay.enabled
                ? "bg-[var(--cad-accent)] text-[var(--cad-ink)]"
                : "glass-pill text-[var(--cad-text)]"
            }`}
          >
            {overlay.enabled ? "Overlay Active" : "Launch Overlay"}
          </button>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          {/* Realistic Windows Desktop Preview + Global Shortcuts */}
          <div className="lg:col-span-7 space-y-5">
            <div className="relative aspect-[16/10] w-full rounded-2xl overflow-hidden border border-white/[0.12] shadow-2xl bg-[#0d111a]">
              <div
                className="absolute inset-0 opacity-75"
                style={{
                  background:
                    "radial-gradient(circle at 20% 25%, rgba(56,189,248,0.22), transparent 45%), radial-gradient(circle at 80% 70%, rgba(245,158,11,0.2), transparent 50%), linear-gradient(160deg, #090d16 0%, #111827 55%, #09090b 100%)",
                }}
              />

              <div className="absolute top-8 left-8 w-56 h-36 rounded-xl border border-white/[0.08] bg-zinc-950/60 backdrop-blur-md p-3 space-y-2 opacity-60">
                <div className="flex gap-1.5">
                  <span className="w-2 h-2 rounded-full bg-white/20" />
                  <span className="w-2 h-2 rounded-full bg-white/20" />
                  <span className="w-2 h-2 rounded-full bg-white/20" />
                </div>
                <div className="h-2 w-2/3 rounded bg-white/10" />
                <div className="h-2 w-1/2 rounded bg-white/10" />
              </div>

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

              <div className="absolute bottom-0 inset-x-0 h-8 bg-zinc-950/80 backdrop-blur-xl border-t border-white/[0.08] flex items-center justify-center gap-2.5 px-4">
                <span className="w-3.5 h-3.5 rounded-sm bg-sky-400/70" />
                <span className="w-3.5 h-3.5 rounded-sm bg-white/20" />
                <span className="w-3.5 h-3.5 rounded-sm bg-amber-400/70" />
                <span className="w-3.5 h-3.5 rounded-sm bg-white/20" />
              </div>
            </div>

            {/* Global Shortcuts Card */}
            {shortcuts && (
              <div className="glass-surface rounded-2xl p-4 space-y-2.5">
                <div className="flex items-center gap-2 text-xs font-semibold text-zinc-200">
                  <Keyboard className="w-4 h-4 text-amber-400" />
                  Global Windows Shortcuts
                </div>
                <div className="grid grid-cols-2 gap-2.5 text-[11px]">
                  <ShortcutRow label="Toggle Overlay" keys={shortcuts.toggleOverlay} />
                  <ShortcutRow label="Toggle Click-Through" keys={shortcuts.toggleClickThrough} />
                  <ShortcutRow label="Next Animation Style" keys={shortcuts.nextStyle} />
                  <ShortcutRow label="Toggle Hover Controls" keys={shortcuts.toggleControls} />
                </div>
              </div>
            )}
          </div>

          {/* Controls */}
          <div className="lg:col-span-5 glass-surface rounded-2xl p-5 space-y-5">
            <div className="space-y-3.5">
              <ToggleOption
                icon={<Monitor className="w-4 h-4 text-amber-400" />}
                label="Enable Desktop Overlay"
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
              <ToggleOption
                icon={<Layers className="w-4 h-4 text-zinc-400" />}
                label="Auto-Hide When Paused"
                checked={overlay.autoHideWhenPaused}
                onChange={(autoHideWhenPaused) =>
                  setOverlay({ autoHideWhenPaused })
                }
              />
            </div>

            <div className="border-t border-white/[0.07] pt-4 space-y-3">
              <div className="space-y-1.5">
                <span className="text-[11px] text-zinc-400">Animation Style</span>
                <select
                  value={animationConfig.style}
                  onChange={(e) => setStyle(e.target.value as LyricStyleId)}
                  className="w-full rounded-lg bg-zinc-900 border border-white/10 px-3 py-1.5 text-xs text-zinc-200 outline-none"
                >
                  {ANIMATION_STYLE_META.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.code} · {s.name}
                    </option>
                  ))}
                </select>
              </div>

              <div className="space-y-1.5">
                <span className="text-[11px] text-zinc-400">Position Preset</span>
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
                  <option value="primary">Primary Monitor (Auto)</option>
                  {monitors.map((m) => (
                    <option key={m.id} value={m.id}>
                      {m.name} ({m.width}×{m.height})
                    </option>
                  ))}
                </select>
              </div>

              <div className="space-y-1.5">
                <span className="text-[11px] text-zinc-400">When No Music Session</span>
                <select
                  value={overlay.noSessionBehavior}
                  onChange={(e) =>
                    setOverlay({
                      noSessionBehavior: e.target.value as OverlayNoSessionBehavior,
                    })
                  }
                  className="w-full rounded-lg bg-zinc-900 border border-white/10 px-3 py-1.5 text-xs text-zinc-200 outline-none"
                >
                  <option value="idle">Show Idle State</option>
                  <option value="keep-last">Keep Last Lyrics Visible</option>
                  <option value="hide">Hide Overlay</option>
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
                max={1100}
                step={20}
                value={overlay.width}
                onChange={(width) => setOverlay({ width })}
              />
              <OverlaySlider
                label="Height"
                valueText={`${overlay.height}px`}
                min={110}
                max={340}
                step={10}
                value={overlay.height}
                onChange={(height) => setOverlay({ height })}
              />
              <OverlaySlider
                label="Font Size"
                valueText={`${overlay.fontSizePx}px`}
                min={18}
                max={46}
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

const ShortcutRow: React.FC<{ label: string; keys: string }> = ({
  label,
  keys,
}) => (
  <div className="flex items-center justify-between px-2.5 py-1.5 rounded-lg bg-white/[0.03] border border-white/[0.06]">
    <span className="text-zinc-400">{label}</span>
    <kbd className="font-mono-time text-[10px] px-1.5 py-0.5 rounded bg-white/10 text-zinc-200">
      {keys}
    </kbd>
  </div>
);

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
