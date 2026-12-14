import { memo, type CSSProperties } from "react";
import type { TrackMetadata } from "@/types";

export const modes = ["Auto", "Horizon", "Aurora", "Moonrise", "Neon rain"] as const;
export type Mode = typeof modes[number];
export const sceneKey = "cadennce.wallpaper.scene";

export function readMode(): Mode {
  const value = globalThis.localStorage?.getItem(sceneKey);
  return modes.find(mode => mode === value) ?? "Auto";
}

// Stable across playback sessions, including when the player assigns a new ID.
export function scenery(track: TrackMetadata, mode: Mode) {
  const name = [track.artist, track.title].map(s => s.trim().normalize().toLowerCase()).join("/");
  let seed = 2166136261;
  for (const char of name === "/" ? track.id : name) {
    seed = Math.imul(seed ^ char.codePointAt(0)!, 16777619) >>> 0;
  }
  return { seed, scene: mode === "Auto" ? modes[1 + seed % (modes.length - 1)] : mode };
}

export const Landscape = memo(function Landscape({scene, seed}: ReturnType<typeof scenery>) {
  let state = seed;
  const random = () => ((state = (Math.imul(1664525, state) + 1013904223) >>> 0) / 4294967296);
  const style = {
    "--orbit": (36 + random()*28) + "%",
    "--cycle": (12 + random()*12) + "s",
    "--angle": (-14 + random()*28) + "deg",
  } as CSSProperties;
  return <div className="wall-art" data-scene={scene} style={style} aria-hidden="true">
    {scene === "Horizon" && <div className="h-sky" />}
    {scene === "Aurora" && <><div className="polar-ribbon"/><div className="polar-ribbon second"/></>}
    {scene === "Moonrise" && <div className="wall-moon"/>}
    <svg className="h-land" viewBox="0 0 1600 900" preserveAspectRatio="none">
      {scene !== "Neon rain" && Array.from({length:110}, (_,i) =>
        <circle key={i} cx={random()*1600} cy={random()*610} r={.65 + i%4*.25} fill="white" opacity={.15 + i%6*.09}/>)}
      {(scene === "Horizon" || scene === "Aurora") && <>
      <path fill="#15132b" opacity=".38" d="M0 510L140 560 220 548 470 656 655 625 880 702 1020 639 1190 608 1330 558 1400 568 1600 475V900H0Z"/>
      <path fill="#121329" opacity=".73" d="M0 568Q210 627 300 604T690 720Q810 762 1090 668Q1220 631 1340 643L1600 526V900H0Z"/>
      <path fill="#0d1021" d="M0 611Q180 620 430 731T1000 744Q1280 700 1600 604V900H0Z"/>
      <path fill="#080916" d="M0 682Q290 770 574 780T1100 800Q1370 720 1600 692V900H0Z"/>
      </>}
      {scene === "Moonrise" && <>
        <path fill="#09142d" d="M0 510Q180 530 350 621L560 653H1050Q1300 598 1600 540V900H0Z"/>
        <rect y="650" width="1600" height="250" fill="#081529"/>
        {Array.from({length:100}, (_,i) => <rect key={i} x={random()*1600} y={650+random()*250}
          width={12+random()*110} height="1.6" fill="#83ccff" opacity={random()*.24}/>)}
      </>}
      {scene === "Neon rain" && <>
        <defs><pattern id="lit-windows" width="26" height="42" patternUnits="userSpaceOnUse">
          <path d="M2 3h6v3H2zM13 3h6v3h-6zM2 24h6v3H2z" fill="var(--sun)" opacity=".56"/>
          <path d="M13 14h6v3h-6zM13 35h6v3h-6z" fill="#89dcff" opacity=".55"/>
        </pattern></defs>
        {Array.from({length:64}, (_,i) => {
          const x = (i%32)*52;
          const y = 710 - Math.abs(x-800)*.24 - random()*164 + (i<32 ? 0:110);
          const width = 36+random()*55;
          return <g key={i} transform={`translate(${x} ${y})`} opacity={i < 32 ? .55 : 1}>
            <rect width={width} height="550" fill="#0b0b20"/>
            <rect width={width} height={Math.max(0, 740-y)} fill="url(#lit-windows)" opacity={.25+random()*.75}/>
            {i%3===0 && <path d="M6 4V117" stroke={i%2?"#ff649d":"#67dcff"} strokeWidth="3"/>}
          </g>;
        })}
      </>}
    </svg>
    {scene === "Moonrise" && <div className="moon-ripples"/>}
    {scene === "Neon rain" && <div className="wall-rain"/>}
  </div>;
});
