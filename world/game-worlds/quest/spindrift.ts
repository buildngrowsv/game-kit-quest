import * as T from "three";
import type { Helm } from "./chart";
import { tide } from "./water";

// Each stream of windblown spray keeps its launch position as the boat
// turns. Water velocity and gravity use metres and seconds.
export function spindrift(random:()=>number){
  const bands=24, droplets=37;
  const count=bands*droplets;
  const start=new T.Float32BufferAttribute(new Float32Array(count*3),3);
  const launch=new T.Float32BufferAttribute(new Float32Array(count*4),4);
  const speck=new T.Float32BufferAttribute(new Float32Array(count*2),2);
  for(let i=0;i<count;i++){
    launch.setW(i,-999);
    speck.setXY(i,.006+random()**3*.036,.23+random()*.62);
  }
  const geometry=new T.BufferGeometry();
  geometry.setAttribute("position",start.setUsage(T.DynamicDrawUsage));
  geometry.setAttribute("launch",launch.setUsage(T.DynamicDrawUsage));
  geometry.setAttribute("speck",speck);
  const clock={value:0},scale={value:720};
  const mist=new T.ShaderMaterial({
    uniforms:{clock,scale},transparent:true,depthWrite:false,
    vertexShader:`
      uniform float clock;
      uniform float scale;
      attribute vec4 launch;
      attribute vec2 speck;
      varying float alpha;
      void main(){
        float t=clock-launch.w;
        float age=4.905*t/max(.01,launch.y);
        if(t<0.||age>1.){
          gl_Position=vec4(3.,3.,3.,1.);gl_PointSize=1.;alpha=0.;return;
        }
        vec3 p=position+launch.xyz*t;
        p.y-=4.905*t*t;
        p.x+=.71*t*t;
        vec4 eye=modelViewMatrix*vec4(p,1.);
        float diameter=speck.x*scale/max(1.,-eye.z);
        gl_Position=projectionMatrix*eye;
        gl_PointSize=clamp(diameter,1.,5.3);
        alpha=speck.y*min(1.,diameter)*smoothstep(.01,.14,age)*(1.-smoothstep(.44,.97,age));
      }`,
    fragmentShader:`
      varying float alpha;
      void main(){
        vec2 a=gl_PointCoord-.5;
        float coverage=1.-smoothstep(.017,.26,dot(a,a));
        gl_FragColor=vec4(.65,.79,.94,alpha*coverage);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
  });
  const mesh=new T.Points(geometry,mist);mesh.frustumCulled=false;
  mesh.name="Leeward spindrift";
  let cursor=0, last=-1;
  let active=true;
  function shed(time:number,x:number,z:number,dx:number,dz:number,impulse:number){
    const o=(cursor++%bands)*droplets;
    const width=.31+.88*random();
    for(let j=0;j<droplets;j++){
      const u=(random()-.5)*width;
      const px=x+u*dz+(random()-.5)*.19,pz=z-u*dx+(random()-.5)*.19;
      const y=tide(px,pz,time);
      const power=(.24+random()**2)*impulse;
      const speed=.27+.95*power;
      start.setXYZ(o+j,px,y-.019,pz);
      launch.setXYZW(o+j,speed*dx+random()*.68,.68+1.73*power,speed*dz+random()*.26,time+u*.114+random()*.087);
    }
  }
  return {
    mesh,
    quality(level:string){active=level!=="low";},
    update(time:number,boat:Helm,height:number,calm:boolean){
      mesh.visible=active&&!calm;
      if(!mesh.visible)return;
      clock.value=time;
      scale.value=height;
      if(time>=last&&time-last<.046)return;
      const attempts=last<0?7:1;
      last=time;
      const sin=Math.sin(boat.heading),cos=Math.cos(boat.heading);
      for(let j=0;j<attempts;j++){
        const t=time-j*.054;
        for(let probe=0;probe<11;probe++){
          const radius=3.6+random()*14,angle=random()*Math.PI*2;
          const x=boat.x+radius*Math.sin(angle),z=boat.z+radius*Math.cos(angle);
          const y=tide(x,z,t);
          if(y>.359&&tide(x,z,t-.088)<y){
            shed(t,x,z,.82,-.57,.52+y*.32);break;
          }
        }
      }
      if(boat.speed>2.9){
        const s=random()>.5?1:-1, lateral=s*(.49+.19*random());
        const reach=1.18+.71*random();
        shed(time,boat.x+cos*lateral+sin*reach,boat.z+sin*lateral-cos*reach,
          cos*s-.89*sin,sin*s+.89*cos,boat.speed*.079);
      }
      start.needsUpdate=launch.needsUpdate=true;
    },
    dispose(){geometry.dispose();mist.dispose();},
  };
}
