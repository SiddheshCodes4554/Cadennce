import { useSettingsStore } from "@/stores/settingsStore";
import { ANIMATION_STYLE_META, isListeningStyle } from "./types";


export function ListeningStylePicker() {
  const selected = useSettingsStore(state => state.animationConfig.style);
  const setStyle = useSettingsStore(state => state.setStyle);
  return (
    <select aria-label="Lyric style" className="listening-select" value={selected}
      onChange={event => {
        const style = event.target.value;
        if (isListeningStyle(style)) setStyle(style);
      }}>
      {ANIMATION_STYLE_META.map(style => <option key={style.id} value={style.id}>{style.name}</option>)}
    </select>
  );
}
