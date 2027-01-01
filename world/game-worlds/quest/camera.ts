import * as T from "three";
import { createCameraRig } from "../../src/lib/game-studio/worlds/engine/camera";
import { at, clamp, constrain, harbours, turn } from "./chart";
import type { Journey } from "./voyage";
import { tide } from "./water";
import { footpath } from "./footpath";

export function viewpoint(camera:T.PerspectiveCamera,s:Journey) {
  const eye=new T.Vector3(),aim=new T.Vector3();
  const damping={follow:.16,turn:.116};
  const rig=createCameraRig(camera,damping);
  const feet=footpath(s);
  let orbit=0, azimuth=0, height=0, idle=0, last="", visible=.725, entered=0;
  function pose(dt:number){
    const port=s.port, fight=s.page==="fight"||s.page==="lost";
    const scene=s.page==="sea"?"sea":s.page==="walk"?"walk":fight?"fight":"pier";
    const cut=scene!==last;
    if(cut){azimuth=orbit=height=idle=0;last=scene;feet.reset();}
    // A Cartesian spring cuts across the circle on fast reverse drags.
    // Put the inertia on angular travel and keep the optic on the hull.
    damping.follow=scene==="sea"?.024:scene==="walk"?.013:.104;
    damping.turn=scene==="sea"?.014:scene==="walk"?.041:.086;
    const narrow=camera.aspect<.9, wide=Math.max(1,.96/camera.aspect);
    const size=clamp(wide,1,1.58);
    if(scene==="walk"){
      const step=feet.pose();
      const p=at(port,step.x,step.z);
      const q=at(port,step.x+Math.sin(step.heading)*2,step.z-Math.cos(step.heading)*2);
      eye.set(p.x,step.eye,p.z);
      aim.set(q.x,step.eye+2*Math.tan(step.tilt),q.z);
    }else if(scene==="sea"){
      if(idle>0)idle-=dt;
      else if(s.sail){ orbit=T.MathUtils.damp(orbit,0,1.84,dt);height=T.MathUtils.damp(height,0,1.6,dt); }
      const delta=turn(orbit-azimuth);
      const swing=clamp(delta*(1-Math.exp(-dt*10.1)),-5.15*dt,5.15*dt);
      azimuth=dt===0?orbit:turn(azimuth+swing);
      const a=s.heading+azimuth,c=Math.cos(a),v=Math.sin(a);
      // The camera passes the moving bow on an orbit. Lengthen the arm
      // toward the reciprocal heading so the stem stays inside the frame.
      const reverse=(1-Math.cos(azimuth))*.5;
      const leeway=narrow?0:.94*(1-reverse)**3/(1+.074*s.speed);
      const pull=(8.46-leeway+s.speed*.053+reverse*(.65+s.speed*.21))*(narrow?1.55:1);
      const offset=narrow?-.22+1.61*reverse:-2.78+.265*leeway+5.96*reverse*reverse;
      const bob=s.reduced?0:tide(s.x,s.z,s.time)*.42;
      const shoulder=narrow?0:.43*leeway;
      eye.set(s.x-v*pull+(offset+shoulder)*c,3.89-.196*leeway+height+bob+reverse*.47,
        s.z+c*pull+(offset+shoulder)*v);
      constrain(eye,.67);
      const side=narrow?offset:offset*.32+shoulder;
      aim.set(s.x+v*4.54+side*c,1.66+bob,s.z-c*4.54+side*v);
    }else{
      const home=port===0, deep=port===4;
      const market=s.page==="forge",lamps=s.page==="lamps", close=s.page==="interview";
      const gift=s.page==="offer";
      let side=home?.16:1.11,up=2.8,out=4.76,tx=0,ty=1.35,tz=-2.14;
      if(home){
        const stall=!s.returned&&s.page==="pier";
        side=stall?-2.63:.16;out=stall?3.87:3.66;up=stall?2.68:2.57;
        tx=stall?(narrow?-1.24:-.81):0;ty=1.16;
      }
      if(close){
        // Solve the extreme sight lines for the actual space above the
        // dialogue. The greeting must survive a wrapped translation.
        const free=clamp(visible,.47,.79);
        const scale=Math.tan(camera.fov*Math.PI/360);
        const top=Math.atan((1-2*Math.min(.15,free*.195))*scale);
        const bottom=Math.atan((1-2*(free-(narrow?.066:.043)))*scale);
        const span=2.03;
        const ease=s.reduced?0:T.MathUtils.smootherstep(s.time-entered,.17,3.7);
        const breath=s.reduced?0:Math.sin((s.time-entered)*1.54);
        const arm=span/(2*Math.tan((top-bottom)*.5))+.042*(1-ease);
        const angle=clamp(.091+orbit-.082*ease/arm,-.73,.73);
        up=2.391+clamp(height,-.886,1.41)+.012*breath;
        tx=narrow?.462:.375;tz=-1.42;
        const pitch=.5*(Math.atan2(.855+span-up,arm)+Math.atan2(.855-up,arm)-top-bottom);
        ty=up+arm*Math.tan(pitch);
        side=tx+Math.sin(angle)*arm;
        out=tz+Math.cos(angle)*arm;
      }
      if(market){side=-3.12;up=2.46;out=-1.76;tx=-3.18;tz=-5.32;ty=1.85;}
      if(lamps){side=.11;up=3.3;out=3.04;tz=-1.76;ty=2.77;}
      if(gift){side=.25;up=3.06;out=4.29;tz=1.19;ty=2.52;}
      if(deep){side=3.56;up=4.25;out=17.55;ty=3.8;tz=0;}
      if(fight){
        side=deep?4.5:1.86;out=deep?20.64:13;up=deep?3.92:2.91+(narrow&&port!==2?.57:0);
        ty=port===2?1.68:deep?1.03:.62;tz=deep?10:6.46;tx=0;
      }
      const arc=close?0:market?clamp(orbit,-.51,.208):home&&s.page==="pier"&&!s.returned?clamp(orbit,-.43,.124):orbit;
      const radius=(out-tz)*(close?1:fight?size:Math.min(size,1.24));
      const local=at(port,side+Math.sin(arc)*radius,tz+Math.cos(arc)*radius);
      const target=at(port,tx,tz);
      eye.set(local.x,up+(close?0:height),local.z);
      aim.set(target.x,ty-(narrow&&!close?.24:0),target.z);
    }
    if(dt===0||s.reduced||cut)rig.snap(eye,aim);else rig.step(eye,aim,dt);
  }
  return {
    walk:feet.move,
    bearing(){
      if(s.page!=="interview")return 0;
      // Follow the displayed eye, including its damping, in local pier space.
      const actor=at(s.port,.38,-1.42),yaw=harbours[s.port].yaw;
      return clamp(turn(Math.atan2(camera.position.x-actor.x,camera.position.z-actor.z)-yaw),-.73,.73);
    },
    walkTarget:()=>{if(last!=="walk")feet.reset();return feet.target();},
    clearView(fraction:number){visible=fraction;},
    drag(dx:number,dy:number){
      if(!dx&&!dy)return;
      if(s.page==="walk"){feet.look(dx,dy);return;}
      idle=3.25;
      orbit=turn(orbit+dx*.0065);
      if(s.page!=="sea")orbit=clamp(orbit,-.86,.86);
      height=clamp(height+dy*.017,s.page==="sea"?-3.1:-1.02,5.1);
    },
    reset(){azimuth=orbit=height=idle=0;entered=s.time;},
    pose,frame:rig.frame,
    resize(){
      camera.fov=camera.aspect<.78?64:52;
      camera.near=.065;camera.far=615;camera.updateProjectionMatrix();
      pose(0);
    },
  };
}

export function placeGuardian(root:T.Group,port:number) {
  const centre=at(port,0,port===4?9.64:6.46);
  root.position.set(centre.x,0,centre.z);root.rotation.y=harbours[port].yaw;
}
