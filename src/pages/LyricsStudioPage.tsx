import { useState } from "react";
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

const presets = [
  { name: "Acoustic session", config: { style: "ink-bloom", fontFamily: "editorial", intensity: .55, alignment: "left", environment: "obsidian-grain" } },
  { name: "Club poster", config: { style: "kinetic-poster", fontFamily: "sans", intensity: 1.15, alignment: "left", environment: "spotlight-noir" } },
  { name: "Late-night LP", config: { style: "spindle", fontFamily: "editorial", intensity: .75, alignment: "center", environment: "album-ambient" } },
] as const;

export function LyricsStudioPage() {
  const [inspector, setInspector] = useState<"style" | "timeline" | null>(null);
  const track = usePlayerStore(state => state.track);
  const sampleIndex = usePlayerStore(state => state.providerMode === "simulator" ? state.trackIndex : -1);
  const lyrics = usePlayerStore(selectDisplayedLyrics);
  const languageMode = usePlayerStore(selectEnglishDisplayMode);
  const playing = usePlayerStore(state => state.status === "playing");
  const position = usePlayerStore(state => state.positionMs);
  const seek = usePlayerStore(state => state.seek);
  const canSeek = usePlayerStore(state => state.controls.seek);
  const selectSample = usePlayerStore(state => state.selectSampleTrack);
  const config = useSettingsStore(state => state.animationConfig);
  const update = useSettingsStore(state => state.updateAnimationConfig);
  const setStyle = useSettingsStore(state => state.setStyle);
  const active = lyrics ? getActiveLineIndex(lyrics.lines, position) : -1;
  const hasTiming = lyrics?.timingPrecision !== "unsynchronized";

  return <div className="workspace-scroll"><div className="workspace-content">
    <WorkspaceHeading title="Lyrics Studio" description="Preview and adjust the lyric style used during playback." />
    <div className="studio-toolbar">
      <label>Sample track<select value={sampleIndex} onChange={event => selectSample(Number(event.target.value))}>
        {sampleIndex < 0 && <option value={-1} disabled>Current playback</option>}
        {SAMPLE_TRACKS.map(({ track: sample }, index) => <option key={sample.id} value={index}>{sample.title}</option>)}
      </select></label>
      <label>Lyric style<select value={config.style} onChange={event => setStyle(resolveStyleId(event.target.value))}>
        {ANIMATION_STYLE_META.map(style => <option key={style.id} value={style.id}>{style.name}</option>)}
      </select></label>
      <label>Preset<select value="" onChange={event => {
        const preset = presets.find(item => item.name === event.target.value);
        if (preset) update(preset.config);
      }}><option value="">Choose a preset</option>{presets.map(item => <option key={item.name}>{item.name}</option>)}</select></label>
      <div className="studio-inspector-switch">
        <button type="button" className="listening-action" aria-pressed={inspector === "style"}
          onClick={() => setInspector(inspector === "style" ? null : "style")}><SlidersHorizontal size={16} />Customize</button>
        <button type="button" className="listening-action" aria-pressed={inspector === "timeline"}
          onClick={() => setInspector(inspector === "timeline" ? null : "timeline")}><ListMusic size={16} />Timeline</button>
      </div>
    </div>
    <div className="studio-workbench" data-inspector={inspector !== null}>
      <div className="studio-live">
        <EnvironmentBackdrop environment={config.environment} track={track} blurAmount={config.blurAmount} backgroundOpacity={config.backgroundOpacity} />
        <div className="studio-live-lyrics" key={track.id}>
          <LyricStage lyrics={lyrics} languageMode={languageMode} positionMs={position} isPlaying={playing} config={config}
            onSeekLine={canSeek && hasTiming ? seek : undefined} />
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
