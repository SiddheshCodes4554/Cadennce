import { useEffect, useRef, useState } from "react";
import { invoke } from "@tauri-apps/api/core";
import { Maximize2, Minimize2, Pause, Play } from "lucide-react";
import { demo, empty, Motion, paint, styles, type Frame, type Style } from "@/engines/visualizer/motion";
import { isTauriRuntime } from "@/services/overlay/overlayBridge";
import "./visualizer.css";

function Thumbnail({name}:{name:Style}) {
  const ref=useRef<HTMLCanvasElement>(null);
  useEffect(()=>{
    const context=ref.current?.getContext("2d");
    if(!context) return;
    const motion=new Motion();
    for(let i=0;i<80;i++) motion.update(demo(i/30),1/30,1,false);
    paint(context,name,motion);
  },[name]);
  return <canvas aria-hidden="true" ref={ref} width={224} height={118}/>;
}

export function VisualizerPage(){
  const supported=isTauriRuntime() && navigator.userAgent.includes("Windows");
  const [live,setLive]=useState(supported);
  const [style,setStyle]=useState<Style>(()=>styles.find(s=>s===globalThis.localStorage?.getItem("viz.style"))??"Bloom");
  const [gain,setGain]=useState(1);
  const [paused,setPaused]=useState(false);
  const [full,setFull]=useState(false);
  const [label,setLabel]=useState("");
  const stage=useRef<HTMLDivElement>(null);
  const canvas=useRef<HTMLCanvasElement>(null);
  const readout=useRef<HTMLDivElement>(null);
  const settings=useRef({style,gain,paused});
  const motion=useRef(new Motion());
  const clock=useRef(0);
  const frame=useRef(empty());

  useEffect(()=>{
    settings.current={style,gain,paused};
    localStorage.setItem("viz.style",style);
  },[style,gain,paused]);

  useEffect(()=>{
    const change=()=>setFull(document.fullscreenElement===stage.current);
    document.addEventListener("fullscreenchange",change);
    return ()=>document.removeEventListener("fullscreenchange",change);
  },[]);

  useEffect(()=>{
    motion.current=new Motion();
  },[live]);

  useEffect(()=>{
    if(paused) return;
    frame.current=empty();
    if(!live) return;
    let disposed=false, timer=0;
    async function poll(){
      if(!document.hidden){
        try {
          const data=await invoke<Frame>("visualizer_frame");
          if(!disposed) frame.current=data;
        } catch {
          if(!disposed) frame.current={...empty(),state:"error"};
        }
      }
      if(!disposed) timer=window.setTimeout(poll,document.hidden?250:32);
    }
    void poll();
    return ()=>{disposed=true;window.clearTimeout(timer)};
  },[live,paused]);

  useEffect(()=>{
    const element=canvas.current!;
    const c=element.getContext("2d");
    if(!c) return;
    const reduce=matchMedia("(prefers-reduced-motion: reduce)");
    let id=0,last=0,lastLabel=0,dirty=true;
    const resize=new ResizeObserver(()=>{
      const scale=Math.min(devicePixelRatio,1.5,2048/Math.max(1,element.clientWidth));
      element.width=Math.max(1,Math.round(element.clientWidth*scale));
      element.height=Math.max(1,Math.round(element.clientHeight*scale));
      dirty=true;
    });
    resize.observe(element);
    function tick(now:number){
      id=requestAnimationFrame(tick);
      const opt=settings.current;
      const idle=live && motion.current.level<.001 && !frame.current.level;
      if(!dirty && now-last<(opt.paused || idle ? 180 : reduce.matches ? 100 : 16)) return;
      const dt=Math.min(.1,(now-last)/1000);
      last=now;
      dirty=false;
      const m=motion.current;
      if(!opt.paused){
        clock.current+=dt;
        if(!live) frame.current=demo(clock.current);
        m.update(frame.current,dt,opt.gain,reduce.matches);
      }
      paint(c!,opt.style,m,reduce.matches);
      readout.current?.style.setProperty("--strength",String(m.level));
      if(now-lastLabel>200){
        lastLabel=now;
        const state=frame.current.state;
        setLabel(opt.paused?"Frozen":state==="retry"?"Reconnecting to output…":state==="error"?"Audio unavailable":
          state==="starting"?"Connecting…":m.level<.01?"Waiting for audio":m.mood);
      }
    }
    id=requestAnimationFrame(tick);
    return ()=>{resize.disconnect();cancelAnimationFrame(id)};
  },[live]);

  function select(name:Style){setStyle(name)}
  function move(direction:number){select(styles[(styles.indexOf(style)+direction+styles.length)%styles.length])}
  async function fullscreen(){
    try {
      if(document.fullscreenElement) await document.exitFullscreen();
      else await stage.current?.requestFullscreen();
    } catch {setLabel("Fullscreen unavailable")}
  }
  return <div className="workspace-scroll viz"><div className="workspace-content">
    <header><h1>Visualizer</h1>
      <div className="viz-source">
        {supported && <button aria-pressed={live} onClick={()=>{setLive(true);setPaused(false)}}>System audio</button>}
        <button aria-pressed={!live} onClick={()=>{setLive(false);setPaused(false)}}>Demo</button>
      </div>
    </header>
    <div ref={stage} className="viz-stage" tabIndex={0} onKeyDown={e=>{
      if(e.key==="ArrowLeft" || e.key==="ArrowRight"){e.preventDefault();move(e.key==="ArrowRight"?1:-1)}
    }}>
      <canvas ref={canvas} aria-label={style+" music visualization"} onDoubleClick={fullscreen}/>
      <div className="viz-state" ref={readout}><i/>{live?"Output":"Demo"}{label && " · " + label}</div>
      <div className="viz-overlay">
        <div><button aria-label="Previous visual" onClick={()=>move(-1)}>‹</button>
          <strong>{style}</strong><button aria-label="Next visual" onClick={()=>move(1)}>›</button></div>
        <div><button aria-label={paused?"Resume visuals":"Freeze visuals"} onClick={()=>setPaused(!paused)}>
          {paused?<Play size={17}/>:<Pause size={17}/>}</button>
          <button aria-label={full?"Exit fullscreen":"Fullscreen"} onClick={fullscreen}>
            {full?<Minimize2 size={17}/>:<Maximize2 size={17}/>}</button></div>
      </div>
    </div>
    <div className="viz-picker">{styles.map(name=><button key={name} aria-pressed={name===style}
      onClick={()=>select(name)}><Thumbnail name={name}/>{name}</button>)}</div>
    <div className="viz-bottom">
      <p>{live?"Listens locally to all sound on your default Windows output. No audio is saved.": "Simulated audio preview. Live output is available in the Windows app."}</p>
      <label>Sensitivity <input type="range" min=".25" max="3" step=".05" value={gain}
        onChange={e=>setGain(Number(e.target.value))}/><output>{gain.toFixed(2)}×</output></label>
    </div>
  </div></div>;
}
