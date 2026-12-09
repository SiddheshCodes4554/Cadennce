import { useSettingsStore } from "@/stores/settingsStore";
import { ANIMATION_STYLE_META, isListeningStyle, LISTENING_STYLES } from "./types";

const styles = ANIMATION_STYLE_META.filter(style => LISTENING_STYLES.some(id => id === style.id));

export function ListeningStylePicker() {
  const selected = useSettingsStore(state => state.animationConfig.style);
  const setStyle = useSettingsStore(state => state.setStyle);
  return (
    <select aria-label="Lyric style" className="listening-select" value={selected}
      onChange={event => {
        const style = event.target.value;
        if (isListeningStyle(style)) setStyle(style);
      }}>
      {!isListeningStyle(selected) && <option value={selected}>{ANIMATION_STYLE_META.find(style => style.id === selected)?.name ?? "Current style"}</option>}
      {styles.map(style => <option key={style.id} value={style.id}>{style.name}</option>)}
    </select>
  );
}
