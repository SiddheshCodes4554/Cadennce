import { describe, it, expect } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";
import { environments, landscape } from "@/engines/visualizer/environments";
import { Motion, demo } from "@/engines/visualizer/motion";
import { useEnvironment } from "./ReactiveScene";

function Picker(){return useEnvironment().picker}

describe("Immersive environments",()=>{
  it("keeps the album backdrop and exposes all six scenes",()=>{
    const html=renderToStaticMarkup(<Picker/>);
    expect(html).toContain("Album backdrop");
    expect(html).toContain("Music environment");
    expect(environments).toHaveLength(6);
    for(const name of environments) expect(html).toContain(name);
  });

  it.each(environments)("draws %s with a quiet and a loud input",scene=>{
    const calls:number[]=[];
    const gradient={addColorStop:()=>{}};
    const context=new Proxy({
      canvas:{width:1280,height:720},
      createLinearGradient:()=>gradient,createRadialGradient:()=>gradient,
      createPattern:()=>null,
    },{
      get(obj,key){
        if(key in obj) return Reflect.get(obj,key);
        return (...args:number[])=>{for(const n of args) if(typeof n==="number") calls.push(n)};
      }
    }) as unknown as CanvasRenderingContext2D;
    const m=new Motion();
    landscape(context,scene,m);
    const quiet=calls.splice(0);
    m.update(demo(0),.08,1,false);
    landscape(context,scene,m);
    expect(calls.every(Number.isFinite)).toBe(true);
    expect(calls).not.toEqual(quiet);
  });
});
