import { clamp, turn, type Position } from "./chart";
import type { Journey } from "./voyage";

export type WalkTarget = "forge" | "inn" | "interview" | "lamps" | "";

// Keep the shoulder and the camera on the same side of each obstruction.
export function footpath(s:Journey) {
  const foot:Position={x:0,z:0};
  let phase=0,pace=0,heading=0,tilt=0;
  function reset(){
    if(s.port===0) {
      // Enter the aisle facing Nao. When the chorus fills the aisle,
      // come in from the stair instead of passing through them.
      foot.x=s.returned?-.72:-1.21;foot.z=s.returned?-4.53:-2.69;
      heading=Math.atan2(-2.87-foot.x,foot.z+5.72);tilt=-.113;
    } else {
      foot.x=-.62;foot.z=-.235;
      heading=s.returned&(1<<(s.port-1))?0:.61;tilt=-.17;
    }
    phase=pace=0;
  }
  function clear(x:number,z:number,r:number) {
    const dx=foot.x-x,dz=foot.z-z,d=Math.hypot(dx,dz);
    if(d<r){
      foot.x=x+(d>.0001?dx/d:0)*r;
      foot.z=z+(d>.0001?dz/d:1)*r;
    }
  }
  function avoid(){
    const {port,returned}=s;
    if(port===0) {
      clear(-.77,-1.55,s.signal===3?.975:.716);
      clear(.462,-1.51,1.01);
      if(returned&1)clear(-1.197,-3.22,.924);
      if(returned&2)clear(-.135,-2.85,.935);
      if(returned&4)clear(1.265,-2.93,.923);
    }else if(!(returned&(1<<(port-1))))clear(.38,-1.42,1.03);
    clear(1.121,-4.128,.685);clear(-1.22,-3.945,.395);
    for(const side of [-1,1]){
      clear(side*1.74,-4.56,.51);
      clear(side*1.741,-1.71,.715);
      clear(side*1.741,-3.134,.448);
      clear(side*1.741,-.272,.46);
      clear(side*1.995,-5.141,.688);
    }
    const width=foot.z< -5.34?1.62:1.326;
    foot.z=clamp(foot.z,-7.17,-.206);
    foot.x=clamp(foot.x,-width,width);
  }
  function move(dt:number,x:number,z:number) {
    const len=Math.hypot(x,z);
    const x0=foot.x,z0=foot.z;
    if(len){
      const k=dt*(.51+pace*1.29)/len, sn=Math.sin(heading),cs=Math.cos(heading);
      foot.x+=k*(x*cs+z*sn);
      foot.z+=k*(x*sn-z*cs);
      // Resolve contacts again where the capstan meets the handrail.
      avoid();avoid();
    }
    const dist=Math.hypot(foot.x-x0,foot.z-z0);
    pace+=(Math.min(1,dist/Math.max(.001,dt*1.38))-pace)*(1-Math.exp(-dt*12));
    phase+=dist*5.17;
  }
  return {
    reset,move,
    target():WalkTarget {
      // Looking away releases the prompt. The dock menu still offers all
      // interactions regardless of where the visitor stopped walking.
      function facing(x:number,z:number,reach:number){
        const dx=x-foot.x, dz=foot.z-z;
        const distance=Math.hypot(dx,dz);
        return distance<reach&&dx*Math.sin(heading)+dz*Math.cos(heading)>distance*.73;
      }
      if(!s.port) {
        if(facing(-2.56,-5.8,4.92))return "forge";
        if(facing(.462,-1.51,3.91))return "inn";
      }else{
        if(!(s.returned&(1<<(s.port-1)))&&facing(.38,-1.42,3.43))return "interview";
        if(facing(0,-1.71,4.8))return "lamps";
      }
      return "";
    },
    look(x:number,y:number) {
      heading=turn(heading+x*.0057);
      tilt=clamp(tilt-y*.0039,-.95,1.02);
    },
    pose(){
      const bob=s.reduced?0:Math.cos(phase)*.023*pace;
      return {x:foot.x,z:foot.z,heading,tilt,eye:2.441+bob};
    },
  };
}
