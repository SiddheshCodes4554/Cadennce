import React from "react";
import { Check, Sun, Moon } from "lucide-react";
import { ACCENT_SWATCHES, THEME_PRESETS } from "@/themes/presets";
import { useSettingsStore } from "@/stores/settingsStore";

export const AppearancePage: React.FC = () => {
  const themeId = useSettingsStore((s) => s.themeId);
  const customAccent = useSettingsStore((s) => s.customAccent);
  const setTheme = useSettingsStore((s) => s.setTheme);
  const setCustomAccent = useSettingsStore((s) => s.setCustomAccent);

  const darkPresets = THEME_PRESETS.filter((p) => p.mode === "dark");
  const lightPresets = THEME_PRESETS.filter((p) => p.mode === "light");

  const renderPresetCard = (preset: (typeof THEME_PRESETS)[number]) => {
    const active = themeId === preset.id;
    return (
      <button
        key={preset.id}
        type="button"
        onClick={() => setTheme(preset.id)}
        className={`relative overflow-hidden rounded-2xl p-5 text-left border transition-all cursor-pointer ${
          active
            ? "ring-1 ring-[var(--cad-accent)] border-[var(--cad-accent)]"
            : "border-[var(--cad-border)] hover:border-[var(--cad-border-strong)]"
        }`}
        style={{ backgroundColor: preset.surface }}
      >
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-2">
            <span
              className="w-4 h-4 rounded-full border border-black/15"
              style={{ background: preset.ink }}
            />
            <span
              className="w-4 h-4 rounded-full border border-black/15"
              style={{ background: preset.accent }}
            />
            <span
              className="w-4 h-4 rounded-full border border-black/15"
              style={{ background: preset.secondary }}
            />
          </div>
          {active && (
            <span
              className="inline-flex items-center gap-1 text-[11px] font-mono-time uppercase tracking-wider"
              style={{ color: preset.accent }}
            >
              <Check className="w-3.5 h-3.5" /> Active
            </span>
          )}
        </div>

        <p
          className="font-editorial text-2xl leading-tight"
          style={{ color: preset.text }}
        >
          {preset.name}
        </p>
        <p className="text-xs mt-1.5" style={{ color: preset.muted }}>
          {preset.description}
        </p>
      </button>
    );
  };

  return (
    <div className="h-full overflow-y-auto px-8 lg:px-14 pt-8 pb-32">
      <div className="max-w-4xl mx-auto space-y-10">
        <div>
          <p className="text-[11px] font-mono-time uppercase tracking-[0.18em] text-[var(--cad-muted)]">
            Visual Identity
          </p>
          <h1 className="text-3xl font-editorial text-[var(--cad-text)] mt-1">
            Appearance &amp; Paper
          </h1>
          <p className="text-sm text-[var(--cad-muted)] mt-1">
            Choose between dark studio ink and warm archival paper themes. Preferences persist automatically.
          </p>
        </div>

        <section className="space-y-3">
          <div className="flex items-center gap-2 text-xs font-mono-time uppercase tracking-wider text-[var(--cad-muted)]">
            <Moon className="w-3.5 h-3.5" />
            <span>Dark Editions</span>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            {darkPresets.map(renderPresetCard)}
          </div>
        </section>

        <section className="space-y-3">
          <div className="flex items-center gap-2 text-xs font-mono-time uppercase tracking-wider text-[var(--cad-muted)]">
            <Sun className="w-3.5 h-3.5" />
            <span>Warm Light Editions</span>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {lightPresets.map(renderPresetCard)}
          </div>
        </section>

        <section className="pt-6 border-t border-[var(--cad-border)] flex flex-wrap items-center justify-between gap-4">
          <div>
            <p className="text-sm font-medium text-[var(--cad-text)]">
              Accent Colour Override
            </p>
            <p className="text-xs text-[var(--cad-muted)] mt-0.5">
              Customize the editorial highlight colour across controls and lyric glow.
            </p>
          </div>
          <div className="flex items-center gap-2.5">
            {ACCENT_SWATCHES.map((swatch) => {
              const selected = customAccent === swatch.color;
              return (
                <button
                  key={swatch.id}
                  type="button"
                  aria-label={`Accent ${swatch.label}`}
                  title={swatch.label}
                  onClick={() => setCustomAccent(swatch.color)}
                  className={`w-7 h-7 rounded-full border transition-transform cursor-pointer ${
                    selected
                      ? "scale-110 ring-2 ring-[var(--cad-text)] border-transparent"
                      : "border-[var(--cad-border-strong)] hover:scale-105"
                  }`}
                  style={{ backgroundColor: swatch.color }}
                />
              );
            })}
            {customAccent && (
              <button
                type="button"
                onClick={() => setCustomAccent(null)}
                className="ml-1 px-2.5 py-1 rounded-full glass-pill text-[11px] text-[var(--cad-muted)] hover:text-[var(--cad-text)] cursor-pointer"
              >
                Reset
              </button>
            )}
          </div>
        </section>
      </div>
    </div>
  );
};
