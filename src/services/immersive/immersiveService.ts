import { isLinuxDesktop, linuxRequest } from "@/services/linuxDesktop";
import { isTauriRuntime } from "@/services/overlay/overlayBridge";

export interface ArtworkPalette {
  primary: string;
  secondary: string;
}

const paletteCache = new Map<string, ArtworkPalette>();
let wasFullscreenBeforeImmersive: boolean | null = null;

/**
 * Enters true native Windows fullscreen via Tauri 2 window APIs,
 * remembering the previous fullscreen state so it can be restored cleanly.
 */
export async function enterNativeFullscreen(): Promise<void> {
  if (isLinuxDesktop) return linuxRequest("fullscreen", { enabled: true });
  if (isTauriRuntime()) {
    try {
      const { getCurrentWindow } = await import("@tauri-apps/api/window");
      const win = getCurrentWindow();
      if (wasFullscreenBeforeImmersive === null) {
        wasFullscreenBeforeImmersive = await win.isFullscreen();
      }
      await win.setFullscreen(true);
      return;
    } catch {
      // Fall through if window API fails
    }
  }

  if (typeof document !== "undefined" && document.documentElement.requestFullscreen) {
    try {
      if (!document.fullscreenElement) {
        await document.documentElement.requestFullscreen();
      }
    } catch {
      // Browser may block fullscreen without user gesture
    }
  }
}

/**
 * Exits fullscreen and restores the previous window state.
 */
export async function exitNativeFullscreen(): Promise<void> {
  if (isLinuxDesktop) return linuxRequest("fullscreen", { enabled: false });
  const targetState = wasFullscreenBeforeImmersive ?? false;
  wasFullscreenBeforeImmersive = null;

  if (isTauriRuntime()) {
    try {
      const { getCurrentWindow } = await import("@tauri-apps/api/window");
      const win = getCurrentWindow();
      const currentlyFullscreen = await win.isFullscreen();
      if (currentlyFullscreen !== targetState) {
        await win.setFullscreen(targetState);
      }
      return;
    } catch {
      // Ignore
    }
  }

  if (typeof document !== "undefined" && document.fullscreenElement) {
    try {
      await document.exitFullscreen();
    } catch {
      // Ignore
    }
  }
}

/**
 * Extracts dominant & secondary colors from an artwork data URL using a tiny
 * 24x24 offscreen canvas (runs once per artwork change, cached in memory).
 */
export async function extractArtworkPalette(
  artworkDataUrl: string | undefined,
  fallbackPrimary: string,
  fallbackSecondary: string
): Promise<ArtworkPalette> {
  if (!artworkDataUrl || typeof document === "undefined") {
    return { primary: fallbackPrimary, secondary: fallbackSecondary };
  }

  const cached = paletteCache.get(artworkDataUrl);
  if (cached) return cached;

  return new Promise((resolve) => {
    const img = new Image();
    img.crossOrigin = "anonymous";
    img.onload = () => {
      try {
        const size = 24;
        const canvas = document.createElement("canvas");
        canvas.width = size;
        canvas.height = size;
        const ctx = canvas.getContext("2d");
        if (!ctx) {
          resolve({ primary: fallbackPrimary, secondary: fallbackSecondary });
          return;
        }
        ctx.drawImage(img, 0, 0, size, size);
        const { data } = ctx.getImageData(0, 0, size, size);

        let r1 = 0, g1 = 0, b1 = 0, c1 = 0;
        let r2 = 0, g2 = 0, b2 = 0, c2 = 0;

        for (let i = 0; i < data.length; i += 4) {
          const r = data[i];
          const g = data[i + 1];
          const b = data[i + 2];
          const max = Math.max(r, g, b);
          const min = Math.min(r, g, b);
          const sat = max === 0 ? 0 : (max - min) / max;

          // Prefer vibrant non-black/non-white pixels for primary
          if (max > 35 && min < 230 && sat > 0.18) {
            r1 += r; g1 += g; b1 += b; c1++;
          } else if (max > 25) {
            r2 += r; g2 += g; b2 += b; c2++;
          }
        }

        const primary =
          c1 > 0
            ? `rgb(${Math.round(r1 / c1)}, ${Math.round(g1 / c1)}, ${Math.round(b1 / c1)})`
            : fallbackPrimary;
        const secondary =
          c2 > 0
            ? `rgb(${Math.round(r2 / c2)}, ${Math.round(g2 / c2)}, ${Math.round(b2 / c2)})`
            : fallbackSecondary;

        const result = { primary, secondary };
        if (paletteCache.size > 32) paletteCache.clear();
        paletteCache.set(artworkDataUrl, result);
        resolve(result);
      } catch {
        resolve({ primary: fallbackPrimary, secondary: fallbackSecondary });
      }
    };
    img.onerror = () => {
      resolve({ primary: fallbackPrimary, secondary: fallbackSecondary });
    };
    img.src = artworkDataUrl;
  });
}
