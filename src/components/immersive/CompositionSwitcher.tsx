import React from "react";
import type { ImmersiveComposition } from "@/types";

interface CompositionSwitcherProps {
  composition: ImmersiveComposition;
  onChange: (comp: ImmersiveComposition) => void;
}

const COMPOSITIONS: { id: ImmersiveComposition; label: string }[] = [
  { id: "split", label: "Editorial Split" },
  { id: "centered", label: "Centered Cover" },
  { id: "minimal", label: "Pure Atmosphere" },
];

export const CompositionSwitcher: React.FC<CompositionSwitcherProps> = ({
  composition,
  onChange,
}) => {
  return (
    <div className="hidden sm:flex items-center gap-1 p-1 rounded-full glass-pill">
      {COMPOSITIONS.map((comp) => (
        <button
          key={comp.id}
          type="button"
          onClick={() => onChange(comp.id)}
          className={`px-3 py-1 rounded-full text-[11px] font-medium transition-colors cursor-pointer ${
            composition === comp.id
              ? "bg-white text-zinc-950 font-semibold"
              : "text-zinc-400 hover:text-white"
          }`}
        >
          {comp.label}
        </button>
      ))}
    </div>
  );
};
