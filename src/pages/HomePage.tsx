import { useState } from "react";
import { ArrowUp, ArrowDown, Disc3, Mic2, Bookmark, Clock3, Heart, Music2, Play, Trash2 } from "lucide-react";
import { NowPlayingScene } from "@/components/player/NowPlayingScene";
import { AlbumArtwork } from "@/components/ui/AlbumArtwork";
import { usePlayerStore } from "@/stores/playerStore";
import { useLibraryStore } from "@/stores/libraryStore";
import { SAMPLE_TRACKS } from "@/services/music/sampleData";
import { formatTimeMs } from "@/engines/lyrics/timeline";

export function HomePage() {
  return <div className="listening-page"><NowPlayingScene /></div>;
}

export function QueuePage() {
  const track = usePlayerStore(state => state.track);
  const simulator = usePlayerStore(state => state.providerMode === "simulator");
  const order = usePlayerStore(state=>state.sampleOrder);
  const move = usePlayerStore(state=>state.moveSample);
  const selectSample = usePlayerStore(state => state.selectSampleTrack);
  return <div className="workspace-scroll"><div className="workspace-content">
    <header className="workspace-heading"><h1>Queue</h1></header>
    {!simulator && <p className="workspace-empty">Windows apps manage their own queues. Open your player to change the order.</p>}
    {simulator && <section className="sample-queue" aria-label="Sample tracks">
      <h2>Sample tracks</h2>
      <ol className="queue-list">{order.map((index, slot) => {
        const sample = SAMPLE_TRACKS[index].track;
        return <li key={sample.id}><small>{String(slot+1).padStart(2,"0")}</small>
        <button type="button" key={sample.id} aria-current={sample.id === track.id || undefined} onClick={() => selectSample(index)}>
          <AlbumArtwork track={sample} size="sm" />
          <span>{sample.title}<small>{sample.artist}</small></span><Play size={14} aria-hidden="true" />
        </button>
        <button aria-label={"Move "+sample.title+" up"} disabled={!slot} onClick={()=>move(slot,slot-1)}><ArrowUp size={16}/></button>
        <button aria-label={"Move "+sample.title+" down"} disabled={slot===order.length-1} onClick={()=>move(slot,slot+1)}><ArrowDown size={16}/></button>
        </li>;
      })}</ol>
    </section>}
  </div></div>;
}

const libraryViews = [
  { id: "history", label: "History", icon: Clock3 },
  { id: "artist", label: "Artists", icon: Mic2 },
  { id: "album", label: "Albums", icon: Disc3 },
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
  const [search, setSearch] = useState("");
  const [sort, setSort] = useState<"recent" | "artist" | "title" | "album">("recent");
  const matches = (...fields: string[]) => fields.join(" ").toLocaleLowerCase().includes(search.trim().toLocaleLowerCase());
  const tracks = history.filter(t => matches(t.artist,t.title,t.album,t.sourceLabel));
  if (sort !== "recent") tracks.sort((a,b) => a[sort].localeCompare(b[sort]));
  const liked = favorites.filter(id => !search || tracks.some(t => t.id === id) || moments.some(m => m.trackId === id && matches(m.trackTitle,m.artist)));
  const saved = moments.filter(m => matches(m.trackTitle,m.artist,m.text));
  const group = (field: "album" | "artist") => {
    const groups = new Map<string, Set<string>>();
    for (const track of tracks) {
      const name = track[field] || "Unknown " + field;
      if (!groups.has(name)) groups.set(name, new Set());
      groups.get(name)!.add(track.title);
    }
    return [...groups].sort(([a],[b])=>a.localeCompare(b));
  };
  const grouped = { artist:group("artist"), album:group("album") };
  const counts = { artist:grouped.artist.length, album:grouped.album.length, history: tracks.length, favorites: liked.length, moments: saved.length };
  const empty = { artist:"Artists appear as you listen.", album:"Albums appear as you listen.", history: "Tracks appear here after you play them.", favorites: "Favorite a track in Now Playing to keep it here.", moments: "Save a lyric in Now Playing to revisit it here." };

  return <div className="workspace-scroll"><div className="workspace-content">
    <header className="workspace-heading"><h1>Library</h1><div className="sleeve-tools"><input type="search" value={search} onChange={e=>setSearch(e.target.value)} aria-label="Search library" placeholder="Search your library" />{view === "history" && <select aria-label="Sort history" value={sort} onChange={e=>setSort(e.target.value as typeof sort)}><option value="recent">Recently played</option><option value="title">Title</option><option value="artist">Artist</option><option value="album">Album</option></select>}</div></header>
    <div className="library-filters" role="group" aria-label="Library sections">
      {libraryViews.map(({ id, label, icon: Icon }) => <button key={id} type="button" aria-pressed={view === id} onClick={() => setView(id)}>
        <Icon size={17} aria-hidden="true" />{label}<span>{counts[id]}</span>
      </button>)}
    </div>
    {!counts[view] ? <p className="workspace-empty">{search ? "No matches in this section." : empty[view]}</p> : null}
    {(view === "artist" || view === "album") && <div>{grouped[view].map(([name, titles]) =>
      <details className="library-group" key={name}><summary>{name} ({titles.size})</summary>
        {[...titles].map(title=><p key={title}>{title}</p>)}</details>)}</div>}
    {view === "history" && <ul className="library-list">
      {tracks.map(item => <li key={`${item.id}-${item.playedAt}`}>
        <Music2 aria-hidden="true" /><div><strong dir="auto">{item.title}</strong><small dir="auto">{[item.artist,item.album].filter(Boolean).join(" · ")}</small></div><small>{item.sourceLabel}</small>
      </li>)}
    </ul>}
    {view === "favorites" && <ul className="library-list">
      {liked.map(id => {
        const known = history.find(item => item.id === id);
        const title = known?.title ?? moments.find(item => item.trackId === id)?.trackTitle ?? "Unknown track";
        return <li key={id}><Music2 aria-hidden="true" /><div><strong dir="auto">{title}</strong><small dir="auto">{known?.artist}</small></div>
          <button type="button" aria-label={`Remove ${title} from favorites`} onClick={() => toggleFavorite(id)}><Heart size={18} fill="currentColor" /></button>
        </li>;
      })}
    </ul>}
    {view === "moments" && <ul className="library-list">
      {saved.map(moment => <li key={moment.id}>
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
