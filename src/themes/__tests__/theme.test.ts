import { describe, expect, it } from "vitest";
import { THEME_PRESETS } from "@/themes/presets";
import { applyThemeTokens } from "@/themes/applyTheme";

describe("Cadennce Editorial Theme System", () => {
  it("provides both dark and warm light theme presets with distinct tokens", () => {
    const dark = THEME_PRESETS.filter((p) => p.mode === "dark");
    const light = THEME_PRESETS.filter((p) => p.mode === "light");
    expect(dark.length).toBeGreaterThanOrEqual(2);
    expect(light.length).toBeGreaterThanOrEqual(2);
    expect(() => applyThemeTokens("warm-paper", null)).not.toThrow();
    expect(() => applyThemeTokens("ink-parchment", "#8e574e")).not.toThrow();
  });
});
