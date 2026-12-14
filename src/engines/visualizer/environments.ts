import type { Motion } from "./motion";

export const environments = ["Aurora","Supernova","Ocean","Midnight Drive","Analog","Eclipse"] as const;
export type Environment = typeof environments[number];
const tau = 2*Math.PI;
const fract = (n:number) => n-Math.floor(n);
const noise = Array.from({length:4096},(_,i)=>fract(Math.sin(i*731.19)*16937.33));

// Coordinates are in units of 1/600 of the viewport height.
export function landscape(c:CanvasRenderingContext2D, scene:Environment, m:Motion, reduced=false) {
  const scale=c.canvas.height/600, w=c.canvas.width/scale, x=w/2;
  const {bands:b,level:a,time:t}=m;
  const hit=reduced?0:m.hit;
  const bass=(b[1]+b[2]+b[3])/3;
  const mid=b.slice(6,23).reduce((sum,v)=>sum+v,0)/17;
  c.setTransform(scale,0,0,scale,0,0);
  function glow(px:number,py:number,r:number,color:string){
    const gradient=c.createRadialGradient(px,py,0,px,py,r);
    gradient.addColorStop(0,color);
    gradient.addColorStop(1,"transparent");
    c.fillStyle=gradient;
    c.fillRect(px-r,py-r,2*r,2*r);
  }
  function disc(px:number,py:number,r:number,color:string){
    c.beginPath();c.arc(px,py,r,0,tau);c.fillStyle=color;c.fill();
  }
  function sky(...colors:string[]){
    const g=c.createLinearGradient(0,0,0,600);
    colors.forEach((color,i)=>g.addColorStop(i/(colors.length-1),color));
    c.fillStyle=g;c.fillRect(0,0,w,600);
  }
  function stars(h:number) {
    for(let i=0;i<250;i++){
      const size=.5+noise[i]*1.3;
      c.fillStyle="rgba(220,234,255,"+(.15+.55*noise[600+i])+")";
      c.fillRect(noise[i+250]*w,noise[i+900]*h,size,size);
    }
  }
  switch(scene){
    case "Aurora":{
      sky("#03091d","#101c41","#104146","#040e1b");
      stars(480);
      c.globalCompositeOperation="lighter";
      for(let j=0;j<3;j++){
        c.beginPath();
        for(let i=-28;i<=248;i++){
          const u=i/220, p=u*7+t*.38+j*.97;
          const y=295+Math.sin(p)*(92+mid*98)+53*Math.cos(p*1.8-t*.6)+j*34;
          c.lineTo(u*w,y);
        }
        c.strokeStyle=["#52fed7","#7b76ff","#37baff"][j];
        c.save();
        for(const width of [126,72,34,12,3]){
          c.globalAlpha=(.055+.115*mid)*(width<10?1.7:1);
          c.lineWidth=width;c.stroke();
        }
        c.restore();
      }
      c.globalCompositeOperation="source-over";
      break;
    }
    case "Supernova":{
      sky("#0d0619","#1c0b27","#080612");
      glow(x,300,360+140*bass,"#e752474c");
      const expansion=1+.31*bass+.26*hit;
      for(let i=0;i<1050;i++){
        const p=noise[i]*tau, z=fract(noise[i+1100]+t*.07);
        const r=(68+z*z*Math.hypot(x,300))*expansion;
        const dx=Math.cos(p),dy=Math.sin(p);
        const end=r+1+z*(2+hit*35+bass*17);
        c.beginPath();c.moveTo(x+dx*r,300+dy*r);c.lineTo(x+dx*end,300+dy*end);
        c.strokeStyle=i%4?"#ffa176":"#bd9aff";c.lineWidth=.5+noise[i+2200]*1.8;
        c.globalAlpha=.2+z*.8;c.stroke();
      }
      c.globalAlpha=1;
      break;
    }
    case "Ocean":{
      sky("#03182f","#105578","#06142c");
      glow(w*.74,290,260,"#60dbed70");
      for(let j=0;j<44;j++){
        const z=j/38, phase=z*7+t*.78;
        c.beginPath();
        for(let i=0;i<=160;i++){
          const u=i/160;
          const y=252+z*395+(38+b[j%32]*48)*Math.sin(u*6+phase)
            +Math.cos(14*u-phase*1.2)*(12+20*b[(j+13)%32])+Math.sin(u*26+t+z*10)*6;
          c.lineTo(u*w,y);
        }
        c.strokeStyle=`rgba(99,239,255,${.27+b[j%32]*.68})`;
        c.lineWidth=1.4;c.stroke();c.lineTo(w,720);c.lineTo(0,720);
        c.fillStyle=`hsl(${196+28*z},80%,${21-16*z}%)`;c.fill();
      }
      break;
    }
    case "Midnight Drive":{
      sky("#050825","#793668","#100f22");
      stars(310);
      glow(x,310,255,"#ff635b");
      disc(x,310,60+hit*9,"#ffbc86");
      for(let i=0;i<110;i++){
        const px=w*i/110, y=320-noise[i]*(18+Math.abs(px-x)*.34);
        c.fillStyle="#12132b";c.fillRect(px,y,w/110+1,360);
        c.fillStyle="#ff94c5aa";c.fillRect(px+2,y+5,2,3);
      }
      c.fillStyle="#080c1b";c.fillRect(0,320,w,280);
      c.beginPath();c.moveTo(x,316);c.lineTo(x+490,600);c.lineTo(x-490,600);
      c.fillStyle="#20182e";c.fill();
      for(const side of [-1,1]){
        c.beginPath();c.moveTo(x,317);c.lineTo(x+side*490,600);
        c.strokeStyle=side===1?"#f177ca":"#86caff";c.lineWidth=2;c.stroke();
        for(let i=0;i<16;i++){
          const v=fract((i+t*2.3)/16), z=v**3;
          c.beginPath();c.moveTo(x+side*156*z,320+280*z);c.lineTo(x+side*178*z,320+320*z);
          c.lineWidth=.4+6*z;c.strokeStyle="#f6d7dc";c.stroke();
          const px=x+side*620*z,py=320-85*z;
          c.fillStyle="#767396";c.fillRect(px,py,3*z,365*z);
          glow(px,py,1+z*(78+hit*37),side===1?"#ff60cb":"#539cff");
          disc(px,py,1+5*z,"#fff1cf");
        }
      }
      break;
    }
    case "Analog":{
      sky("#271812","#573021","#140e15");
      glow(w*(.1+.1*Math.sin(t*.48)),275,340+a*160,"#ed7229c9");
      glow(w*.95,460,290+mid*196,"#fdbe6599");
      for(let i=0;i<34;i++){
        const y=600*fract(noise[i]+t*.026);
        disc(noise[i+100]*w,y,1+noise[i+200]*5,"#fff0cc44");
      }
      const grain=typeof document === "undefined" ? null : c.createPattern(grainTile(),"repeat");
      if(grain){
        c.save();c.translate(-Math.floor(t*121)%64,-Math.floor(t*98)%64);
        c.fillStyle=grain;c.fillRect(0,0,w+96,696);c.restore();
      }
      break;
    }
    case "Eclipse":{
      sky("#08081d","#201937","#07091a");stars(600);
      const r=166+22*a+14*hit;
      glow(x,300,r*2.4,"#8664ff");
      glow(x,300,r*1.42,"#ffd8ac");
      for(let i=0;i<5;i++){
        c.beginPath();c.arc(x,300,r+i*4,0,tau);
        c.strokeStyle=i?"#ffe1ae44":"#fff6d7";c.lineWidth=i?1:4;c.stroke();
      }
      disc(x,300,r-1,"#0c0a1b");
      const p=t*.42+.5;
      glow(x+r*Math.cos(p),300+r*Math.sin(p),61+hit*45,"#ffcc92");
      disc(x+r*Math.cos(p),300+r*Math.sin(p),5,"white");
    }
  }
}
let tile:HTMLCanvasElement | undefined;
function grainTile(){
  if(!tile){
    tile=document.createElement("canvas");tile.width=tile.height=64;
    const ctx=tile.getContext("2d")!;
    for(let i=0;i<noise.length;i++){
      ctx.fillStyle=noise[i]>.5?"rgba(255,235,207,.055)":"rgba(0,0,0,.08)";
      ctx.fillRect(i%64,Math.floor(i/64),1,1);
    }
  }
  return tile;
}
