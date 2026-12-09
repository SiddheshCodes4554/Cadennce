import React from "react";
import { Heart, Trash2 } from "lucide-react";
import { NowPlayingScene } from "@/components/player/NowPlayingScene";
import { usePlayerStore } from "@/stores/playerStore";
import { useLibraryStore } from "@/stores/libraryStore";
import { SAMPLE_TRACKS } from "@/services/music/sampleData";
import { AlbumArtwork } from "@/components/ui/AlbumArtwork";
import { formatTimeMs } from "@/engines/lyrics/timeline";

export const HomePage: React.FC<{ view?: "home" | "now-playing" | "library" }> = ({ view = "home" }) => {
  const track = usePlayerStore(state => state.track);
  const simulator = usePlayerStore(state => state.providerMode === "simulator");
  const selectSample = usePlayerStore(state => state.selectSampleTrack);
  const seek = usePlayerStore(state => state.seek);
  const canSeek = usePlayerStore(state => state.controls.seek);
  const history = useLibraryStore(state => state.history);
  const favoriteIds = useLibraryStore(state => state.favoriteIds);
  const savedMoments = useLibraryStore(state => state.savedMoments);
  const toggleFavorite = useLibraryStore(state => state.toggleFavorite);
  const removeMoment = useLibraryStore(state => state.removeMoment);

  return (
    <div className="listening-page">
      <div className="listening-spread max-w-6xl mx-auto">
        {view === "library" ? <header className="spread-heading"><h1>Library</h1></header> : <NowPlayingScene />}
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
                Use the bookmark button in Now Playing to save a lyric.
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
                      disabled={m.trackId !== track.id || !canSeek}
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
