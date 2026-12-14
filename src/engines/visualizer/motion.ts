export const styles = ["Bloom", "Eclipse", "Topography", "Stardust", "Prism", "Wormhole"] as const;
export type Style = typeof styles[number];
export type Frame = {bands:number[]; level:number; beat:number; state:string};
export const empty = (): Frame => ({bands:Array(32).fill(0), level:0, beat:0, state:"starting"});
export function demo(t:number): Frame {
  const beat = Math.exp(-9*(t%0.55));
  const swell = .56+.38*Math.sin(t*.61);
  return {level:.02+.09*swell+.09*beat, beat, state:"demo",
    bands:Array.from({length:32},(_,i)=> (.008+.08*swell*Math.sin(i*.49+t*1.3)**4 + (i<6?.22*beat:0))/(1+i*.07))};
}

const tau = Math.PI*2;
const cap = (v:number) => Math.min(1,Math.max(0,v));
export class Motion {
  bands = Array<number>(32).fill(0);
  level = 0;
  hit = 0;
  time = 0;
  energy = 0;
  hue = 226;
  get mood(){ return this.energy>.64 ? "Electric" : this.energy>.33 ? "Flowing" : "Calm"; }
  update(f:Frame, dt:number, gain:number, reduced:boolean) {
    const ease = (rate:number) => 1-Math.exp(-dt*rate);
    this.level += (cap(Math.sqrt(f.level*gain*3.6))-this.level)*ease(11);
    this.hit += (f.beat-this.hit)*ease(24);
    let treble = 0;
    for(let i=0;i<32;i++){
      const v=cap(Math.log1p(f.bands[i]*gain*65)/3.1);
      this.bands[i]+=(v-this.bands[i])*ease(v>this.bands[i]?24:7);
      if(i>=20) treble+=this.bands[i]/12;
    }
    this.energy += (cap(this.level*.73+treble*.55+this.hit*.38)-this.energy)*ease(.83);
    this.hue += (197+this.energy*146-this.hue)*ease(1.1);
    if(!reduced && this.level>.005) this.time+=dt*(.34+this.level+.5*this.hit);
  }
}

export function paint(c:CanvasRenderingContext2D,style:Style,m:Motion,reduced=false){
  const {width:w,height:h}=c.canvas;
  const unit=Math.min(w,h)/600;
  const x=w/(2*unit), y=h/(2*unit);
  const t=m.time, a=m.level, hit=reduced?0:m.hit, b=m.bands;
  const ink=(i:number,l=65,alpha=1)=>`hsla(${m.hue+i},92%,${l}%,${alpha})`;
  c.setTransform(unit,0,0,unit,w/2,h/2);
  c.globalCompositeOperation="source-over";
  const bg=c.createRadialGradient(0,0,0,0,0,Math.max(x,y));
  bg.addColorStop(0,ink(-15,8+a*6)); bg.addColorStop(1,"#05050e");
  c.fillStyle=bg; c.fillRect(-x,-y,x*2,y*2);
  c.globalCompositeOperation="lighter";
  const line=(color:string,width=1)=>{c.strokeStyle=color;c.lineWidth=width;c.stroke()};
  const wave=(p:number)=>{
    const j=30.99*(.5+.5*Math.sin(p));
    return b[Math.floor(j)]*(1-j%1)+b[Math.ceil(j)]*(j%1);
  };
  const point=(p:number,r:number)=>c.lineTo(Math.cos(p)*r,Math.sin(p)*r);
  if(style==="Bloom"){
    for(let i=0;i<55;i++){
      c.beginPath();
      const q=i/55;
      for(let j=0;j<=360;j++){
        const p=tau*j/360, twist=p+.23*Math.sin(t*.4)+q*.46;
        const r=76+q*89+a*35+hit*14+(23+28*a)*Math.sin(twist*5+t)
          + (10+b[i%32]*24)*Math.cos(3*p-t-q*4)+wave(2*p+t)*21;
        point(p,r);
      }
      line(ink(q*125-70,59,.24+.24*q),1.15);
    }
  } else if(style==="Eclipse"){
    const radius=112+a*33+hit*24;
    for(let i=0;i<288;i++){
      const p=tau*i/288;
      const v=wave(p+Math.PI/2);
      c.beginPath();point(p,radius+4);point(p,radius+9+v*(84+13*Math.sin(t*4+p*17)));
      line(ink(80*Math.sin(p+t*.3),60+v*21,.88),1.8);
    }
    for(let i=0;i<16;i++){
      c.beginPath();c.arc(0,0,radius-i*1.25,0,tau);line(ink(-35,70,.53/(i+1)),2);
    }
  } else if(style==="Topography"){
    for(let i=0;i<44;i++){
      const z=i/44;
      c.beginPath();
      for(let j=-180;j<=180;j++){
        const p=j/180, env=(1-p*p)**2;
        const ridge=60+41*Math.cos(p*6+t+z*4)+25*Math.sin(p*11-z*6-t)+wave(p*2+z)*142;
        c.lineTo(p*x,-76+z*342-env*ridge*(.46+a*.61+hit*.17));
      }
      line(ink(90-z*154,60+z*13,.63),1.35);
    }
  } else if(style==="Stardust"){
    for(let i=1;i<=1900;i++){
      const z=(i*.61803399)%1, p=i*2.271+t*(1.2-z)+z*4;
      const r=26+z*(x*1.18+hit*42)+b[i%32]*39;
      const px=Math.cos(p)*r, py=Math.sin(p)*r*.4+px*.21+Math.sin(i*67+t)*z*74;
      const size=.9+(i%9)*.28+b[i%32]*2.7;
      c.fillStyle=ink(z*133-65,60+i%27,.35+i%5*.12);
      c.fillRect(px,py,size,size);
    }
  } else if(style==="Prism"){
    const step=x/34;
    for(let i=-31;i<=31;i++){
      const v=b[Math.abs(i)], height=4+v*250;
      c.fillStyle=ink(Math.abs(i)*4-70,61+v*14);
      c.fillRect((i-.34)*step,55-height,step*.68,height);
      c.fillStyle=ink(Math.abs(i)*4-70,54,.26);
      c.fillRect((i-.34)*step,61,step*.68,height*.62);
    }
  } else {
    for(let i=0;i<32;i++){
      const z=((i+t*3)%32)/32;
      const r=14+z**2*Math.hypot(x,y)*(1.1+hit*.15);
      c.beginPath();
      for(let j=0;j<=8;j++) point(tau*j/8+z*2+t*.25,r);
      line(ink(126*z-55,67,z*.84),.8+z*2+b[i]*5);
    }
  }
}
