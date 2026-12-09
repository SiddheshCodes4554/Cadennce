import { Languages } from "lucide-react";
import { isTauriRuntime } from "@/services/overlay/overlayBridge";
import { isEnglish } from "@/services/lyrics/englishTranslation";
import { usePlayerStore } from "@/stores/playerStore";

export function EnglishLyricsButton() {
  const lyrics = usePlayerStore(state => state.lyrics);
  const status = usePlayerStore(state => state.englishLyricsStatus);
  const toggleEnglishLyrics = usePlayerStore(state => state.toggleEnglishLyrics);

  if (!lyrics?.lines.some(line => !line.isInstrumental && !line.background &&
    !isEnglish(line.language ?? lyrics.primaryLanguage)) || !isTauriRuntime()) return null;

  const label = status === "visible" ? "Hide English" : status === "hidden" ? "Show English"
    : status === "loading" ? "Translating…" : status === "error" ? "Retry English translation" : "Translate to English";
  return (
    <div className="flex flex-wrap items-center gap-2">
      <button
        type="button"
        onClick={toggleEnglishLyrics}
        disabled={status === "loading"}
        title="Uses Google Translate for lyrics without an English translation"
        className="glass-pill inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-medium text-[var(--cad-text)] enabled:cursor-pointer disabled:opacity-60"
      >
        <Languages className="size-3.5" aria-hidden="true" />
        {label}
      </button>
      <span role="status" className="text-xs text-[var(--cad-muted)]">
        {status === "error" ? "English translation is temporarily unavailable." :
          status === "unavailable" ? "No English translation was returned." : null}
      </span>
    </div>
  );
}
