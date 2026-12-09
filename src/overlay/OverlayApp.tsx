import React, { useEffect, useState } from "react";
import { EyeOff, Lock, Sparkles, GripHorizontal } from "lucide-react";
import { LyricStage } from "@/components/lyrics/LyricStage";
import {
  fetchOverlayConfig,
  isTauriRuntime,
  toggleOverlayClickThrough,
  toggleOverlayVisibility,
  type OverlaySyncPayload,
} from "@/services/overlay/overlayBridge";
import { DEFAULT_ANIMATION_CONFIG } from "@/stores/settingsStore";
import type { OverlayConfig } from "@/types";

const DEFAULT_OVERLAY: OverlayConfig = {
  enabled: true,
  alwaysOnTop: true,
  clickThrough: false,
  opacity: 0.92,
  blurBackground: true,
  x: null,
  y: null,
  width: 760,
  height: 170,
  positionPreset: "bottom-center",
  alignment: "center",
  fontSizePx: 28,
  monitorId: "primary",
  noSessionBehavior: "idle",
  autoHideWhenPaused: false,
  showControls: true,
};

export const OverlayApp: React.FC = () => {
  const [overlay, setOverlay] = useState<OverlayConfig>(DEFAULT_OVERLAY);
  const [sync, setSync] = useState<OverlaySyncPayload | null>(null);
  const [localPosMs, setLocalPosMs] = useState(0);

  // Force true transparent document root for desktop overlay window
  useEffect(() => {
    document.documentElement.style.background = "transparent";
    document.body.style.background = "transparent";
    const root = document.getElementById("root");
    if (root) root.style.background = "transparent";
  }, []);

  useEffect(() => {
    void fetchOverlayConfig().then((cfg) => {
      if (cfg) setOverlay(cfg);
    });

    if (!isTauriRuntime()) return;
    let disposed = false;
    const unsubs: (() => void)[] = [];

    void import("@tauri-apps/api/event").then(async ({ listen, emit }) => {
      if (disposed) return;

      const u1 = await listen<OverlaySyncPayload>("cadennce://sync-state", (e) => {
        if (disposed) return;
        setSync(e.payload);
        setLocalPosMs(e.payload.positionMs);
      });

      const u2 = await listen<OverlayConfig>(
        "cadennce://overlay-config-updated",
        (e) => {
          if (!disposed) setOverlay(e.payload);
        }
      );

      unsubs.push(u1, u2);
      // Request immediate state from main window
      await emit("cadennce://request-sync-state", {});
    });

    return () => {
      disposed = true;
      unsubs.forEach((u) => u());
    };
  }, []);

  // Local 60fps interpolation between sync ticks while playing
  useEffect(() => {
    if (!sync || sync.status !== "playing") return;
    let raf = 0;
    let last = performance.now();
    const tick = (now: number) => {
      const dt = Math.min(100, now - last);
      last = now;
      setLocalPosMs((p) => p + dt * sync.playbackSpeed);
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [sync?.status, sync?.playbackSpeed]);

  const handleNextStyle = async () => {
    if (!isTauriRuntime()) return;
    const { emit } = await import("@tauri-apps/api/event");
    await emit("cadennce://shortcut-next-style", {});
  };

  const hasSession = sync?.connectionStatus === "connected";
  const isPaused = sync?.status !== "playing";

  if (overlay.autoHideWhenPaused && isPaused && hasSession) {
    return null;
  }

  if (!hasSession && overlay.noSessionBehavior === "hide") {
    return null;
  }

  const animConfig = {
    ...(sync?.animationConfig ?? DEFAULT_ANIMATION_CONFIG),
    fontSizePx: overlay.fontSizePx,
    alignment: overlay.alignment,
  };
  const backing = !overlay.blurBackground || animConfig.style === "floating-glass" ? "bg-transparent"
    : animConfig.style === "kinetic-editorial" ? "overlay-kinetic-backing"
    : "rounded-3xl bg-zinc-950/55 backdrop-blur-2xl border border-white/[0.12] shadow-2xl";

  return (
    <div
      style={{ opacity: overlay.opacity }}
      className={`group relative h-screen w-screen overflow-hidden flex flex-col justify-center px-6 py-4 select-none transition-colors duration-200 ${
        backing
      }`}
    >
      {/* Draggable surface in Normal mode */}
      {!overlay.clickThrough && (
        <div
          data-tauri-drag-region
          className="absolute inset-0 z-10 cursor-grab active:cursor-grabbing"
        />
      )}

      {/* Hover-revealed mini controls in Normal mode */}
      {!overlay.clickThrough && overlay.showControls && (
        <div
          data-tauri-no-drag
          className="absolute top-2.5 right-3 z-30 flex items-center gap-1 px-2 py-1 rounded-full bg-black/65 backdrop-blur-md border border-white/10 opacity-0 group-hover:opacity-100 transition-opacity"
        >
          <span
            data-tauri-drag-region
            className="p-1 text-zinc-400 cursor-grab"
            title="Drag overlay"
          >
            <GripHorizontal className="w-3.5 h-3.5" />
          </span>
          <button
            type="button"
            onClick={() => void handleNextStyle()}
            title="Next animation style (Ctrl+Shift+Right)"
            className="p-1 rounded-full text-zinc-300 hover:text-white hover:bg-white/10 cursor-pointer"
          >
            <Sparkles className="w-3.5 h-3.5 text-amber-400" />
          </button>
          <button
            type="button"
            onClick={() => void toggleOverlayClickThrough()}
            title="Enable Click-Through (Ctrl+Shift+K)"
            className="p-1 rounded-full text-zinc-300 hover:text-white hover:bg-white/10 cursor-pointer"
          >
            <Lock className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            onClick={() => void toggleOverlayVisibility()}
            title="Hide Overlay (Ctrl+Shift+L)"
            className="p-1 rounded-full text-zinc-300 hover:text-rose-300 hover:bg-white/10 cursor-pointer"
          >
            <EyeOff className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      {/* Main Lyrics Stage */}
      <div className="overlay-words relative z-20 pointer-events-none w-full">
        {!hasSession && overlay.noSessionBehavior === "idle" ? (
          <div className="text-center space-y-1">
            <p className="text-sm font-medium text-zinc-200">
              Cadennce Overlay Ready
            </p>
            <p className="text-xs text-zinc-400">
              Play music in Spotify, Apple Music, or your browser
            </p>
          </div>
        ) : (
          <LyricStage
            lyrics={sync?.lyrics ?? null}
            languageMode={sync?.languageMode}
            positionMs={localPosMs}
            isPlaying={sync?.status === "playing"}
            config={animConfig}
            compact
            transparent={!overlay.blurBackground}
          />
        )}
      </div>
    </div>
  );
};
