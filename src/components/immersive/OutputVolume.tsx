import { isLinuxDesktop, linuxRequest } from "@/services/linuxDesktop";
import { memo, useCallback, useEffect, useRef, useState } from "react";
import { invoke } from "@tauri-apps/api/core";
import { Volume2, VolumeX } from "lucide-react";
import { isTauriRuntime } from "@/services/overlay/overlayBridge";

type Volume = { level: number; muted: boolean };

export const OutputVolume = memo(function OutputVolume() {
  const [volume, setVolume] = useState<Volume | null>(null);
  const busy = useRef(false);
  const pending = useRef<Partial<Volume> | null>(null);

  // Only one native request at a time. Coalesce drag events and never let
  // a slow background read overwrite a more recent slider position.
  const sync = useCallback(async (change?: Partial<Volume>) => {
    if (!isLinuxDesktop && !isTauriRuntime()) return;
    if (change) {
      pending.current = { ...pending.current, ...change };
      setVolume(current => current && { ...current, ...change });
    }
    if (busy.current) return;
    busy.current = true;
    try {
      do {
        const args = pending.current ?? {};
        pending.current = null;
        const state = isLinuxDesktop ? await linuxRequest<Volume>("volume", args) : await invoke<Volume>("output_volume", args);
        if (!pending.current) setVolume(state);
      } while (pending.current);
    } catch {
      pending.current = null;
      setVolume(null);
    } finally {
      busy.current = false;
    }
  }, []);

  useEffect(() => {
    void sync();
    const timer = window.setInterval(() => void sync(), 1500);
    return () => window.clearInterval(timer);
  }, [sync]);

  const system = isLinuxDesktop ? "System" : "Windows";
  const action = (volume?.muted ? "Unmute " : "Mute ") + system + " audio";
  return (
    <div className="deck-volume" title={system + " volume affects all apps"}>
      <button type="button" disabled={!volume} aria-label={action} title={action}
        onClick={() => volume && void sync({ muted: !volume.muted })}>
        {volume?.muted || !volume?.level ? <VolumeX size={18} /> : <Volume2 size={18} />}
      </button>
      <label>{system} volume
        <input type="range" min="0" max="100" disabled={!volume} value={volume?.level ?? 0}
          onChange={e => void sync({ level: e.currentTarget.valueAsNumber })} />
      </label>
      <span>{volume ? volume.muted ? "Muted" : volume.level + "%" : "N/A"}</span>
    </div>
  );
});
