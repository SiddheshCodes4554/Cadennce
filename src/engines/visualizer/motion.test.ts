import { describe, it, expect } from "vitest";
import { Motion, empty, demo } from "./motion";

describe("visual response", () => {
  it("settles in silence and does not invent beat pulses", () => {
    const m = new Motion();
    for(let i=0;i<160;i++) m.update(empty(),1/30,1,false);
    expect([m.time,m.level,m.hit]).toEqual([0,0,0]);
    expect(m.mood).toBe("Calm");
  });
  it("uses audio energy for mood, and respects reduced motion", () => {
    const m = new Motion();
    const loud={...demo(0),level:.5,bands:Array(32).fill(.4)};
    for(let i=0;i<150;i++) m.update(loud,1/30,1,true);
    expect(m.mood).toBe("Electric");
    expect(m.time).toBe(0);
    for(let i=0;i<180;i++) m.update(empty(),1/30,1,false);
    expect(m.mood).toBe("Calm");
    expect(m.hit).toBeLessThan(.01);
  });
  it("sensitivity scales quiet signals",()=>{
    const soft=new Motion(), loud=new Motion();
    soft.update(demo(.4),.05,.25,false);
    loud.update(demo(.4),.05,2,false);
    expect(loud.level).toBeGreaterThan(soft.level);
    expect(loud.bands[2]).toBeGreaterThan(soft.bands[2]);
  });
});
