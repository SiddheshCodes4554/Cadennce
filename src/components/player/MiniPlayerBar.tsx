import { Pause, Play, SkipBack, SkipForward } from "lucide-react";
import { usePlayerStore } from "@/stores/playerStore";
import { useNavigationStore } from "@/stores/navigationStore";
import { formatTimeMs } from "@/engines/lyrics/timeline";
import { AlbumArtwork } from "@/components/ui/AlbumArtwork";

const speeds = [.75, 1, 1.25, 1.5];

export function MiniPlayerBar() {
  const track = usePlayerStore(state => state.track);
  const connected = usePlayerStore(state => state.connectionStatus === "connected");
  const playing = usePlayerStore(state => state.status === "playing");
  const position = usePlayerStore(state => state.positionMs);
  const speed = usePlayerStore(state => state.playbackSpeed);
  const simulator = usePlayerStore(state => state.providerMode === "simulator");
  const controls = usePlayerStore(state => state.controls);
  const toggle = usePlayerStore(state => state.togglePlay);
  const seek = usePlayerStore(state => state.seek);
  const next = usePlayerStore(state => state.nextTrack);
  const previous = usePlayerStore(state => state.prevTrack);
  const setSpeed = usePlayerStore(state => state.setPlaybackSpeed);
  const route = useNavigationStore(state => state.activeRoute);
  const navigate = useNavigationStore(state => state.setRoute);

  if (route === "immersive" || !connected) return null;
  const duration = track.durationMs;
  const current = Math.max(0, Math.min(position, duration));
  const percent = duration > 0 ? current / duration * 100 : 0;
  const PlayIcon = playing ? Pause : Play;

  return <footer className="listening-transport" aria-label="Playback controls">
    <div className="listening-transport-inner">
      <button className="transport-track" type="button" onClick={() => navigate("now-playing")}>
        <AlbumArtwork track={track} size="sm" />
        <span><strong dir="auto">{track.title}</strong><small dir="auto">{track.artist}</small></span>
      </button>
      <div className="transport-buttons">
        <button type="button" onClick={previous} disabled={!controls.previous} aria-label="Previous track"><SkipBack size={17} /></button>
        <button type="button" className="transport-play" onClick={toggle} disabled={playing ? !controls.pause : !controls.play} aria-label={playing ? "Pause" : "Play"}><PlayIcon size={18} fill="currentColor" /></button>
        <button type="button" onClick={next} disabled={!controls.next} aria-label="Next track"><SkipForward size={17} /></button>
      </div>
      <div className="transport-position">
        <time>{formatTimeMs(current)}</time>
        <input type="range" className="cadennce-slider" min={0} max={duration || 1} value={Math.round(current)}
          disabled={!controls.seek || duration <= 0} aria-label="Playback position" aria-valuetext={formatTimeMs(current)}
          onChange={event => seek(event.currentTarget.valueAsNumber)}
          style={{ background: `linear-gradient(90deg, var(--cad-accent) ${percent}%, var(--cad-border-strong) ${percent}%)` }} />
        <time>{formatTimeMs(duration)}</time>
      </div>
      {simulator && <button type="button" className="transport-speed" aria-label={`Sample playback speed ${speed} times. Change speed.`}
        onClick={() => setSpeed(speeds[(speeds.indexOf(speed) + 1) % speeds.length])}>{speed}×</button>}
    </div>
  </footer>;
}
