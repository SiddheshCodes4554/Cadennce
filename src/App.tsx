import { VisualizerPage } from "./pages/VisualizerPage";
import { UpdateNotice } from "@/components/ui/AppUpdates";
import React, { useEffect } from "react";
import { MotionConfig } from "framer-motion";
import { TitleBar } from "@/components/ui/TitleBar";
import { Sidebar } from "@/components/ui/Sidebar";
import { WorkspaceTabs } from "@/components/ui/WorkspaceTabs";
import { MiniPlayerBar } from "@/components/player/MiniPlayerBar";
import { useNavigationStore } from "@/stores/navigationStore";
import { selectDisplayedLyrics, selectEnglishDisplayMode, usePlayerStore } from "@/stores/playerStore";
import { useSettingsStore } from "@/stores/settingsStore";
import { usePlaybackTimer } from "@/hooks/usePlaybackTimer";
import { ANIMATION_STYLE_META } from "@/components/lyrics/types";
import {
  emitOverlaySyncState,
  isTauriRuntime,
} from "@/services/overlay/overlayBridge";
import { exitNativeFullscreen } from "@/services/immersive/immersiveService";
import { isEditableElement } from "@/hooks/useImmersiveMode";
import { HomePage, LibraryPage, QueuePage } from "@/pages/HomePage";
import { LyricsStudioPage } from "@/pages/LyricsStudioPage";
import { LyricsLabPage } from "@/pages/LyricsLabPage";
import { AnimationGalleryPage } from "@/pages/AnimationGalleryPage";
import { OverlaySettingsPage } from "@/pages/OverlaySettingsPage";
import { ImmersiveModePage } from "@/pages/ImmersiveModePage";
import { AppearancePage } from "@/pages/AppearancePage";
import { GeneralSettingsPage } from "@/pages/GeneralSettingsPage";
import type { OverlayConfig } from "@/types";

export const App: React.FC = () => {
  usePlaybackTimer();
  const activeRoute = useNavigationStore((s) => s.activeRoute);
  const setRoute = useNavigationStore((s) => s.setRoute);
  const track = usePlayerStore((s) => s.track);
  const lyrics = usePlayerStore(selectDisplayedLyrics);
  const englishDisplayMode = usePlayerStore(selectEnglishDisplayMode);
  const defaultLanguageMode = useSettingsStore((s) => s.general.languageMode);
  const languageMode = englishDisplayMode ?? defaultLanguageMode;
  const status = usePlayerStore((s) => s.status);
  const connectionStatus = usePlayerStore((s) => s.connectionStatus);
  const playbackSpeed = usePlayerStore((s) => s.playbackSpeed);
  const initProvider = usePlayerStore((s) => s.initProvider);

  const animationConfig = useSettingsStore((s) => s.animationConfig);
  const initOverlayFromBackend = useSettingsStore(
    (s) => s.initOverlayFromBackend
  );
  const setOverlayLocal = useSettingsStore((s) => s.setOverlayLocal);
  const setStyle = useSettingsStore((s) => s.setStyle);

  useEffect(() => {
    initProvider();
    initOverlayFromBackend();
  }, [initProvider, initOverlayFromBackend]);

  // Ensure fullscreen is always exited when not in Immersive Mode
  useEffect(() => {
    if (activeRoute !== "immersive") {
      void exitNativeFullscreen();
    }
  }, [activeRoute]);

  // F11 toggles Immersive Mode anywhere in the app
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "F11" && !isEditableElement(e.target)) {
        e.preventDefault();
        const cur = useNavigationStore.getState().activeRoute;
        setRoute(cur === "immersive" ? "now-playing" : "immersive");
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [setRoute]);

  // Listen for native global shortcut events & overlay config changes
  useEffect(() => {
    if (!isTauriRuntime()) return;
    let disposed = false;
    const unsubs: (() => void)[] = [];

    const pushCurrentState = () => {
      const p = usePlayerStore.getState();
      const s = useSettingsStore.getState();
      void emitOverlaySyncState({
        connectionStatus: p.connectionStatus,
        track: p.track,
        lyrics: selectDisplayedLyrics(p),
        languageMode: selectEnglishDisplayMode(p) ?? s.general.languageMode,
        status: p.status,
        positionMs: p.positionMs,
        playbackSpeed: p.playbackSpeed,
        animationConfig: s.animationConfig,
      });
    };

    void import("@tauri-apps/api/event").then(async ({ listen }) => {
      if (disposed) return;

      const u1 = await listen<OverlayConfig>(
        "cadennce://overlay-config-updated",
        (e) => {
          if (!disposed) setOverlayLocal(e.payload);
        }
      );

      const u2 = await listen("cadennce://shortcut-next-style", () => {
        if (disposed) return;
        const cur = useSettingsStore.getState().animationConfig.style;
        const idx = ANIMATION_STYLE_META.findIndex((m) => m.id === cur);
        const next =
          ANIMATION_STYLE_META[(idx + 1) % ANIMATION_STYLE_META.length];
        setStyle(next.id);
      });

      const u3 = await listen("cadennce://request-sync-state", () => {
        if (!disposed) pushCurrentState();
      });

      unsubs.push(u1, u2, u3);
    });

    return () => {
      disposed = true;
      unsubs.forEach((u) => u());
    };
  }, [setOverlayLocal, setStyle]);

  // Emit state updates to the overlay window whenever track/lyrics/status/style change
  useEffect(() => {
    const p = usePlayerStore.getState();
    void emitOverlaySyncState({
      connectionStatus,
      track,
      lyrics,
      languageMode,
      status,
      positionMs: p.positionMs,
      playbackSpeed,
      animationConfig,
    });
  }, [connectionStatus, track, lyrics, languageMode, status, playbackSpeed, animationConfig]);

  // A paused seek changes position without changing the playback status.
  useEffect(() => {
    if (!isTauriRuntime()) return;
    return usePlayerStore.subscribe((p, previous) => {
      if (p.status === "playing" || p.status !== previous.status ||
          p.positionMs === previous.positionMs) return;

      const s = useSettingsStore.getState();
      void emitOverlaySyncState({
        connectionStatus: p.connectionStatus,
        track: p.track,
        lyrics: selectDisplayedLyrics(p),
        languageMode: selectEnglishDisplayMode(p) ?? s.general.languageMode,
        status: p.status,
        positionMs: p.positionMs,
        playbackSpeed: p.playbackSpeed,
        animationConfig: s.animationConfig,
      });
    });
  }, []);

  // Lightweight 400ms position heartbeat while playing so overlay stays locked
  useEffect(() => {
    if (!isTauriRuntime() || status !== "playing") return;
    const id = setInterval(() => {
      const p = usePlayerStore.getState();
      const s = useSettingsStore.getState();
      void emitOverlaySyncState({
        connectionStatus: p.connectionStatus,
        track: p.track,
        lyrics: selectDisplayedLyrics(p),
        languageMode: selectEnglishDisplayMode(p) ?? s.general.languageMode,
        status: p.status,
        positionMs: p.positionMs,
        playbackSpeed: p.playbackSpeed,
        animationConfig: s.animationConfig,
      });
    }, 400);
    return () => clearInterval(id);
  }, [status]);

  const renderPage = () => {
    switch (activeRoute) {
      case "home":
      case "now-playing":
        return <HomePage />;
      case "queue": return <QueuePage />;
      case "library":
        return <LibraryPage />;
      case "studio":
        return <LyricsStudioPage />;
      case "lyrics-lab":
        return <LyricsLabPage />;
      case "visualizer": return <VisualizerPage />;
      case "gallery":
        return <AnimationGalleryPage />;
      case "overlay":
        return <OverlaySettingsPage />;
      case "immersive":
        return <ImmersiveModePage />;
      case "themes":
        return <AppearancePage />;
      case "settings":
        return <GeneralSettingsPage />;
      default:
        return <LyricsStudioPage />;
    }
  };

  return (
    <MotionConfig reducedMotion="user"><div className="app-shell">
      {activeRoute !== "immersive" && <TitleBar />}
      <div className="app-workspace">
        {activeRoute !== "immersive" && <Sidebar />}
        <main data-page={activeRoute} className="app-main">
          <WorkspaceTabs route={activeRoute} />
          <div key={activeRoute} className="page-entry app-page">{renderPage()}</div>
        </main>
      </div>
      <MiniPlayerBar />
      <UpdateNotice />
    </div></MotionConfig>
  );
};

export default App;
