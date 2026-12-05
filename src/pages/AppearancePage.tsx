import React from "react";
import { Check } from "lucide-react";
import { THEME_PRESETS } from "@/themes/presets";
import { useSettingsStore } from "@/stores/settingsStore";

export const AppearancePage: React.FC = () => {
  const themeId = useSettingsStore((s) => s.themeId);
  const setTheme = useSettingsStore((s) => s.setTheme);
  const updateAnimationConfig = useSettingsStore((s) => s.updateAnimationConfig);

  const handleSelectTheme = (id: string) => {
    const preset = THEME_PRESETS.find((t) => t.id === id);
    setTheme(id);
    if (preset) {
      updateAnimationConfig({ glowColor: preset.accent });
    }
  };

  return (
    <div className="h-full overflow-y-auto px-8 lg:px-12 pt-8 pb-28">
      <div className="max-w-4xl mx-auto space-y-8">
        <div>
          <h1 className="text-2xl font-display font-bold tracking-tight text-white">
            Appearance
          </h1>
          <p className="text-sm text-zinc-400 mt-1">
            Curated dark studio atmospheres and controlled accent palettes.
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          {THEME_PRESETS.map((preset) => {
            const active = themeId === preset.id;
            return (
              <button
                key={preset.id}
                type="button"
                onClick={() => handleSelectTheme(preset.id)}
                className={`relative overflow-hidden rounded-2xl p-6 text-left border transition-all cursor-pointer ${
                  active
                    ? "border-amber-400/50 bg-zinc-900/70 shadow-xl"
                    : "border-white/[0.08] bg-zinc-950/60 hover:border-white/[0.16]"
                }`}
              >
                <div
                  className="pointer-events-none absolute -top-10 -right-10 w-32 h-32 rounded-full blur-2xl opacity-30"
                  style={{ background: preset.accent }}
                />

                <div className="relative z-10 flex items-center justify-between mb-4">
                  <div className="flex items-center gap-2">
                    <span
                      className="w-5 h-5 rounded-full border border-white/20"
                      style={{ background: preset.accent }}
                    />
                    <span
                      className="w-5 h-5 rounded-full border border-white/20"
                      style={{ background: preset.secondary }}
                    />
                  </div>
                  {active && (
                    <span className="inline-flex items-center gap-1 text-xs text-amber-400 font-medium">
                      <Check className="w-3.5 h-3.5" /> Active
                    </span>
                  )}
                </div>

                <p className="relative z-10 text-base font-semibold text-white">
                  {preset.name}
                </p>
                <p className="relative z-10 text-xs text-zinc-400 mt-1">
                  {preset.description}
                </p>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
};
