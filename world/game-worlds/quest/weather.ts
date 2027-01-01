import * as T from "three";
import type { WorldContext } from "../../src/lib/game-studio/worlds/contract";
import { flock } from "./gulls";
import { makeRange } from "./range";
import { spindrift } from "./spindrift";
import { tide } from "./water";
import type { Helm } from "./chart";

const skyFragment = /* glsl */`
varying vec3 ray;
uniform float clock;
uniform float rain;
uniform float dawn;
float hash(vec2 p){ vec3 a=fract(p.xyx*vec3(.1031,.1030,.0973)); a+=dot(a,a.yzx+33.33);return fract((a.x+a.y)*a.z); }
float noise(vec2 p){
 vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
 return mix(mix(hash(i),hash(i+vec2(1.,0.)),f.x),mix(hash(i+vec2(0.,1.)),hash(i+1.),f.x),f.y);
}
float vapour(vec2 p) {
 float d=.0,w=.51;
 for (int i=0;i<6;i++){
   d+=noise(p)*w; p=mat2(1.6,-1.2,1.2,1.6)*p+vec2(11.27,-4.11);w*=.5;
 }
 return d;
}
void main(){
 vec3 dir=normalize(ray);
 vec3 sun=normalize(vec3(-55.,24.65,-95.));
 float k=max(0.,dot(dir,sun));
 float elevation=max(.001,dir.y);
 float horizon=exp(-elevation*4.2);
 vec3 high=mix(vec3(.026,.056,.124),vec3(.045,.266,.56),dawn);
 vec3 peach=mix(vec3(.29,.39,.61),vec3(1.57,.63,.409),pow(k,4.));
 vec3 sky=mix(high,peach,horizon);
 sky+=vec3(1.,.38,.19)*(.214*pow(k,9.)+.09*pow(k,70.));
 vec2 uv=dir.xz*6.74/(elevation+.27)+clock*vec2(.012,.004);
 float banks=vapour(uv*vec2(1.,.64)+vec2(noise(uv*.33)*.49,.2));
 float threshold=.432-.084*rain+.076*dawn;
 float cover=smoothstep(threshold-.129,threshold+.096,banks)*smoothstep(.015,.18,elevation);
 float rim=smoothstep(.34,.54,banks)-smoothstep(.48,.71,banks);
 vec3 cloud=mix(vec3(.013,.03,.07),vec3(.099,.129,.193),horizon);
 cloud+=rim*(.086+.237*pow(k,4.))*mix(vec3(.37,.37,.43),vec3(1.,.52,.31),k);
 cloud*=(.76+noise(uv*33.)*.11+noise(uv*14.)*.17+.27*dawn);
 sky=mix(sky,cloud,cover);
 vec2 lunar=vec2(dot(dir,normalize(cross(sun,vec3(0.,1.,0.)))),dir.y-sun.y)*32.;
 float crater=vapour(lunar*2.6)+.3*vapour(lunar*8.7);
 vec3 moon=vec3(1.,.91,.8)*(.16+3.26*smoothstep(.44,.89,crater));
 sky+=moon*smoothstep(.99966,.99971,k)*(.96-.29*cover);
 sky+=vec3(.83,.69,.58)*(.156*pow(k,104.)+.24*pow(k,612.));
 gl_FragColor=vec4(sky,1.);
 #include <tonemapping_fragment>
 #include <colorspace_fragment>
}`;

export function randomStream(seed: number) {
  let n = seed | 0;
  return () => { n = (Math.imul(n,1664525)+1013904223) | 0; return (n>>>0)/4294967296; };
}

export function makeWeather(ctx:WorldContext, atlas:T.Texture) {
  const {scene,camera}=ctx, random=randomStream(ctx.seed+941);
  const root=new T.Group();
  const sun=new T.DirectionalLight(0xffd8b2,1.9);
  const direction=new T.Vector3(-55,38,-95);
  sun.castShadow=true;
  sun.shadow.mapSize.set(1536,1536);
  Object.assign(sun.shadow.camera,{left:-22,right:22,bottom:-22,top:22,near:47,far:185});
  sun.shadow.camera.updateProjectionMatrix();
  sun.shadow.bias=-.00032;sun.shadow.normalBias=.025;
  const fill=new T.HemisphereLight(0xc0d8fe,0x817472,1.25);
  const bounce=new T.DirectionalLight(0xb3ceff,.64);
  bounce.position.set(28,16,60);
  root.add(sun,sun.target,fill,bounce);
  scene.fog=new T.FogExp2(0x7e8da8,.00336);
  scene.background=new T.Color(0xc2d1d5);
  const dome=new T.Mesh(new T.SphereGeometry(445,44,24),new T.ShaderMaterial({
    side:T.BackSide,depthWrite:false,
    uniforms:{clock:{value:0},rain:{value:0},dawn:{value:0}},
    vertexShader:`varying vec3 ray;void main(){ray=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader:skyFragment,
  }));
  dome.renderOrder=-90;dome.frustumCulled=false;
  const hills=makeRange(atlas,random);
  const gulls=flock(random);
  root.add(dome,hills,gulls.birds);
  const drops=new T.BufferGeometry();
  const dropCount=1250;
  const coords=new T.Float32BufferAttribute(new Float32Array(dropCount*6),3);
  const seeds=Array.from({length:dropCount},()=>[random()*36-18,random()*19,random()*36-18,.5+random()]);
  drops.setAttribute("position",coords);
  const rain=new T.LineSegments(drops,new T.LineBasicMaterial({color:0xb8ddf9,transparent:true,opacity:.21,depthWrite:false}));
  rain.frustumCulled=false;
  const foam=new T.BufferGeometry();
  const spray=new T.Float32BufferAttribute(new Float32Array(536*3),3);
  foam.setAttribute("position",spray);
  const wake=new T.Points(foam,new T.PointsMaterial({color:0xcdedfb,size:.037,transparent:true,opacity:.85,depthWrite:false}));
  wake.material.onBeforeCompile=shader=>{
    shader.fragmentShader=shader.fragmentShader.replace("#include <opaque_fragment>",`
      vec2 q=gl_PointCoord-.5;
      diffuseColor.a*=1.-smoothstep(.014,.238,dot(q,q));
      #include <opaque_fragment>
    `);
  };
  wake.frustumCulled=false;
  const breakers=spindrift(random);
  root.add(rain,wake,breakers.mesh);scene.add(root);
  let budget=dropCount;
  return {
    startle:gulls.startle,
    quality(level:string){
      breakers.quality(level);
      budget=level==="low"?390:level==="balanced"?760:dropCount;
      // Release matching samplers when the host releases the depth map.
      const shadows=level!=="low";
      if(shadows===sun.castShadow)return;
      sun.castShadow=shadows;
      const dirty=new Set<T.Material>();
      scene.traverse(o=>{
        if(!(o instanceof T.Mesh))return;
        if(Array.isArray(o.material))o.material.forEach(m=>dirty.add(m));
        else dirty.add(o.material);
      });
      for(const m of dirty)m.needsUpdate=true;
    },
    update(t:number,boat:Helm,wet:number,dawn:number,berth:boolean,air:{angle:number;power:number},still:boolean){
      sun.target.position.set(boat.x,1,boat.z);
      sun.position.copy(sun.target.position).add(direction);sun.intensity=1.93+dawn*.8;
      dome.position.copy(camera.position);
      const u=dome.material.uniforms;u.clock.value=t;u.rain.value=wet;u.dawn.value=dawn;
      gulls.update(t);
      const n=Math.floor(wet*budget);
      const east=-.217*air.power*Math.sin(air.angle),south=.217*air.power*Math.cos(air.angle);
      const spread=berth?.38:1;
      rain.visible=n>0;drops.setDrawRange(0,n*2);
      for(let i=0;i<n;i++){
        const [a,b,c,s]=seeds[i];
        const y=18-((b+t*(11+s*3))%19);
        const x=a*spread+y*east+camera.position.x,z=c*spread+y*south+camera.position.z;
        coords.setXYZ(i*2,x,y,z);coords.setXYZ(i*2+1,x+s*.37*east,y+s*.37,z+s*.37*south);
      }
      coords.needsUpdate=true;rain.material.opacity=.11+wet*(berth?.31:.19);
      breakers.update(t,boat,ctx.canvas.height,berth||still);
      const drive=boat.speed/12;
      foam.setDrawRange(0,Math.ceil(spray.count*Math.min(1,drive+.19)));
      wake.visible=drive>.06;
      if(wake.visible){
        const cos=Math.cos(boat.heading),sin=Math.sin(boat.heading);
        for(let i=0;i<spray.count;i++){
          const [a,b,c,s]=seeds[i];
          const age=(t*(1.941+.19*s)+b)%1;
          const flank=i%2?1:-1;
          const left=flank*(.46+age*(drive*(.71+s*.62)+s*.13)+a*.009);
          const windDrift=age*age*(.15+drive*.43);
          // Spray retains part of the previous heading as the hull yaws.
          const yaw=boat.rudder*drive*age*.61;
          const w=Math.sin(yaw),v=Math.cos(yaw);
          const aft=age*(boat.speed*.49)-1.75+c*.058;
          const across=left*v+aft*w, along=aft*v-left*w;
          const x=boat.x+cos*across-sin*along+windDrift,z=boat.z+sin*across+cos*along-windDrift*.35;
          spray.setXYZ(i,x,tide(x,z,t)+(.137+s*.54)*drive*(1-(2*age-1)**2),z);
        }
        spray.needsUpdate=true;
      }
    },
    dispose(){
      scene.remove(root);sun.shadow.dispose();atlas.dispose();breakers.dispose();
      gulls.dispose();
      for(const obj of [dome,hills,rain,wake]) { obj.geometry.dispose();obj.material.dispose(); }
    },
  };
}
