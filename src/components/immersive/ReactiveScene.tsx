import { useEffect, useRef, useState } from "react";
import { environments, landscape, type Environment } from "@/engines/visualizer/environments";
import { Motion } from "@/engines/visualizer/motion";
import { useOutputFrame } from "@/hooks/useOutputFrame";
import { isTauriRuntime } from "@/services/overlay/overlayBridge";
import "./environment.css";

export function useEnvironment(){
  const [selected, setSelected] = useState(()=>environments.find(name=>name===globalThis.localStorage?.getItem("immersive.scene")));
  const picker = <select className="listening-select" aria-label="Music environment"
    title="Reactive scenes use all sound on the default Windows output. No audio is saved."
    value={selected ?? ""} onChange={event=>{
      const scene=environments.find(name=>name===event.target.value);
      setSelected(scene);
      localStorage.setItem("immersive.scene",scene ?? "");
    }}>
    <option value="">Album backdrop</option>
    <optgroup label="Music environments">
      {environments.map(scene=><option key={scene}>{scene}</option>)}
    </optgroup>
  </select>;
  return {selected,picker};
}

export function ReactiveScene({scene,playing,controls}:{
  scene:Environment; playing:boolean; controls:boolean;
}){
  const live=isTauriRuntime() && navigator.userAgent.includes("Windows");
  const frame=useOutputFrame(live,!playing);
  const canvas=useRef<HTMLCanvasElement>(null);
  const motion=useRef(new Motion());
  const [status,setStatus]=useState("");
  useEffect(()=>{
    const el=canvas.current!;
    const ctx=el.getContext("2d");
    if(!ctx) return;
    const reduced=matchMedia("(prefers-reduced-motion: reduce)");
    let last=0,id=0,previous="";
    const draw=()=>landscape(ctx,scene,motion.current,reduced.matches);
    const resize=new ResizeObserver(()=>{
      const ratio=Math.min(devicePixelRatio,1.5,1920/Math.max(1,el.clientWidth));
      el.width=Math.max(1,Math.round(el.clientWidth*ratio));
      el.height=Math.max(1,Math.round(el.clientHeight*ratio));
      draw();
    });
    resize.observe(el);
    function tick(now:number){
      id=requestAnimationFrame(tick);
      if(document.hidden || now-last<(reduced.matches?125:32)) return;
      const input=frame.current;
      if(input.state!==previous){
        previous=input.state;
        setStatus(previous);
      }
      const dt=Math.min(.1,(now-last)/1000);
      last=now;
      if(input.level===0 && motion.current.level<.001 && motion.current.hit<.001) return;
      motion.current.update(input,dt,1,reduced.matches);
      draw();
    }
    if(playing && live) id=requestAnimationFrame(tick);
    return ()=>{resize.disconnect();cancelAnimationFrame(id)};
  },[scene,playing,live,frame]);
  return <>
    <canvas ref={canvas} className="reactive-scene" aria-hidden="true" />
    {controls && <small className="reactive-status">{!live?"Static scene · Live audio requires Windows":
      !playing?"Scene paused":status==="retry"||status==="error"?"Audio unavailable · Retrying":
      status==="live"?"Reacting to system audio":"Connecting to system audio…"}</small>}
  </>;
}
