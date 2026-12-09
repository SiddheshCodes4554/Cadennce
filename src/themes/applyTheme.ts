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
      } else localStorage.removeItem(ACCENT_STORAGE_KEY);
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
  const accent = customAccent && /^#[0-9a-f]{6}$/i.test(customAccent) ? customAccent : preset.accent;
  const linearRgb = [1, 3, 5].map(index => {
    const component = Number.parseInt(accent.slice(index, index + 2), 16) / 255;
    return component <= .04045 ? component / 12.92 : ((component + .055) / 1.055) ** 2.4;
  });
  const luminance = linearRgb[0] * .2126 + linearRgb[1] * .7152 + linearRgb[2] * .0722;
  root.style.setProperty("--cad-accent", accent);
  root.style.setProperty("--cad-on-accent", luminance > .179 ? "#000000" : "#ffffff");
  root.style.setProperty("--cad-secondary", preset.secondary);

}
