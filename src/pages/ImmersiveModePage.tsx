import React, { useCallback } from "react";
import { selectDisplayedLyrics, selectEnglishDisplayMode, usePlayerStore } from "@/stores/playerStore";
import { EnglishLyricsButton } from "@/components/lyrics/EnglishLyricsButton";
import { useSettingsStore } from "@/stores/settingsStore";
import { useNavigationStore } from "@/stores/navigationStore";
import { AlbumArtwork } from "@/components/ui/AlbumArtwork";
import { LyricStage } from "@/components/lyrics/LyricStage";
import { isCinematicStyle } from "@/components/lyrics/cinematicCue";
import { ANIMATION_STYLE_META } from "@/components/lyrics/types";
import { ImmersiveBackground } from "@/components/immersive/ImmersiveBackground";
import { ImmersiveHeader } from "@/components/immersive/ImmersiveHeader";
import { ImmersiveControls } from "@/components/immersive/ImmersiveControls";
import { useImmersiveMode } from "@/hooks/useImmersiveMode";
import type { ImmersiveComposition } from "@/types";

const COMPOSITION_ORDER: ImmersiveComposition[] = [
  "split",
  "centered",
  "minimal",
];

export const ImmersiveModePage: React.FC = () => {
  const track = usePlayerStore((s) => s.track);
  const status = usePlayerStore((s) => s.status);
  const lyrics = usePlayerStore(selectDisplayedLyrics);
  const languageMode = usePlayerStore(selectEnglishDisplayMode);
  const lyricsStatus = usePlayerStore((s) => s.lyricsStatus);
  const connectionStatus = usePlayerStore((s) => s.connectionStatus);
  const connectionReason = usePlayerStore((s) => s.connectionReason);
  const controls = usePlayerStore((s) => s.controls);
  const positionMs = usePlayerStore((s) => s.positionMs);
  const togglePlay = usePlayerStore((s) => s.togglePlay);
  const nextTrack = usePlayerStore((s) => s.nextTrack);
  const prevTrack = usePlayerStore((s) => s.prevTrack);
  const seek = usePlayerStore((s) => s.seek);

  const animationConfig = useSettingsStore((s) => s.animationConfig);
  const setStyle = useSettingsStore((s) => s.setStyle);
  const composition = useSettingsStore((s) => s.immersiveComposition);
  const setComposition = useSettingsStore((s) => s.setImmersiveComposition);
  const setRoute = useNavigationStore((s) => s.setRoute);

  const handleExit = useCallback(() => {
    setRoute("home");
  }, [setRoute]);

  const handleSeekBy = useCallback(
    (deltaMs: number) => {
      if (!controls.seek) return;
      const cur = usePlayerStore.getState().positionMs;
      seek(cur + deltaMs);
    },
    [controls.seek, seek]
  );

  const handleNextStyle = useCallback(() => {
    const idx = ANIMATION_STYLE_META.findIndex(
      (s) => s.id === animationConfig.style
    );
    const next = ANIMATION_STYLE_META[(idx + 1) % ANIMATION_STYLE_META.length];
    setStyle(next.id);
  }, [animationConfig.style, setStyle]);

  const handleNextComposition = useCallback(() => {
    const idx = COMPOSITION_ORDER.indexOf(composition);
    setComposition(COMPOSITION_ORDER[(idx + 1) % COMPOSITION_ORDER.length]);
  }, [composition, setComposition]);

  const { controlsVisible, revealControls, onInteractStart, onInteractEnd } =
    useImmersiveMode({
      onExit: handleExit,
      onTogglePlay: togglePlay,
      onSeekBy: handleSeekBy,
      onNextStyle: handleNextStyle,
      onNextComposition: handleNextComposition,
    });

  const activeStyleName =
    ANIMATION_STYLE_META.find((s) => s.id === animationConfig.style)?.name ??
    "Cinema";

  const isPlaying = status === "playing";

  const renderLyricsOrState = (fontSizePx: number, alignment: "left" | "center") => {
    if (connectionStatus !== "connected") {
      return (
        <div className="text-center max-w-md mx-auto space-y-2">
          <p className="text-base font-medium text-zinc-200">
            {connectionStatus === "unavailable"
              ? "Native Windows Runtime Required"
              : "Waiting for Music Playback"}
          </p>
          <p className="text-xs text-zinc-400 leading-relaxed">
            {connectionReason}
          </p>
        </div>
      );
    }

    if (lyricsStatus === "loading") {
      return (
        <p className="text-sm text-zinc-400 animate-pulse text-center">
          Searching LRCLIB for synchronized lyrics...
        </p>
      );
    }

    return (
      <LyricStage
        lyrics={lyrics}
        languageMode={languageMode}
        positionMs={positionMs}
        isPlaying={isPlaying}
        config={{
          ...animationConfig,
          fontSizePx,
          alignment,
        }}
        onSeekLine={controls.seek ? seek : undefined}
      />
    );
  };

  return (
    <div
      onMouseMove={revealControls}
      onClick={revealControls}
      className={`relative grid h-full w-full grid-rows-[auto_minmax(0,1fr)_auto] overflow-hidden p-4 sm:p-6 lg:px-12 lg:py-8 ${
        controlsVisible ? "cursor-default" : "cursor-none"
      }`}
    >
      {!isCinematicStyle(animationConfig.style) && <ImmersiveBackground track={track} isPlaying={isPlaying} />}

      <ImmersiveHeader
        visible={controlsVisible}
        composition={composition}
        timingPrecision={lyrics?.timingPrecision}
        sourceLabel={track.sourceLabel}
        lyricsAction={<EnglishLyricsButton />}
        onChangeComposition={setComposition}
        onExit={handleExit}
        onInteractStart={onInteractStart}
        onInteractEnd={onInteractEnd}
      />

      {/* Main Composition */}
      <div data-immersive-stage className="relative z-10 my-2 min-h-0 overflow-y-auto">
        <div className="flex min-h-full items-center justify-center">
        {isCinematicStyle(animationConfig.style) ? (
          <div className="cinematic-immersive-stage w-full">
            {renderLyricsOrState(animationConfig.fontSizePx, composition === "split" ? "left" : "center")}
          </div>
        ) : composition === "split" && (
          <div className="w-full max-w-6xl grid grid-cols-1 md:grid-cols-12 gap-8 lg:gap-10 items-center">
            <div className="md:col-span-5 flex flex-col items-center md:items-start text-center md:text-left">
              <div className="mb-6 pr-6">
                <AlbumArtwork
                  track={track}
                  size="lg"
                  isPlaying={isPlaying}
                  showVinyl
                />
              </div>
              <h2 className="text-2xl lg:text-3xl font-display font-bold text-white">
                {track.title}
              </h2>
              <p className="text-sm lg:text-base text-zinc-400 mt-1">
                {track.artist}
                {track.album ? ` · ${track.album}` : ""}
              </p>
            </div>
            <div className="md:col-span-7">
              {renderLyricsOrState(
                Math.min(46, animationConfig.fontSizePx + 4),
                "left"
              )}
            </div>
          </div>
        )}

        {!isCinematicStyle(animationConfig.style) && composition === "centered" && (
          <div className="w-full max-w-4xl flex flex-col items-center text-center gap-7">
            <AlbumArtwork track={track} size="lg" isPlaying={isPlaying} />
            <div>
              <h2 className="text-2xl font-display font-bold text-white">
                {track.title}
              </h2>
              <p className="text-sm text-zinc-400 mt-0.5">
                {track.artist}
                {track.album ? ` · ${track.album}` : ""}
              </p>
            </div>
            {renderLyricsOrState(
              Math.min(44, animationConfig.fontSizePx + 4),
              "center"
            )}
          </div>
        )}

        {!isCinematicStyle(animationConfig.style) && composition === "minimal" && (
          <div className="w-full max-w-4xl flex flex-col items-center text-center gap-8">
            <p className="text-xs font-medium uppercase tracking-[0.25em] text-zinc-400">
              {track.title} — {track.artist}
            </p>
            {renderLyricsOrState(
              Math.min(54, animationConfig.fontSizePx + 10),
              "center"
            )}
          </div>
        )}
        </div>
      </div>

      <div data-immersive-transport className="relative z-20 pt-2">
      <ImmersiveControls
        visible={controlsVisible}
        status={status}
        positionMs={positionMs}
        durationMs={track.durationMs}
        accentColor={track.accentColor}
        controls={controls}
        activeStyleName={activeStyleName}
        onTogglePlay={togglePlay}
        onPrevious={prevTrack}
        onNext={nextTrack}
        onSeek={seek}
        onNextStyle={handleNextStyle}
        onInteractStart={onInteractStart}
        onInteractEnd={onInteractEnd}
      />
      </div>
    </div>
  );
};
