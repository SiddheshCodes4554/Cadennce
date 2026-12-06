import React from "react";
import { Minus, Square, X } from "lucide-react";
import { CadennceLogo } from "@/components/ui/CadennceLogo";
import { usePlayerStore } from "@/stores/playerStore";

async function withTauriWindow(
  action: (win: {
    minimize: () => Promise<void>;
    toggleMaximize: () => Promise<void>;
    close: () => Promise<void>;
  }) => Promise<void>
) {
  try {
    const { getCurrentWindow } = await import("@tauri-apps/api/window");
    await action(getCurrentWindow());
  } catch {
    // Running in Vite browser preview without Tauri runtime
  }
}

export const TitleBar: React.FC = () => {
  const isSampleData = usePlayerStore((s) => s.providerMode === "simulator");
  const sourceLabel = usePlayerStore((s) => s.connectionStatus === "connected" ? s.track.sourceLabel : "Windows Media");

  return (
    <header
      data-tauri-drag-region
      className="h-10 shrink-0 flex items-center justify-between px-4 border-b border-[var(--cad-border)] bg-[var(--cad-ink)]/85 backdrop-blur-xl select-none z-30"
    >
      <div className="flex items-center gap-2.5 pointer-events-none">
        <CadennceLogo size={18} />
        <span className="font-editorial text-[17px] tracking-tight text-[var(--cad-text)] leading-none">
          Cadennce
        </span>
        <span className="text-[10px] font-mono-time uppercase tracking-[0.14em] text-[var(--cad-muted)] ml-1">
          · {isSampleData ? "Sample Studio" : sourceLabel}
        </span>
      </div>

      <div className="flex items-center gap-0.5" data-tauri-no-drag>
        <button
          type="button"
          aria-label="Minimize window"
          onClick={() => withTauriWindow((w) => w.minimize())}
          className="w-8 h-7 rounded-md flex items-center justify-center text-[var(--cad-muted)] hover:text-[var(--cad-text)] hover:bg-[var(--cad-pill)] transition-colors cursor-pointer"
        >
          <Minus className="w-3.5 h-3.5" />
        </button>
        <button
          type="button"
          aria-label="Maximize window"
          onClick={() => withTauriWindow((w) => w.toggleMaximize())}
          className="w-8 h-7 rounded-md flex items-center justify-center text-[var(--cad-muted)] hover:text-[var(--cad-text)] hover:bg-[var(--cad-pill)] transition-colors cursor-pointer"
        >
          <Square className="w-2.5 h-2.5" />
        </button>
        <button
          type="button"
          aria-label="Close window"
          onClick={() => withTauriWindow((w) => w.close())}
          className="w-8 h-7 rounded-md flex items-center justify-center text-[var(--cad-muted)] hover:text-rose-500 hover:bg-rose-500/15 transition-colors cursor-pointer"
        >
          <X className="w-3.5 h-3.5" />
        </button>
      </div>
    </header>
  );
};
