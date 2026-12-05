import React, { useEffect } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { TitleBar } from "@/components/ui/TitleBar";
import { Sidebar } from "@/components/ui/Sidebar";
import { MiniPlayerBar } from "@/components/player/MiniPlayerBar";
import { useNavigationStore } from "@/stores/navigationStore";
import { usePlayerStore } from "@/stores/playerStore";
import { usePlaybackTimer } from "@/hooks/usePlaybackTimer";
import { HomePage } from "@/pages/HomePage";
import { LyricsStudioPage } from "@/pages/LyricsStudioPage";
import { AnimationGalleryPage } from "@/pages/AnimationGalleryPage";
import { OverlaySettingsPage } from "@/pages/OverlaySettingsPage";
import { ImmersiveModePage } from "@/pages/ImmersiveModePage";
import { AppearancePage } from "@/pages/AppearancePage";
import { GeneralSettingsPage } from "@/pages/GeneralSettingsPage";

export const App: React.FC = () => {
  usePlaybackTimer();
  const activeRoute = useNavigationStore((s) => s.activeRoute);
  const track = usePlayerStore((s) => s.track);
  const initProvider = usePlayerStore((s) => s.initProvider);

  useEffect(() => {
    initProvider();
  }, [initProvider]);

  const renderPage = () => {
    switch (activeRoute) {
      case "home":
        return <HomePage />;
      case "studio":
        return <LyricsStudioPage />;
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
    <div className="relative h-screen w-screen flex flex-col bg-[#07070a] text-zinc-100 overflow-hidden">
      {/* Subtle album-art-driven atmospheric wash across the entire app */}
      <div
        className="pointer-events-none fixed -top-40 right-0 w-[680px] h-[520px] rounded-full opacity-[0.14] blur-[150px] transition-all duration-1000"
        style={{ background: track.accentColor }}
      />
      <div
        className="pointer-events-none fixed -bottom-40 left-20 w-[540px] h-[420px] rounded-full opacity-[0.1] blur-[140px] transition-all duration-1000"
        style={{ background: track.secondaryColor }}
      />

      <TitleBar />
      <div className="flex-1 flex min-h-0 overflow-hidden relative z-10">
        {activeRoute !== "immersive" && <Sidebar />}
        <main className="flex-1 min-w-0 overflow-hidden relative">
          <AnimatePresence mode="wait">
            <motion.div
              key={activeRoute}
              initial={{ opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -6 }}
              transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
              className="h-full w-full"
            >
              {renderPage()}
            </motion.div>
          </AnimatePresence>
        </main>
      </div>
      <MiniPlayerBar />
    </div>
  );
};

export default App;
