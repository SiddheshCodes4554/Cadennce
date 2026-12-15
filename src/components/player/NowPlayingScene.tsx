import { useRef } from "react";
import { Timer, X, AudioLines, BookmarkPlus, Heart, Maximize, SlidersHorizontal } from "lucide-react";
import { AlbumArtwork } from "@/components/ui/AlbumArtwork";
import { EnglishLyricsButton } from "@/components/lyrics/EnglishLyricsButton";
import { ListeningBackdrop, listeningColors } from "@/components/lyrics/ListeningBackdrop";
import { ListeningStylePicker } from "@/components/lyrics/ListeningStylePicker";
import { LyricStage } from "@/components/lyrics/LyricStage";
import { getActiveLineIndex } from "@/engines/lyrics/timeline";
import { useLibraryStore } from "@/stores/libraryStore";
import { useNavigationStore } from "@/stores/navigationStore";
import { selectDisplayedLyrics, selectEnglishDisplayMode, usePlayerStore } from "@/stores/playerStore";
import { useSettingsStore } from "@/stores/settingsStore";

export function NowPlayingScene() {
  const dialog = useRef<HTMLDialogElement>(null);
  const offset = usePlayerStore(state => state.lyricOffsets.get(state.track.id) ?? 0);
  const setOffset = usePlayerStore(state => state.setLyricOffset);
  const track = usePlayerStore(state => state.track);
  const status = usePlayerStore(state => state.status);
  const connected = usePlayerStore(state => state.connectionStatus === "connected");
  const connectionReason = usePlayerStore(state => state.connectionReason);
  const lyrics = usePlayerStore(selectDisplayedLyrics);
  const languageMode = usePlayerStore(selectEnglishDisplayMode);
  const lyricsStatus = usePlayerStore(state => state.lyricsStatus);
  const lyricsError = usePlayerStore(state => state.lyricsError);
  const position = usePlayerStore(state => state.positionMs);
  const selectSample = usePlayerStore(state => state.selectSampleTrack);
  const config = useSettingsStore(state => state.animationConfig);
  const setRoute = useNavigationStore(state => state.setRoute);
  const favorite = useLibraryStore(state => state.favoriteIds.includes(track.id));
  const toggleFavorite = useLibraryStore(state => state.toggleFavorite);
  const saveMoment = useLibraryStore(state => state.saveLyricMoment);

  const active = lyrics?.lines[getActiveLineIndex(lyrics.lines, position)];
  const canBookmark = active && !active.isInstrumental && lyrics?.timingPrecision !== "unsynchronized" && position >= active.startTime;

  if (!connected) return (
    <section className="listening-scene listening-empty">
      <div className="sleeve-disc"><AudioLines size={42} aria-hidden="true" /></div>
      <h1>Waiting for music</h1>
      <p>{connectionReason || "Start playback in a music app to see lyrics here."}</p>
      <button className="listening-action" type="button" onClick={() => selectSample(0)}>Play sample lyrics</button>
    </section>
  );

  return (
    <section className="listening-scene" style={listeningColors(track)} aria-labelledby="now-playing-heading">
      <ListeningBackdrop track={track} />
      <header className="listening-top">
        <h1 id="now-playing-heading">Now playing</h1>
        <div className="listening-actions">
          <button className="listening-action" type="button" onClick={() => setRoute("studio")}><SlidersHorizontal size={15} aria-hidden="true" /> Studio</button>
          <button className="listening-action listening-action-primary" type="button" onClick={() => setRoute("immersive")}><Maximize size={15} aria-hidden="true" /> Immersive</button>
        </div>
      </header>
      <div className="listening-scene-body">
        <div className="listening-score" aria-label="Lyrics">
          <div className="listening-score-tools">
            <ListeningStylePicker />
            <EnglishLyricsButton />
            {lyrics && lyrics.timingPrecision !== "unsynchronized" && <>
              <button className="listening-icon" aria-label="Adjust lyric timing" title="Adjust lyric timing"
                onClick={() => dialog.current?.showModal()}><Timer size={16}/></button>
              <dialog key={track.id} ref={dialog} className="timing-panel" aria-label="Lyric timing">
                <button className="listening-icon" aria-label="Close" onClick={() => dialog.current?.close()}><X size={16}/></button>
                <h2>Lyric timing</h2><p dir="auto">{track.title}</p>
                <output>{offset === 0 ? "Original timing" : Math.abs(offset) + " ms " + (offset < 0 ? "earlier" : "later")}</output>
                <input type="range" aria-label="Lyric delay in milliseconds" min={-5000} max={5000} step={50}
                  value={offset} onChange={e => setOffset(e.currentTarget.valueAsNumber)} />
                <div>
                  <button className="listening-action" disabled={offset <= -5000} onClick={() => setOffset(offset - 100)}>Earlier</button>
                  <button className="listening-action" disabled={!offset} onClick={() => setOffset(0)}>Reset</button>
                  <button className="listening-action" disabled={offset >= 5000} onClick={() => setOffset(offset + 100)}>Later</button>
                </div>
              </dialog>
            </>}
          </div>
          <div className="listening-score-content" key={track.id}>
            {lyricsStatus === "loading" ? <p role="status" className="listening-message">Finding lyrics…</p> :
              lyricsStatus === "error" ? <p role="status" className="listening-message">{lyricsError ?? "Lyrics could not be loaded."}</p> :
                <LyricStage lyrics={lyrics} positionMs={position} isPlaying={status === "playing"} languageMode={languageMode}
                  config={{ ...config, fontSizePx: config.fontSizePx * 1.55, alignment: "left" }} />}
          </div>
        </div>
        <div className="listening-record">
          <AlbumArtwork track={track} size="hero" />
          <div className="listening-record-copy">
            {track.album && <p className="listening-album" dir="auto">{track.album}</p>}
            <h2 dir="auto">{track.title}</h2>
            <p className="listening-artist" dir="auto">{track.artist}</p>
          </div>
          <div className="listening-record-actions">
            <button type="button" className="listening-icon" aria-label="Favorite track" aria-pressed={favorite} onClick={() => toggleFavorite(track.id)}>
              <Heart size={17} fill={favorite ? "currentColor" : "none"} aria-hidden="true" />
            </button>
            <button type="button" className="listening-icon" aria-label="Save current lyric" disabled={!canBookmark}
              onClick={() => { if (canBookmark) saveMoment(track, active.text, Math.max(0, active.startTime)); }}>
              <BookmarkPlus size={17} aria-hidden="true" />
            </button>
          </div>
        </div>
      </div>
    </section>
  );
}
