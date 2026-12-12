import { memo, useId } from "react";
import type { TrackMetadata } from "@/types";
import "./turntable.css";

interface TurntableProps {
  track: TrackMetadata | null;
  playing: boolean;
}

// The platter and tonearm share a fixed 800 × 600 coordinate system.
// Only the record spins. The spindle, light reflections and deck stay still.
export const Turntable = memo(function Turntable({ track, playing }: TurntableProps) {
  const id = useId();
  const metal = `url(#${id}-metal)`;
  const knob = `url(#${id}-knob)`;
  return (
    <figure className="turntable" data-playing={playing}
      aria-label={track ? `Vinyl record, ${track.title} by ${track.artist}` : "Turntable waiting for music"}>
      <div className="turntable-bed" aria-hidden="true" />
      <div className="turntable-platter" aria-hidden="true">
        <div className="turntable-disc">
          <div className="turntable-label">
            {track?.artworkDataUrl ? (
              <img src={track.artworkDataUrl} alt="" draggable={false} />
            ) : (
              <svg viewBox="0 0 160 160">
                <path fill="#ad461d" d="M0 92 Q35 43 80 87 T160 78V160H0Z"/>
                <path fill="#632919" d="M0 108 Q41 69 85 110 T160 97V160H0Z"/>
                <text x="80" y="48" textAnchor="middle" fontFamily="Georgia" fontStyle="italic" fontSize="23" fill="#372217">Cadennce</text>
                <text x="80" y="134" textAnchor="middle" fontFamily="monospace" fontSize="10" fill="#ffe1b4">SIDE A</text>
              </svg>
            )}
          </div>
        </div>
      </div>
      <svg className="turntable-hardware" viewBox="0 0 800 600" aria-hidden="true">
        <defs>
          <linearGradient id={id+"-metal"}>
            <stop stopColor="#515253"/><stop offset=".16" stopColor="#e7e4dd"/>
            <stop offset=".35" stopColor="#fffef5"/><stop offset=".62" stopColor="#979792"/>
            <stop offset=".9" stopColor="#626364"/><stop offset="1" stopColor="#e0ddd7"/>
          </linearGradient>
          <radialGradient id={id+"-knob"} cx=".3" cy=".2" r=".8">
            <stop stopColor="#fffdf0"/><stop offset=".5" stopColor="#b9b6ad"/>
            <stop offset=".9" stopColor="#64635e"/><stop offset="1" stopColor="#d1ccc5"/>
          </radialGradient>
        </defs>
        {[[52,52],[748,52],[52,548],[748,548]].map(([x,y]) =>
          <g key={x+"-"+y} transform={`translate(${x} ${y}) rotate(35)`}>
            <circle r="6" fill={knob} stroke="#101010" strokeWidth="2"/>
            <path d="M-3 0H3" stroke="#242426" strokeWidth="2"/>
          </g>
        )}
        <circle cx="302" cy="300" r="10" fill="#080808" />
        <circle cx="302" cy="299" r="7" fill={knob}/>
        <path d="M581 74V525" stroke="#ffffff" opacity=".1"/>
        <g fill="#111214" stroke="#08090a" strokeWidth="2">
          <circle cx="667" cy="155" r="54"/>
          <rect x="643" y="257" width="48" height="131" rx="17"/>
        </g>
        <rect x="652" y="267" width="30" height="112" rx="10" fill="none" stroke="#484749"/>
        <rect x="637" y="331" width="59" height="12" rx="4" fill={metal}/>
        <circle cx="667" cy="155" r="44" fill={knob}/>
        <circle cx="667" cy="155" r="39" fill="#1c1c1e"/>
        <g transform="translate(667 155)">
          <g className="turntable-arm">
            <path d="M0 -85V255 Q0 277 -14 292 L-31 316" stroke="#101113" strokeWidth="18" fill="none"/>
            <path d="M0 -85V255 Q0 277 -14 292 L-31 316" stroke="#a8a7a2" strokeWidth="13" fill="none"/>
            <path d="M-3 -85V255 Q-3 276 -17 290 L-34 314" stroke="#fffbee" strokeWidth="4" fill="none"/>
            <rect x="-18" y="-90" width="36" height="47" rx="4" fill={metal}/>
            <path d="M-18 -78H18M-18 -73H18M-18 -68H18M-18 -63H18" stroke="#171718" strokeWidth="2"/>
            <circle r="30" fill={metal}/><circle r="24" fill="#141516"/><circle r="16" fill={knob}/>
            <path d="M-7 0H7" stroke="#26272a" strokeWidth="3"/>
            <g transform="translate(-29 312) rotate(34)">
              <rect x="-10" y="13" width="20" height="20" rx="2" fill="#ef7441"/>
              <rect x="-15" y="-19" width="30" height="46" rx="4" fill="#242528" stroke="#656568"/>
              <path d="M14 12H39" stroke="#ccc8be" strokeWidth="5" strokeLinecap="round"/>
              <circle cy="-8" r="3" fill={knob}/><circle cy="7" r="3" fill={knob}/>
            </g>
          </g>
        </g>
        <g transform="translate(615 522)">
          <circle r="17" fill={metal}/><circle r="14" fill="#161617"/>
          <circle r="6" className="turntable-led"/>
          <text x="30" y="-1" fontFamily="Georgia" fontStyle="italic" fontSize="21" fill="#ece6d9">Cadennce</text>
          <text x="31" y="16" fontFamily="monospace" fontSize="9" letterSpacing="2" fill="#b1ada4">33 ⅓ RPM</text>
        </g>
      </svg>
    </figure>
  );
});
