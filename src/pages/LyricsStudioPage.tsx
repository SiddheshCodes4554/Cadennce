import { TimingPicker } from "@/components/lyrics/ListeningStylePicker";
import { useEffect, useMemo, useState } from "react";
import { ListMusic, SlidersHorizontal } from "lucide-react";
import { selectDisplayedLyrics, selectEnglishDisplayMode, usePlayerStore } from "@/stores/playerStore";
import { useSettingsStore } from "@/stores/settingsStore";
import { SAMPLE_TRACKS } from "@/services/music/sampleData";
import { ANIMATION_STYLE_META, resolveStyleId } from "@/components/lyrics/types";
import { LyricStage } from "@/components/lyrics/LyricStage";
import { EnvironmentBackdrop } from "@/components/lyrics/EnvironmentBackdrop";
import { StudioCustomizer } from "@/components/lyrics/StudioCustomizer";
import { WorkspaceHeading } from "@/components/ui/WorkspaceHeading";
import { formatTimeMs, getActiveLineIndex } from "@/engines/lyrics/timeline";

import { parseLrc } from "@/engines/lyrics/lrcParser";
import { CINEMATIC_SAMPLE } from "@/services/music/cinematicSample";

const presets = [
  { name: "Acoustic session", config: { style: "editorial-print", fontFamily: "editorial", intensity: .55, alignment: "left", environment: "obsidian-grain" } },
  { name: "Club poster", config: { style: "kinetic-editorial", fontFamily: "sans", intensity: 1.15, alignment: "left", environment: "spotlight-noir" } },
  { name: "Late-night LP", config: { style: "liquid-chrome", fontFamily: "editorial", intensity: .75, alignment: "center", environment: "album-ambient" } },
] as const;

export function LyricsStudioPage() {
  const [inspector, setInspector] = useState<"style" | "timeline" | null>(null);
  const track = usePlayerStore(state => state.track);
  const [sampleIndex, choose] = useState(-2);
  const [frame, setFrame] = useState("wide");
  const [draft, setDraft] = useState("");
  const [time, scrub] = useState(0);
  const [running, play] = useState(true);
  const preview = sampleIndex !== -1;
  const current = usePlayerStore(selectDisplayedLyrics);
  const display = usePlayerStore(selectEnglishDisplayMode);
  const languageMode = preview ? "original" : display;
  const sample = useMemo(() => draft.trim() ? parseLrc("[00:00.00]" + draft.trim(), {trackId:"draft",durationMs:6500})
    : SAMPLE_TRACKS[sampleIndex]?.lyrics ?? CINEMATIC_SAMPLE, [draft,sampleIndex]);
  const lyrics = preview ? sample : current;
  const livePlaying = usePlayerStore(state => !preview && state.status === "playing");
  const playing = preview ? running : livePlaying;
  const livePosition = usePlayerStore(state => preview ? 0 : state.positionMs);
  const position = preview ? time : livePosition;
  const seekLive = usePlayerStore(state => state.seek);
  const seek = preview ? scrub : seekLive;
  const canSeek = usePlayerStore(state => preview || state.controls.seek);
  useEffect(() => {
    if (!preview || !running) return;
    let last = performance.now();
    const tick = () => {
      const now = performance.now(), elapsed = now - last;
      last = now;
      if (!document.hidden) scrub(value => (value + elapsed) % Math.max(1,sample.duration));
    };
    let timer: number | undefined;
    const schedule = () => {
      clearInterval(timer);
      last = performance.now();
      if (!document.hidden) timer = window.setInterval(tick, 1000 / 30);
    };
    schedule();
    document.addEventListener("visibilitychange", schedule);
    return () => { clearInterval(timer); document.removeEventListener("visibilitychange", schedule); };
  }, [preview,running,sample]);
  const config = useSettingsStore(state => state.animationConfig);
  const update = useSettingsStore(state => state.updateAnimationConfig);
  const setStyle = useSettingsStore(state => state.setStyle);
  const active = lyrics ? getActiveLineIndex(lyrics.lines, position) : -1;
  const hasTiming = lyrics?.timingPrecision !== "unsynchronized";

  return <div className="workspace-scroll"><div className="workspace-content">
    <WorkspaceHeading title="Lyrics Studio" description="Preview and adjust the lyric style used during playback." />
    <div className="studio-toolbar">
      <label>Sample track<select value={sampleIndex} onChange={event => { choose(Number(event.target.value)); scrub(0); setDraft(""); }}>
        <option value={-2}>Practice loop</option><option value={-1}>Current playback</option>
        {SAMPLE_TRACKS.map(({ track: sample }, index) => <option key={sample.id} value={index}>{sample.title}</option>)}
      </select></label>
      <label>Lyric style<select value={config.style} onChange={event => setStyle(resolveStyleId(event.target.value))}>
        {ANIMATION_STYLE_META.map(style => <option key={style.id} value={style.id}>{style.name}</option>)}
      </select></label>
      <label>Timing<TimingPicker /></label>
      <label>Preset<select value="" onChange={event => {
        const preset = presets.find(item => item.name === event.target.value);
        if (preset) update(preset.config);
      }}><option value="">Choose a preset</option>{presets.map(item => <option key={item.name}>{item.name}</option>)}</select></label>
      <label>Frame<select value={frame} onChange={e=>setFrame(e.target.value)}><option value="wide">Wide</option><option value="square">Square</option><option value="overlay">Overlay</option></select></label>
      <div className="studio-inspector-switch">
        <button type="button" className="listening-action" aria-pressed={inspector === "style"}
          onClick={() => setInspector(inspector === "style" ? null : "style")}><SlidersHorizontal size={16} />Customize</button>
        <button type="button" className="listening-action" aria-pressed={inspector === "timeline"}
          onClick={() => setInspector(inspector === "timeline" ? null : "timeline")}><ListMusic size={16} />Timeline</button>
      </div>
    </div>
    {preview && <div className="sleeve-tools rehearsal">
      <input aria-label="Practice lyric" placeholder="Type a practice lyric" value={draft} maxLength={220} onChange={e=>{setDraft(e.target.value); scrub(0)}} />
      <button type="button" className="listening-action" onClick={()=>play(!running)}>{running ? "Pause" : "Play"}</button>
      <input aria-label="Scrub practice lyrics" type="range" min={0} max={sample.duration-1} value={time} onChange={e=>scrub(e.target.valueAsNumber)} />
      <time>{formatTimeMs(time)}</time>
    </div>}
    <div className="studio-workbench" data-inspector={inspector !== null}>
      <div className="studio-live" data-frame={frame}>
        <EnvironmentBackdrop environment={config.environment} track={track} blurAmount={config.blurAmount} backgroundOpacity={config.backgroundOpacity} />
        <div className="studio-live-lyrics" key={track.id}>
          <LyricStage compact={frame === "overlay"} transparent={frame === "overlay"} lyrics={lyrics} languageMode={languageMode} positionMs={position} isPlaying={playing} config={config} />
        </div>
      </div>
      {inspector === "style" && <StudioCustomizer onClose={() => setInspector(null)} />}
      {inspector === "timeline" && <aside className="studio-inspector" aria-label="Lyric timeline">
        <h2>Lyric timeline</h2>
        {lyrics?.lines.length ? <ul>{lyrics.lines.map((line, index) => <li key={line.id}>
          <button type="button" aria-current={index === active && hasTiming || undefined} disabled={!canSeek || !hasTiming} onClick={() => seek(line.startTime)}>
            {hasTiming && <time>{formatTimeMs(line.startTime)}</time>}<span dir="auto">{line.text}</span>
          </button>
        </li>)}</ul> : <p className="workspace-empty">No lyric lines available.</p>}
      </aside>}
    </div>
  </div></div>;
}
