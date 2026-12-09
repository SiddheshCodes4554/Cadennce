import React, { useEffect, useState } from "react";
import { ArrowLeft } from "lucide-react";
import { CompositionSwitcher } from "@/components/immersive/CompositionSwitcher";
import type { ImmersiveComposition, TimingPrecision } from "@/types";

interface ImmersiveHeaderProps {
  visible: boolean;
  composition: ImmersiveComposition;
  timingPrecision?: TimingPrecision;
  sourceLabel?: string;
  lyricsAction?: React.ReactNode;
  onChangeComposition: (comp: ImmersiveComposition) => void;
  onExit: () => void;
  onInteractStart: () => void;
  onInteractEnd: () => void;
}

export const ImmersiveHeader: React.FC<ImmersiveHeaderProps> = ({
  visible,
  composition,
  timingPrecision,
  sourceLabel,
  lyricsAction,
  onChangeComposition,
  onExit,
  onInteractStart,
  onInteractEnd,
}) => {
  const [now, setNow] = useState(() => new Date());

  useEffect(() => {
    const id = setInterval(() => setNow(new Date()), 1000);
    return () => clearInterval(id);
  }, []);

  const timeString = now.toLocaleTimeString([], {
    hour: "2-digit",
    minute: "2-digit",
  });
  const dateString = now.toLocaleDateString([], {
    weekday: "long",
    month: "long",
    day: "numeric",
  });

  return (
    <div className="listening-immersive-header">
      <div
        onMouseEnter={onInteractStart}
        onMouseLeave={onInteractEnd}
        className={`flex flex-wrap items-center gap-2 transition-opacity duration-300 ${
          visible ? "opacity-100" : "opacity-0 pointer-events-none focus-within:opacity-100 focus-within:pointer-events-auto"
        }`}
      >
        <button
          type="button"
          onClick={onExit}
          className="listening-action"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          Exit
          <span className="hidden md:inline text-[10px] text-zinc-500 ml-1">
            Esc
          </span>
        </button>

        <CompositionSwitcher
          composition={composition}
          onChange={onChangeComposition}
        />
        {lyricsAction}

        {(sourceLabel || timingPrecision) && (
          <span className="hidden lg:inline-block px-2.5 py-1 rounded-full text-[10px] font-mono-time uppercase tracking-wider bg-white/[0.04] text-zinc-400 border border-white/[0.06]">
            {[sourceLabel, timingPrecision ? `${timingPrecision} sync` : null]
              .filter(Boolean)
              .join(" · ")}
          </span>
        )}
      </div>

      <div className="text-right select-none shrink-0">
        <p className="font-mono-time text-xl sm:text-2xl tracking-tight text-white">
          {timeString}
        </p>
        <p className="text-xs text-zinc-400 mt-0.5">{dateString}</p>
      </div>
    </div>
  );
};
