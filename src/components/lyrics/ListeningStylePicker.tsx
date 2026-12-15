import { useSettingsStore } from "@/stores/settingsStore";
import { ANIMATION_STYLE_META, isListeningStyle } from "./types";


export function ListeningStylePicker() {
  const pins = useSettingsStore(state => state.pins);
  const selected = useSettingsStore(state => state.animationConfig.style);
  const setStyle = useSettingsStore(state => state.setStyle);
  return (
    <><select aria-label="Lyric style" className="listening-select" value={selected}
      onChange={event => {
        const style = event.target.value;
        if (isListeningStyle(style)) setStyle(style);
      }}>
      {[true, false].map(pinned => ANIMATION_STYLE_META.filter(style => pins.includes(style.id) === pinned)
        .map(style => <option key={style.id} value={style.id}>{pinned ? "\u2605 " : ""}{style.name}</option>))}
    </select><TimingPicker /></>
  );
}

export function TimingPicker() {
  const mode = useSettingsStore(state => state.animationConfig.timingMode);
  const update = useSettingsStore(state => state.updateAnimationConfig);
  return <select aria-label="Lyric timing" className="listening-select" value={mode ?? "smart"}
    title="Smart Sync follows timed lyrics. Word by Word also estimates timing for plain text."
    onChange={event => {
      const value = event.target.value;
      if (value === "smart" || value === "word" || value === "line") update({ timingMode: value });
    }}>
    <option value="smart">Smart Sync</option>
    <option value="word">Word by Word</option>
    <option value="line">Line by Line</option>
  </select>;
}
