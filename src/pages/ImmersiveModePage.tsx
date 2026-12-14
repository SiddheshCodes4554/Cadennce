import { ReactiveScene, useEnvironment } from "@/components/immersive/ReactiveScene";
import React, { useCallback } from "react";
import { selectDisplayedLyrics, selectEnglishDisplayMode, usePlayerStore } from "@/stores/playerStore";
import { EnglishLyricsButton } from "@/components/lyrics/EnglishLyricsButton";
import { useSettingsStore } from "@/stores/settingsStore";
import { useNavigationStore } from "@/stores/navigationStore";
import { AlbumArtwork } from "@/components/ui/AlbumArtwork";
import { LyricStage } from "@/components/lyrics/LyricStage";
import { ListeningBackdrop, listeningColors } from "@/components/lyrics/ListeningBackdrop";
import { ANIMATION_STYLE_META } from "@/components/lyrics/types";
import { ListeningStylePicker } from "@/components/lyrics/ListeningStylePicker";
import { ImmersiveHeader } from "@/components/immersive/ImmersiveHeader";
import { ImmersiveControls } from "@/components/immersive/ImmersiveControls";
import { useImmersiveMode } from "@/hooks/useImmersiveMode";
import { COMPOSITIONS } from "@/components/immersive/CompositionSwitcher";
import { OutputVolume } from "@/components/immersive/OutputVolume";
import { Maximize2, Minimize2 } from "lucide-react";
import { Turntable } from "@/components/immersive/Turntable";

export const ImmersiveModePage: React.FC = () => {
  const track = usePlayerStore((s) => s.track);
  const status = usePlayerStore((s) => s.status);
  const lyrics = usePlayerStore(selectDisplayedLyrics);
  const languageMode = usePlayerStore(selectEnglishDisplayMode);
  const lyricsStatus = usePlayerStore((s) => s.lyricsStatus);
  const lyricsError = usePlayerStore((s) => s.lyricsError);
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
    setRoute("now-playing");
  }, [setRoute]);

  const handleSeekBy = useCallback(
    (deltaMs: number) => {
      if (!controls.seek) return;
      const cur = usePlayerStore.getState().positionMs;
      seek(cur + deltaMs);
    },
    [controls.seek, seek]
  );

  const {selected,picker}=useEnvironment();
  const fullDeck = composition === "vinyl-full";
  const vinyl = fullDeck || composition === "vinyl";
  const handleNextStyle = useCallback(() => {
    if (vinyl) return;
    const idx = ANIMATION_STYLE_META.findIndex(
      (s) => s.id === animationConfig.style
    );
    const next = ANIMATION_STYLE_META[(idx + 1) % ANIMATION_STYLE_META.length];
    setStyle(next.id);
  }, [animationConfig.style, setStyle, vinyl]);

  const handleNextComposition = useCallback(() => {
    const idx = COMPOSITIONS.findIndex(item => item.id === composition);
    setComposition(COMPOSITIONS[(idx + 1) % COMPOSITIONS.length].id);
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

  const connected = connectionStatus === "connected";

  return (
    <div className="listening-immersive" data-controls-visible={controlsVisible}
      data-environment={fullDeck ? undefined : selected} data-composition={composition} style={listeningColors(track)}
      onMouseMove={revealControls} onClick={revealControls} onFocusCapture={revealControls}>
      {!fullDeck && (selected ? <ReactiveScene scene={selected} playing={connected && isPlaying} controls={controlsVisible} /> : <ListeningBackdrop track={track} />)}
      <ImmersiveHeader
        visible={controlsVisible}
        composition={composition}
        lyricsAction={<>{!fullDeck && picker}{vinyl ? (
          <button type="button" className="listening-action"
            onClick={() => setComposition(fullDeck ? "vinyl" : "vinyl-full")}>
            {fullDeck ? <><Minimize2 size={16} /> Framed</> : <><Maximize2 size={16} /> Fullscreen</>}
          </button>
        ) : <><ListeningStylePicker /><EnglishLyricsButton /></>}</>}
        onChangeComposition={setComposition}
        onExit={handleExit}
        onInteractStart={onInteractStart}
        onInteractEnd={onInteractEnd}
      />

      <div className="listening-immersive-stage" data-immersive-stage>
        {vinyl ? (
          <Turntable track={connected ? track : null} playing={connected && isPlaying} />
        ) : (
          <div className="listening-immersive-composition">
            {connected && composition !== "minimal" && (
              <div className="listening-immersive-track">
                {composition === "split" && <AlbumArtwork track={track} size="hero" />}
                <div><h1 dir="auto">{track.title}</h1><p dir="auto">{track.artist}</p></div>
              </div>
            )}
            <div className="listening-immersive-lyrics" key={track.id}>
              {!connected ? <p role="status" className="listening-message">{connectionReason || "Waiting for music…"}</p> :
                lyricsStatus === "loading" ? <p role="status" className="listening-message">Finding lyrics…</p> :
                lyricsStatus === "error" ? <p role="status" className="listening-message">{lyricsError ?? "Lyrics could not be loaded."}</p> :
                <LyricStage lyrics={lyrics} languageMode={languageMode} positionMs={positionMs} isPlaying={isPlaying}
                  config={{ ...animationConfig, fontSizePx: animationConfig.fontSizePx * 1.7,
                    alignment: composition === "split" ? "left" : "center" }} />}
            </div>
          </div>
        )}
      </div>

      <div data-immersive-transport className="listening-immersive-transport">
        {fullDeck && <div className="deck-track">
          <h1 dir="auto">{connected ? track.title : "Waiting for music"}</h1>
          {connected && <p dir="auto">{track.artist}</p>}
        </div>}
        <ImmersiveControls
          visible={vinyl || controlsVisible}
          status={status}
          positionMs={positionMs}
          durationMs={connected ? track.durationMs : 0}
          accentColor={fullDeck ? "#ffb478" : "var(--listening-accent)"}
          controls={controls}
          activeStyleName={vinyl ? undefined : activeStyleName}
          onTogglePlay={togglePlay}
          onPrevious={prevTrack}
          onNext={nextTrack}
          onSeek={seek}
          onNextStyle={handleNextStyle}
          onInteractStart={onInteractStart}
          onInteractEnd={onInteractEnd}
        />
        {vinyl && <OutputVolume />}
      </div>
    </div>
  );
};
