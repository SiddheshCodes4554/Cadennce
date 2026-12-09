import { useState } from "react";
import { Bookmark, Clock3, Heart, Music2, Play, Trash2 } from "lucide-react";
import { NowPlayingScene } from "@/components/player/NowPlayingScene";
import { AlbumArtwork } from "@/components/ui/AlbumArtwork";
import { usePlayerStore } from "@/stores/playerStore";
import { useLibraryStore } from "@/stores/libraryStore";
import { SAMPLE_TRACKS } from "@/services/music/sampleData";
import { formatTimeMs } from "@/engines/lyrics/timeline";

export function HomePage() {
  const track = usePlayerStore(state => state.track);
  const simulator = usePlayerStore(state => state.providerMode === "simulator");
  const selectSample = usePlayerStore(state => state.selectSampleTrack);
  return <div className="listening-page"><div className="workspace-content">
    <NowPlayingScene />
    {simulator && <section className="sample-queue" aria-label="Sample tracks">
      <h2>Sample tracks</h2>
      <div className="sample-track-list">{SAMPLE_TRACKS.map(({ track: sample }, index) => (
        <button type="button" key={sample.id} aria-current={sample.id === track.id || undefined} onClick={() => selectSample(index)}>
          <AlbumArtwork track={sample} size="sm" />
          <span>{sample.title}<small>{sample.artist}</small></span><Play size={14} aria-hidden="true" />
        </button>
      ))}</div>
    </section>}
  </div></div>;
}

const libraryViews = [
  { id: "history", label: "History", icon: Clock3 },
  { id: "favorites", label: "Favorites", icon: Heart },
  { id: "moments", label: "Saved lyrics", icon: Bookmark },
] as const;

export function LibraryPage() {
  const [view, setView] = useState<typeof libraryViews[number]["id"]>("history");
  const trackId = usePlayerStore(state => state.track.id);
  const canSeek = usePlayerStore(state => state.controls.seek);
  const seek = usePlayerStore(state => state.seek);
  const history = useLibraryStore(state => state.history);
  const favorites = useLibraryStore(state => state.favoriteIds);
  const moments = useLibraryStore(state => state.savedMoments);
  const removeMoment = useLibraryStore(state => state.removeMoment);
  const toggleFavorite = useLibraryStore(state => state.toggleFavorite);
  const counts = { history: history.length, favorites: favorites.length, moments: moments.length };
  const empty = { history: "Tracks appear here after you play them.", favorites: "Favorite a track in Now Playing to keep it here.", moments: "Save a lyric in Now Playing to revisit it here." };

  return <div className="workspace-scroll"><div className="workspace-content">
    <header className="workspace-heading"><h1>Library</h1></header>
    <div className="library-filters" role="group" aria-label="Library sections">
      {libraryViews.map(({ id, label, icon: Icon }) => <button key={id} type="button" aria-pressed={view === id} onClick={() => setView(id)}>
        <Icon size={17} aria-hidden="true" />{label}<span>{counts[id]}</span>
      </button>)}
    </div>
    {!counts[view] ? <p className="workspace-empty">{empty[view]}</p> : null}
    {view === "history" && <ul className="library-list">
      {history.map(item => <li key={`${item.id}-${item.playedAt}`}>
        <Music2 aria-hidden="true" /><div><strong dir="auto">{item.title}</strong><small dir="auto">{item.artist}</small></div><small>{item.sourceLabel}</small>
      </li>)}
    </ul>}
    {view === "favorites" && <ul className="library-list">
      {favorites.map(id => {
        const known = history.find(item => item.id === id);
        const title = known?.title ?? moments.find(item => item.trackId === id)?.trackTitle ?? "Unknown track";
        return <li key={id}><Music2 aria-hidden="true" /><div><strong dir="auto">{title}</strong><small dir="auto">{known?.artist}</small></div>
          <button type="button" aria-label={`Remove ${title} from favorites`} onClick={() => toggleFavorite(id)}><Heart size={18} fill="currentColor" /></button>
        </li>;
      })}
    </ul>}
    {view === "moments" && <ul className="library-list">
      {moments.map(moment => <li key={moment.id}>
        <Bookmark aria-hidden="true" /><div>
          {canSeek && trackId === moment.trackId
            ? <button type="button" className="library-seek" onClick={() => seek(moment.timestampMs)} dir="auto">{moment.text}</button>
            : <strong dir="auto">{moment.text}</strong>}
          <small>{moment.trackTitle} · {formatTimeMs(moment.timestampMs)}</small>
        </div><button type="button" onClick={() => removeMoment(moment.id)} aria-label="Remove saved lyric"><Trash2 size={18} /></button>
      </li>)}
    </ul>}
  </div></div>;
}
