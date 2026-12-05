import { THEME_PRESETS } from "@/themes/presets";

const THEME_STORAGE_KEY = "cadennce:theme_id";
const ACCENT_STORAGE_KEY = "cadennce:custom_accent";

export function loadPersistedThemeId(): string {
  try {
    if (typeof localStorage !== "undefined") {
      const saved = localStorage.getItem(THEME_STORAGE_KEY);
      if (saved && THEME_PRESETS.some((p) => p.id === saved)) {
        return saved;
      }
    }
  } catch {
    // Ignore storage errors
  }
  return THEME_PRESETS[0].id;
}

export function loadPersistedAccent(): string | null {
  try {
    if (typeof localStorage !== "undefined") {
      return localStorage.getItem(ACCENT_STORAGE_KEY);
    }
  } catch {
    // Ignore
  }
  return null;
}

export function applyThemeTokens(
  themeId: string,
  customAccent?: string | null
): void {
  const preset =
    THEME_PRESETS.find((t) => t.id === themeId) ?? THEME_PRESETS[0];

  try {
    if (typeof localStorage !== "undefined") {
      localStorage.setItem(THEME_STORAGE_KEY, preset.id);
      if (customAccent) {
        localStorage.setItem(ACCENT_STORAGE_KEY, customAccent);
      }
    }
  } catch {
    // Ignore
  }

  if (typeof document === "undefined") return;

  const root = document.documentElement;
  root.setAttribute("data-theme-mode", preset.mode);
  root.style.setProperty("--cad-ink", preset.ink);
  root.style.setProperty("--cad-surface", preset.surface);
  root.style.setProperty("--cad-elevated", preset.elevated);
  root.style.setProperty("--cad-text", preset.text);
  root.style.setProperty("--cad-muted", preset.muted);
  root.style.setProperty("--cad-accent", customAccent || preset.accent);
  root.style.setProperty("--cad-secondary", preset.secondary);

  if (preset.mode === "light") {
    root.style.setProperty("--cad-border", "rgba(36, 34, 31, 0.11)");
    root.style.setProperty("--cad-border-strong", "rgba(36, 34, 31, 0.22)");
    root.style.setProperty("--cad-glass", "rgba(244, 240, 232, 0.84)");
    root.style.setProperty("--cad-island", "rgba(251, 249, 245, 0.94)");
    root.style.setProperty("--cad-pill", "rgba(36, 34, 31, 0.06)");
    root.style.setProperty("--cad-pill-hover", "rgba(36, 34, 31, 0.12)");
  } else {
    root.style.setProperty("--cad-border", "rgba(234, 229, 217, 0.09)");
    root.style.setProperty("--cad-border-strong", "rgba(234, 229, 217, 0.18)");
    root.style.setProperty("--cad-glass", "rgba(25, 25, 27, 0.78)");
    root.style.setProperty("--cad-island", "rgba(20, 20, 22, 0.9)");
    root.style.setProperty("--cad-pill", "rgba(234, 229, 217, 0.06)");
    root.style.setProperty("--cad-pill-hover", "rgba(234, 229, 217, 0.12)");
  }
}
