import React from "react";
import type { ImmersiveComposition } from "@/types";

interface CompositionSwitcherProps {
  composition: ImmersiveComposition;
  onChange: (comp: ImmersiveComposition) => void;
}

export const COMPOSITIONS: { id: ImmersiveComposition; label: string }[] = [
  { id: "split", label: "Artwork and lyrics" },
  { id: "centered", label: "Centered lyrics" },
  { id: "minimal", label: "Lyrics only" },
  { id: "vinyl", label: "Vinyl only" },
  { id: "vinyl-full", label: "Vinyl fullscreen" },
];

export const CompositionSwitcher: React.FC<CompositionSwitcherProps> = ({
  composition,
  onChange,
}) => {
  return (
    <select className="listening-select" aria-label="Immersive layout" value={composition}
      onChange={event => {
        const item = COMPOSITIONS.find(entry => entry.id === event.target.value);
        if (item) onChange(item.id);
      }}>
      {COMPOSITIONS.map((comp) => (
        <option key={comp.id} value={comp.id}>{comp.label}</option>
      ))}
    </select>
  );
};
