import React, { useState } from "react";
import { RotateCcw, AlignLeft, AlignCenter, AlignRight, X } from "lucide-react";
import { useSettingsStore } from "@/stores/settingsStore";
import { ANIMATION_STYLE_META } from "@/components/lyrics/types";
import type {
  EnvironmentPreset,
  LyricAlignment,
  LyricFontFamily,
  LyricFontWeight,
  MotionDirection,
} from "@/types";

type CustomizerTab = "type" | "motion" | "surface";

const TEXT_SWATCHES = ["#fafafa", "#fde68a", "#e0e7ff", "#fecdd3", "#d4d4d8"];
const GLOW_SWATCHES = ["#f59e0b", "#fb7185", "#818cf8", "#38bdf8", "#34d399"];

interface StudioCustomizerProps {
  onClose: () => void;
}

export const StudioCustomizer: React.FC<StudioCustomizerProps> = ({ onClose }) => {
  const [tab, setTab] = useState<CustomizerTab>("type");
  const config = useSettingsStore((s) => s.animationConfig);
  const update = useSettingsStore((s) => s.updateAnimationConfig);
  const reset = useSettingsStore((s) => s.resetAnimationConfig);

  const styleMeta = ANIMATION_STYLE_META.find((s) => s.id === config.style);
  const relevant = new Set(styleMeta?.relevantControls ?? ["typography", "motion", "surface", "colors"]);

  return (
    <div className="w-[310px] glass-island rounded-2xl overflow-hidden flex flex-col">
      <div className="px-4 py-3 border-b border-white/[0.08] flex items-center justify-between">
        <div>
          <span className="text-xs font-semibold tracking-wide text-zinc-200">
            {styleMeta?.name ?? "Customize"}
          </span>
        </div>
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={reset}
            title="Reset to defaults"
            className="p-1 rounded-md text-zinc-400 hover:text-white hover:bg-white/[0.06] cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close customizer"
            className="p-1 rounded-md text-zinc-400 hover:text-white hover:bg-white/[0.06] cursor-pointer"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {/* Contextual Tabs */}
      <div className="px-3 pt-2.5 flex gap-1 border-b border-white/[0.06]">
        {(
          [
            { id: "type", label: "Typography", show: relevant.has("typography") },
            { id: "motion", label: "Motion", show: relevant.has("motion") || relevant.has("direction") },
            { id: "surface", label: "Environment", show: relevant.has("surface") || relevant.has("colors") },
          ] as const
        )
          .filter((t) => t.show)
          .map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => setTab(t.id)}
              className={`px-2.5 pb-2 text-[11px] font-medium border-b-2 transition-colors cursor-pointer ${
                tab === t.id
                  ? "border-amber-400 text-white"
                  : "border-transparent text-zinc-500 hover:text-zinc-300"
              }`}
            >
              {t.label}
            </button>
          ))}
      </div>

      <div className="p-4 space-y-3.5 max-h-[380px] overflow-y-auto">
        {tab === "type" && (
          <>
            <div className="space-y-1.5">
              <span className="text-[11px] text-zinc-400">Font Family</span>
              <div className="grid grid-cols-3 gap-1.5">
                {(
                  [
                    { id: "sans", label: "Modern" },
                    { id: "editorial", label: "Editorial" },
                    { id: "mono", label: "Mono" },
                  ] as { id: LyricFontFamily; label: string }[]
                ).map((f) => (
                  <button
                    key={f.id}
                    type="button"
                    onClick={() => update({ fontFamily: f.id })}
                    className={`py-1.5 rounded-lg text-[11px] font-medium cursor-pointer ${
                      config.fontFamily === f.id
                        ? "bg-white/[0.14] text-white"
                        : "bg-white/[0.04] text-zinc-400 hover:text-zinc-200"
                    }`}
                  >
                    {f.label}
                  </button>
                ))}
              </div>
            </div>

            <SliderControl
              label="Font Size"
              valueDisplay={`${config.fontSizePx}px`}
              min={22}
              max={56}
              step={1}
              value={config.fontSizePx}
              onChange={(fontSizePx) => update({ fontSizePx })}
            />

            <div className="space-y-1.5">
              <span className="text-[11px] text-zinc-400">Font Weight</span>
              <div className="grid grid-cols-4 gap-1.5">
                {([400, 500, 700, 800] as LyricFontWeight[]).map((w) => (
                  <button
                    key={w}
                    type="button"
                    onClick={() => update({ fontWeight: w })}
                    className={`py-1 rounded-lg text-[11px] font-mono-time cursor-pointer ${
                      config.fontWeight === w
                        ? "bg-white/[0.14] text-white"
                        : "bg-white/[0.04] text-zinc-400 hover:text-zinc-200"
                    }`}
                  >
                    {w}
                  </button>
                ))}
              </div>
            </div>

            <SliderControl
              label="Word Spacing"
              valueDisplay={`${config.wordSpacing.toFixed(2)}em`}
              min={0.18}
              max={0.65}
              step={0.02}
              value={config.wordSpacing}
              onChange={(wordSpacing) => update({ wordSpacing })}
            />

            <SliderControl
              label="Line Spacing"
              valueDisplay={config.lineSpacing.toFixed(2)}
              min={1.15}
              max={2.0}
              step={0.05}
              value={config.lineSpacing}
              onChange={(lineSpacing) => update({ lineSpacing })}
            />

            <div className="space-y-1.5">
              <span className="text-[11px] text-zinc-400">Alignment</span>
              <div className="grid grid-cols-3 gap-1.5">
                {(
                  [
                    { id: "left", icon: AlignLeft },
                    { id: "center", icon: AlignCenter },
                    { id: "right", icon: AlignRight },
                  ] as { id: LyricAlignment; icon: React.FC<{ className?: string }> }[]
                ).map(({ id, icon: Icon }) => (
                  <button
                    key={id}
                    type="button"
                    aria-label={`Align ${id}`}
                    onClick={() => update({ alignment: id })}
                    className={`py-1.5 rounded-lg flex items-center justify-center cursor-pointer ${
                      config.alignment === id
                        ? "bg-white/[0.14] text-white"
                        : "bg-white/[0.04] text-zinc-400 hover:text-zinc-200"
                    }`}
                  >
                    <Icon className="w-3.5 h-3.5" />
                  </button>
                ))}
              </div>
            </div>
          </>
        )}

        {tab === "motion" && (
          <>
            <SliderControl
              label="Animation Speed"
              valueDisplay={`${config.speed.toFixed(2)}x`}
              min={0.5}
              max={2.0}
              step={0.05}
              value={config.speed}
              onChange={(speed) => update({ speed })}
            />
            <SliderControl
              label="Animation Intensity"
              valueDisplay={`${Math.round(config.intensity * 100)}%`}
              min={0.3}
              max={1.5}
              step={0.05}
              value={config.intensity}
              onChange={(intensity) => update({ intensity })}
            />
            <SliderControl
              label="Transition Duration"
              valueDisplay={`${config.transitionDurationMs}ms`}
              min={180}
              max={900}
              step={20}
              value={config.transitionDurationMs}
              onChange={(transitionDurationMs) => update({ transitionDurationMs })}
            />
            {relevant.has("direction") && (
              <div className="space-y-1.5">
                <span className="text-[11px] text-zinc-400">Motion Direction</span>
                <div className="grid grid-cols-2 gap-1.5">
                  {(["up", "down", "radial", "alternating"] as MotionDirection[]).map(
                    (dir) => (
                      <button
                        key={dir}
                        type="button"
                        onClick={() => update({ motionDirection: dir })}
                        className={`py-1.5 rounded-lg text-[11px] capitalize cursor-pointer ${
                          config.motionDirection === dir
                            ? "bg-white/[0.14] text-white"
                            : "bg-white/[0.04] text-zinc-400 hover:text-zinc-200"
                        }`}
                      >
                        {dir}
                      </button>
                    )
                  )}
                </div>
              </div>
            )}
          </>
        )}

        {tab === "surface" && (
          <>
            <div className="space-y-1.5">
              <span className="text-[11px] text-zinc-400">Environment</span>
              <div className="grid grid-cols-2 gap-1.5">
                {(
                  [
                    { id: "album-ambient", label: "Album Glow" },
                    { id: "aurora-depth", label: "Aurora" },
                    { id: "spotlight-noir", label: "Spotlight" },
                    { id: "obsidian-grain", label: "Studio Grain" },
                  ] as { id: EnvironmentPreset; label: string }[]
                ).map((env) => (
                  <button
                    key={env.id}
                    type="button"
                    onClick={() => update({ environment: env.id })}
                    className={`py-1.5 rounded-lg text-[11px] cursor-pointer ${
                      config.environment === env.id
                        ? "bg-white/[0.14] text-white"
                        : "bg-white/[0.04] text-zinc-400 hover:text-zinc-200"
                    }`}
                  >
                    {env.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="space-y-2">
              <span className="text-[11px] text-zinc-400">Text Colour</span>
              <div className="flex items-center gap-2">
                {TEXT_SWATCHES.map((c) => (
                  <button
                    key={c}
                    type="button"
                    aria-label={`Text color ${c}`}
                    onClick={() => update({ primaryColor: c })}
                    className={`w-6 h-6 rounded-full border cursor-pointer ${
                      config.primaryColor === c ? "border-white scale-110" : "border-white/20"
                    }`}
                    style={{ background: c }}
                  />
                ))}
              </div>
            </div>

            <div className="space-y-2">
              <span className="text-[11px] text-zinc-400">Highlight Colour</span>
              <div className="flex items-center gap-2">
                {GLOW_SWATCHES.map((c) => (
                  <button
                    key={c}
                    type="button"
                    aria-label={`Highlight color ${c}`}
                    onClick={() => update({ glowColor: c })}
                    className={`w-6 h-6 rounded-full border cursor-pointer ${
                      config.glowColor === c ? "border-white scale-110" : "border-white/20"
                    }`}
                    style={{ background: c }}
                  />
                ))}
              </div>
            </div>

            <SliderControl
              label="Background Dim"
              valueDisplay={`${Math.round(config.backgroundOpacity * 100)}%`}
              min={0}
              max={0.6}
              step={0.02}
              value={config.backgroundOpacity}
              onChange={(backgroundOpacity) => update({ backgroundOpacity })}
            />
            <SliderControl
              label="Atmosphere Blur"
              valueDisplay={`${config.blurAmount}px`}
              min={0}
              max={32}
              step={2}
              value={config.blurAmount}
              onChange={(blurAmount) => update({ blurAmount })}
            />
          </>
        )}
      </div>
    </div>
  );
};

const SliderControl: React.FC<{
  label: string;
  valueDisplay: string;
  min: number;
  max: number;
  step: number;
  value: number;
  onChange: (value: number) => void;
}> = ({ label, valueDisplay, min, max, step, value, onChange }) => (
  <label className="block space-y-1">
    <div className="flex justify-between text-[11px]">
      <span className="text-zinc-400">{label}</span>
      <span className="font-mono-time text-zinc-200">{valueDisplay}</span>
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
