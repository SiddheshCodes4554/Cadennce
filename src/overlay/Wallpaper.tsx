import { useEffect, useState } from "react";
import { invoke } from "@tauri-apps/api/core";
import { listen, emit } from "@tauri-apps/api/event";
import { getActiveLineIndex, getActiveWordIndex, clamp01 } from "@/engines/lyrics/timeline";
import { isTauriRuntime, type OverlaySyncPayload } from "@/services/overlay/overlayBridge";
import { listeningColors } from "@/components/lyrics/ListeningBackdrop";
import "./wallpaper.css";

type Scene = Omit<OverlaySyncPayload, "animationConfig" | "playbackSpeed" | "connectionStatus">;

export function Horizon({ track, positionMs, lyrics, languageMode, status }: Scene) {
  const lines = lyrics?.trackId === track.id && lyrics.timingPrecision !== "unsynchronized" ? lyrics.lines : [];
  const cue = lines[getActiveLineIndex(lines, positionMs)];
  const line = cue && positionMs >= cue.startTime && positionMs < cue.endTime && !cue.isInstrumental ? cue : null;
  const translated = languageMode === "translation" && line?.translation?.text;
  const text = translated || line?.text || track.title;
  const subtitle = languageMode === "bilingual" ? line?.translation?.text :
    languageMode === "romanization" ? line?.romanization : null;
  const word = line && !translated && line.words.length && !line.words.some(w => w.isEstimated)
    ? getActiveWordIndex(line, positionMs) : -1;
  const progress = clamp01(positionMs / Math.max(1, track.durationMs));
  return <div className="horizon" style={listeningColors(track)} data-playing={status === "playing"}>
    <div className="h-sky" />
    <svg className="h-land" viewBox="0 0 1600 900" preserveAspectRatio="none" aria-hidden="true">
      {Array.from({ length: 110 }, (_, i) => <circle key={i} cx={(i * 717) % 1600} cy={(i*i*31) % 610} r={.65 + i%4*.25} fill="white" opacity={.15 + i%6*.09}/>)}
      <path fill="#15132b" opacity=".38" d="M0 510L140 560 220 548 470 656 655 625 880 702 1020 639 1190 608 1330 558 1400 568 1600 475V900H0Z"/>
      <path fill="#121329" opacity=".73" d="M0 568Q210 627 300 604T690 720Q810 762 1090 668Q1220 631 1340 643L1600 526V900H0Z"/>
      <path fill="#0d1021" d="M0 611Q180 620 430 731T1000 744Q1280 700 1600 604V900H0Z"/>
      <path fill="#080916" d="M0 682Q290 770 574 780T1100 800Q1370 720 1600 692V900H0Z"/>
    </svg>
    <div className="h-copy">
      <p key={line?.id ?? track.id} dir="auto" style={{fontSize: Math.min(5.3, 29 / Math.sqrt(Math.max(1,text.length))) + "cqw"}}>
        {word >= 0 && line && line.words.map(w => w.text).join(" ").trim() === text.trim()
          ? line.words.map((w,i) => <span key={w.id} data-lit={i === word}>{i > 0 && " "}{w.text}</span>) : text}
      </p>
      {subtitle && <small dir="auto">{subtitle}</small>}
    </div>
    <footer>
      {track.artworkDataUrl && <img src={track.artworkDataUrl} alt="" />}
      <div><strong>{track.title}</strong><br/>{track.artist}
        <div className="h-time"><div style={{transform: "scaleX(" + progress + ")"}} /></div>
      </div>
    </footer>
  </div>;
}

export function WallpaperApp() {
  const [sync, setSync] = useState<OverlaySyncPayload>();
  const [position, setPosition] = useState(0);
  useEffect(() => {
    if (!isTauriRuntime()) return;
    let disposed = false;
    let timer = 0;
    const ready = listen<OverlaySyncPayload>("cadennce://sync-state", ({payload}) => {
      if (disposed) return;
      window.clearInterval(timer);
      setSync(payload);
      setPosition(payload.positionMs);
      const start = performance.now();
      if (payload.status === "playing") timer = window.setInterval(() => {
        if (!document.hidden) setPosition(payload.positionMs + (performance.now()-start)*payload.playbackSpeed);
      }, 80);
    });
    void ready.then(() => !disposed && void emit("cadennce://request-sync-state", {}));
    return () => {
      disposed = true;
      window.clearInterval(timer);
      void ready.then(stop => stop());
    };
  }, []);
  return <main className="wall-screen">{sync?.connectionStatus === "connected"
    ? <Horizon {...sync} positionMs={position} />
    : <div className="horizon"><div className="h-sky" /></div>}</main>;
}

export function WallpaperPanel(props: Scene) {
  const [active,setActive] = useState(false);
  const [busy,setBusy] = useState(false);
  const [error,setError] = useState("");
  const supported = isTauriRuntime() && navigator.userAgent.includes("Windows");
  useEffect(() => {
    if (supported) void invoke<boolean>("wallpaper",{enabled:null}).then(setActive).catch(e=>setError(String(e)));
  }, [supported]);
  async function toggle() {
    setBusy(true);
    setError("");
    try { setActive(await invoke<boolean>("wallpaper",{enabled:!active})); }
    catch(e) { setError(String(e)); }
    finally { setBusy(false); }
  }
  return <section className="wall-panel">
    <div className="wall-preview"><Horizon {...props} /></div>
    <div>
      <h2>Lyrics wallpaper</h2>
      <p>Let your album colours light up the horizon. Lyrics follow the music behind your desktop icons.</p>
      {supported && <button disabled={busy} onClick={toggle}>{busy ? "Please wait…" : active ? "Turn off wallpaper" : "Set live wallpaper"}</button>}
      <small>{supported ? "Primary display · Until you close Cadennce" : "Available in Cadennce for Windows"}</small>
      {error && <p role="alert">{error}</p>}
    </div>
  </section>;
}
