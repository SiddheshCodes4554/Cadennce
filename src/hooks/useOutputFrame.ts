import { useEffect, useRef } from "react";
import { invoke } from "@tauri-apps/api/core";
import { empty, type Frame } from "@/engines/visualizer/motion";

export function useOutputFrame(live:boolean, paused:boolean) {
  const frame=useRef(empty());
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

  return frame;
}
