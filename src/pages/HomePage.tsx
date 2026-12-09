import React from "react";
import {
  Sparkles,
  Maximize2,
  ArrowUpRight,
  Heart,
  BookmarkPlus,
  Trash2,
} from "lucide-react";
import { selectDisplayedLyrics, selectEnglishDisplayMode, usePlayerStore } from "@/stores/playerStore";
import { EnglishLyricsButton } from "@/components/lyrics/EnglishLyricsButton";
import { useSettingsStore } from "@/stores/settingsStore";
import { useNavigationStore } from "@/stores/navigationStore";
import { useLibraryStore } from "@/stores/libraryStore";
import { SAMPLE_TRACKS } from "@/services/music/sampleData";
import { AlbumArtwork } from "@/components/ui/AlbumArtwork";
import { LyricStage } from "@/components/lyrics/LyricStage";
import { ANIMATION_STYLE_META } from "@/components/lyrics/types";
import { formatTimeMs, getActiveLineIndex } from "@/engines/lyrics/timeline";

export const HomePage: React.FC<{ view?: "home" | "now-playing" | "library" }> = ({ view = "home" }) => {
  const track = usePlayerStore((s) => s.track);
  const status = usePlayerStore((s) => s.status);
  const lyrics = usePlayerStore(selectDisplayedLyrics);
  const languageMode = usePlayerStore(selectEnglishDisplayMode);
  const lyricsStatus = usePlayerStore((s) => s.lyricsStatus);
  const lyricsError = usePlayerStore((s) => s.lyricsError);
  const connectionStatus = usePlayerStore((s) => s.connectionStatus);
  const connectionReason = usePlayerStore((s) => s.connectionReason);
  const positionMs = usePlayerStore((s) => view === "library" ? 0 : s.positionMs);
  const simulator = usePlayerStore((s) => s.providerMode === "simulator");
  const selectSample = usePlayerStore((s) => s.selectSampleTrack);
  const seek = usePlayerStore((s) => s.seek);

  const animationConfig = useSettingsStore((s) => s.animationConfig);
  const setRoute = useNavigationStore((s) => s.setRoute);

  const history = useLibraryStore((s) => s.history);
  const favoriteIds = useLibraryStore((s) => s.favoriteIds);
  const savedMoments = useLibraryStore((s) => s.savedMoments);
  const toggleFavorite = useLibraryStore((s) => s.toggleFavorite);
  const saveLyricMoment = useLibraryStore((s) => s.saveLyricMoment);
  const removeMoment = useLibraryStore((s) => s.removeMoment);

  const isFavorite = favoriteIds.includes(track.id);
  const activeStyleMeta = ANIMATION_STYLE_META.find(
    (s) => s.id === animationConfig.style
  );

  const activeLine =
    lyrics && lyrics.lines.length > 0
      ? lyrics.lines[getActiveLineIndex(lyrics.lines, positionMs)]
      : null;

  return (
    <div className="relative h-full w-full overflow-y-auto px-8 lg:px-14 pt-8 pb-32">
      <div className="listening-spread max-w-6xl mx-auto">
        <header className="spread-heading"><h1>{view === "library" ? "Library" : view === "now-playing" ? "Now playing" : "Listening room"}</h1><span>{view === "library" ? history.length + " recent tracks" : status === "playing" ? "Playing" : "On deck"}</span></header>
        {/* Editorial Hero Spread */}
        {view !== "library" && connectionStatus !== "connected" && <section className="waiting-sleeve">
          <div className="waiting-record" aria-hidden="true" />
          <div><h2 className="font-editorial text-4xl">Waiting for music</h2>
            <p className="text-[var(--cad-muted)] my-3">{connectionReason}</p>
            <button className="glass-pill px-4 py-2 text-sm" type="button" onClick={() => selectSample(0)}>Play sample lyrics</button>
          </div>
        </section>}
        {view !== "library" && connectionStatus === "connected" && <section className="grid grid-cols-1 md:grid-cols-12 gap-8 lg:gap-14 items-center pt-2">
          {/* Left: Cover Art & Typographic Metadata */}
          <div className="md:col-span-5 flex flex-col items-center md:items-start text-center md:text-left">
            <div className="cover-wrap">
              <AlbumArtwork
                track={track}
                size="hero"
                isPlaying={status === "playing"}

              />
            </div>

            <div className="space-y-1.5 max-w-sm">
              <div className="flex items-center justify-center md:justify-start gap-2 text-[11px] font-mono-time uppercase tracking-[0.16em] text-[var(--cad-muted)]">
                <span>{track.album || "Single"}</span>
                {track.year && (
                  <>
                    <span>·</span>
                    <span>{track.year}</span>
                  </>
                )}
              </div>

              <h2 className="text-4xl lg:text-5xl font-editorial tracking-tight text-[var(--cad-text)] leading-[1.06]">
                {track.title}
              </h2>

              <p className="text-sm text-[var(--cad-muted)] font-medium">
                {track.artist}
              </p>
            </div>

            <div className="mt-6 flex flex-wrap items-center justify-center md:justify-start gap-2">
              <button
                type="button"
                onClick={() => setRoute("studio")}
                className="px-3.5 py-1.5 rounded-full glass-pill text-xs font-medium text-[var(--cad-text)] flex items-center gap-1.5 cursor-pointer"
              >
                <Sparkles className="w-3.5 h-3.5 text-[var(--cad-accent)]" />
                <span>{activeStyleMeta?.name ?? "Cinema"}</span>
                <ArrowUpRight className="w-3 h-3 text-[var(--cad-muted)]" />
              </button>

              <button
                type="button"
                onClick={() => setRoute("immersive")}
                className="px-3.5 py-1.5 rounded-full glass-pill text-xs font-medium text-[var(--cad-text)] flex items-center gap-1.5 cursor-pointer"
              >
                <Maximize2 className="w-3.5 h-3.5" />
                <span>Immersive</span>
              </button>

              <button
                type="button"
                onClick={() => toggleFavorite(track.id)}
                aria-label={isFavorite ? "Remove from favorites" : "Add to favorites"}
                title={isFavorite ? "Favorited" : "Favorite track"}
                className={`p-2 rounded-full glass-pill cursor-pointer ${
                  isFavorite
                    ? "text-[var(--cad-secondary)]"
                    : "text-[var(--cad-muted)] hover:text-[var(--cad-text)]"
                }`}
              >
                <Heart
                  className={`w-3.5 h-3.5 ${isFavorite ? "fill-current" : ""}`}
                />
              </button>

              {activeLine && !activeLine.isInstrumental && (
                <button
                  type="button"
                  onClick={() =>
                    saveLyricMoment(track, activeLine.text, activeLine.startTime)
                  }
                  aria-label="Save current lyric moment"
                  title="Save current lyric moment"
                  className="p-2 rounded-full glass-pill text-[var(--cad-muted)] hover:text-[var(--cad-text)] cursor-pointer"
                >
                  <BookmarkPlus className="w-3.5 h-3.5" />
                </button>
              )}
              <EnglishLyricsButton />
            </div>
          </div>

          {/* Right: Live Synchronized Lyrics */}
          <div className="live-proof md:col-span-7 flex flex-col items-stretch justify-center">
            <div className="proof-caption"><span>Now playing</span><span>{formatTimeMs(positionMs)} / {formatTimeMs(track.durationMs)}</span></div>
            {lyricsStatus === "loading" ? (
              <p className="text-sm text-[var(--cad-muted)] animate-pulse">
                Searching LRCLIB for synchronized lyrics...
              </p>
            ) : lyricsStatus === "error" ? (
              <p className="text-sm text-rose-400">
                {lyricsError ?? "Unable to retrieve lyrics."}
              </p>
            ) : (
              <LyricStage
                lyrics={lyrics}
                languageMode={languageMode}
                positionMs={positionMs}
                isPlaying={status === "playing"}
                config={{
                  ...animationConfig,
                  fontSizePx: Math.min(58, animationConfig.fontSizePx * 1.35),
                  alignment: "left",
                }}
                onSeekLine={seek}
              />
            )}
          </div>
        </section>}

        {/* Editorial Two-Column Listening Log & Saved Moments */}
        {view !== "now-playing" && <section className="pt-8 border-t border-[var(--cad-border)] grid grid-cols-1 md:grid-cols-2 gap-10">
          {/* Recently Played */}
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <h2 className="text-[11px] font-mono-time uppercase tracking-[0.18em] text-[var(--cad-muted)]">
                Listening History
              </h2>
              <span className="text-[11px] font-mono-time text-[var(--cad-muted)]">
                {history.length}
              </span>
            </div>

            {history.length === 0 ? (
              <p className="text-xs text-[var(--cad-muted)] py-2">
                Played tracks will appear here automatically.
              </p>
            ) : (
              <ul className="divide-y divide-[var(--cad-border)]">
                {history.slice(0, view === "library" ? history.length : 5).map((item) => (
                  <li
                    key={`${item.id}-${item.playedAt}`}
                    className="py-2.5 flex items-center justify-between gap-4"
                  >
                    <div className="min-w-0">
                      <p className="text-sm font-medium text-[var(--cad-text)] truncate">
                        {item.title}
                      </p>
                      <p className="text-xs text-[var(--cad-muted)] truncate">
                        {item.artist}
                      </p>
                    </div>
                    <span className="text-[10px] font-mono-time uppercase text-[var(--cad-muted)] shrink-0">
                      {item.sourceLabel}
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </div>

          {/* Saved Lyric Moments */}
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <h2 className="text-[11px] font-mono-time uppercase tracking-[0.18em] text-[var(--cad-muted)]">
                Saved Lyric Moments
              </h2>
              <span className="text-[11px] font-mono-time text-[var(--cad-muted)]">
                {savedMoments.length}
              </span>
            </div>

            {savedMoments.length === 0 ? (
              <p className="text-xs text-[var(--cad-muted)] py-2">
                Use the bookmark button above while listening to save a verse.
              </p>
            ) : (
              <ul className="divide-y divide-[var(--cad-border)]">
                {savedMoments.slice(0, view === "library" ? savedMoments.length : 4).map((m) => (
                  <li
                    key={m.id}
                    className="py-2.5 flex items-start justify-between gap-3"
                  >
                    <button
                      type="button"
                      onClick={() => {
                        if (m.trackId === track.id) seek(m.timestampMs);
                      }}
                      disabled={m.trackId !== track.id}
                      className="text-left min-w-0 group enabled:cursor-pointer"
                    >
                      <p className="font-editorial italic text-base text-[var(--cad-text)] group-hover:text-[var(--cad-accent)] transition-colors leading-snug">
                        &ldquo;{m.text}&rdquo;
                      </p>
                      <p className="text-[11px] font-mono-time text-[var(--cad-muted)] mt-0.5">
                        {m.trackTitle} · {formatTimeMs(m.timestampMs)}
                      </p>
                    </button>
                    <button
                      type="button"
                      onClick={() => removeMoment(m.id)}
                      aria-label="Remove saved moment"
                      className="p-1 text-[var(--cad-muted)] hover:text-rose-400 cursor-pointer shrink-0"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </section>}
        {view === "now-playing" && simulator && <section className="next-tracks">
          <h2 className="font-editorial text-3xl">Up next</h2>
          {Array.from({ length: SAMPLE_TRACKS.length - 1 }, (_, offset) => {
            const current = SAMPLE_TRACKS.findIndex(entry => entry.track.id === track.id);
            const index = (current + offset + 1) % SAMPLE_TRACKS.length;
            const next = SAMPLE_TRACKS[index].track;
            return <button type="button" key={next.id} onClick={() => selectSample(index)}>
              <AlbumArtwork track={next} size="sm" /><span>{next.title}<small>{next.artist}</small></span>
              <span className="font-mono-time">{formatTimeMs(next.durationMs)}</span>
            </button>;
          })}
        </section>}
        {view === "library" && <section className="favorites-list">
          <h2 className="font-editorial text-3xl">Favorites</h2>
          {favoriteIds.length === 0 && <p className="text-sm text-[var(--cad-muted)]">Favorite a track in Now Playing to keep it here.</p>}
          {favoriteIds.map(id => {
            const item = history.find(entry => entry.id === id) ?? savedMoments.find(entry => entry.trackId === id);
            const title = item && ("title" in item ? item.title : item.trackTitle);
            return <div key={id}><span>{title || id}</span><button type="button" aria-label={"Remove " + (title || id) + " from favorites"} onClick={() => toggleFavorite(id)}><Heart size={16} fill="currentColor" /></button></div>;
          })}
        </section>}
      </div>
    </div>
  );
};
