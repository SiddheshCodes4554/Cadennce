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
  const isSampleData = usePlayerStore((s) => s.track.isSampleData);

  return (
    <header
      data-tauri-drag-region
      className="h-10 shrink-0 flex items-center justify-between px-4 border-b border-white/[0.05] bg-[#07070a]/70 backdrop-blur-xl select-none z-30"
    >
      <div className="flex items-center gap-2.5 pointer-events-none">
        <CadennceLogo size={20} />
        <span className="font-display font-semibold text-[13px] tracking-tight text-zinc-200">
          Cadennce
        </span>
        {isSampleData && (
          <span className="ml-1 px-2 py-[1px] rounded-full text-[10px] font-medium text-amber-300/80 bg-amber-500/10 border border-amber-400/15">
            Sample Mode
          </span>
        )}
      </div>

      <div className="flex items-center gap-0.5" data-tauri-no-drag>
        <button
          type="button"
          aria-label="Minimize window"
          onClick={() => withTauriWindow((w) => w.minimize())}
          className="w-8 h-7 rounded-md flex items-center justify-center text-zinc-500 hover:text-zinc-100 hover:bg-white/[0.06] transition-colors cursor-pointer"
        >
          <Minus className="w-3.5 h-3.5" />
        </button>
        <button
          type="button"
          aria-label="Maximize window"
          onClick={() => withTauriWindow((w) => w.toggleMaximize())}
          className="w-8 h-7 rounded-md flex items-center justify-center text-zinc-500 hover:text-zinc-100 hover:bg-white/[0.06] transition-colors cursor-pointer"
        >
          <Square className="w-2.5 h-2.5" />
        </button>
        <button
          type="button"
          aria-label="Close window"
          onClick={() => withTauriWindow((w) => w.close())}
          className="w-8 h-7 rounded-md flex items-center justify-center text-zinc-500 hover:text-rose-200 hover:bg-rose-500/20 transition-colors cursor-pointer"
        >
          <X className="w-3.5 h-3.5" />
        </button>
      </div>
    </header>
  );
};
