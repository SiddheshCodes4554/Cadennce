import React, { useEffect, useState } from "react";
import { ArrowLeft } from "lucide-react";
import { CompositionSwitcher } from "@/components/immersive/CompositionSwitcher";
import type { ImmersiveComposition } from "@/types";

interface ImmersiveHeaderProps {
  visible: boolean;
  composition: ImmersiveComposition;
  lyricsAction?: React.ReactNode;
  onChangeComposition: (comp: ImmersiveComposition) => void;
  onExit: () => void;
  onInteractStart: () => void;
  onInteractEnd: () => void;
}

export const ImmersiveHeader: React.FC<ImmersiveHeaderProps> = ({
  visible,
  composition,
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
