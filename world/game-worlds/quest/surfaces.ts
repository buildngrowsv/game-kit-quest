import * as T from "three";
import type { WorldContext } from "../../src/lib/game-studio/worlds/contract";
import { harbours, distance, at, type Position } from "./chart";

// The same joinery UVs and finishes authored in Yard drive grain orientation,
// surface relief, worn metal, wetting and emissive glass. Quarter-tile UVs
// use explicit gradients so a wrap never picks the atlas's lowest mipmap.
const prelude=/* glsl */`
uniform sampler2D staves;
uniform float tideClock;
varying vec3 vEtching;
varying vec3 vCut;
varying vec3 vBasin;
varying vec3 vLocalEye;
vec3 sampleStave(vec2 st,vec2 tile){
  vec2 uv=(tile+.012+fract(st)*.976)*.5;
  return textureGrad(staves,uv,dFdx(st)*.488,dFdy(st)*.488).rgb;
}
vec3 limestone(vec3 p,vec3 n){
  vec3 w=pow(abs(n),vec3(5.));w/=max(dot(w,vec3(1.)),.001);
  return sampleStave(p.xy,vec2(0,0))*w.z+sampleStave(p.zy,vec2(0,0))*w.x+sampleStave(p.xz,vec2(0,0))*w.y;
}
`;
const coat=/* glsl */`
  float kind=floor(vEtching.z+.5);
  vec2 st=vEtching.xy;
  vec3 wn=normalize(cross(dFdx(vCut),dFdy(vCut)));
  bool timber=kind==3.,rock=kind==2.,wash=kind==1.,cloth=kind==6.,ceramic=kind==4.;
  bool lit=kind==5.||kind==8.;
  vec2 uv=st;
  vec2 cell=vec2(1.,0.);
  if(timber){
    uv=st*vec2(.43,1.16)+vCut.xz*vec2(.012,.078)+vCut.y*.083;
    cell=vec2(0.,1.);
  }else if(wash){
    uv=vec2(vCut.x+vCut.z,vCut.y)*.32;
    cell=vec2(1.,1.);
  }else if(cloth){
    uv=(vCut.xy+vCut.zy*.29)*1.15;
  }else{
    uv=st*.87+vec2(vCut.x+vCut.z,vCut.y)*.67;
  }
  vec3 tex=sampleStave(uv,cell);
  if(rock)tex=limestone(vCut*.49,wn);
  vec3 albedo=diffuseColor.rgb;
  float l=dot(tex,vec3(.25,.62,.13));
  float ink=dot(albedo,vec3(.23,.65,.12));
  float weather=clamp(.5+.5*sin(vCut.y*.85+vCut.z*2.7+sin(vCut.x*1.77)+.95*cos(vCut.x*4.22)),0.,1.);
  float terrace=1.-smoothstep(.1,1.19,vBasin.y);
  float varnish=timber?1.:rock?.65:ceramic?.45:.04;
  if(timber){
    albedo=mix(albedo,vec3(ink)*vec3(.99,1.,1.06),.68);
    albedo*=mix(clamp(tex*tex*3.47,.071,2.32),vec3(l*l*3.11),.62);
    albedo+=smoothstep(.38,.82,l)*vec3(.085,.073,.068);
  }else if(rock){
    albedo=mix(albedo,vec3(ink),.48)*vec3(.89,.91,1.);
    albedo*=clamp(.065+tex*tex*4.44,.08,2.28);
  }else if(wash){
    albedo=mix(albedo,vec3(ink),.42)*clamp(tex*tex*1.32,.063,1.32);
  }else if(cloth){
    albedo*=clamp(pow(l,2.44)*2.68,.11,1.37);
    albedo=mix(albedo,vec3(ink)*.56,.18);
  }else if(!lit){
    albedo=mix(albedo,vec3(ink),.19)*(.41+.63*l);
  }
  float capillary=smoothstep(.16,.8,tex.r*1.28-.25*tex.b);
  float wet=clamp((.28+.36*weather+.31*terrace+.28*capillary)*varnish,0.,1.);
  if(cloth&&vCut.y>2.5)albedo*=.72;
  float tideBand=1.-smoothstep(.34,1.11,vBasin.y+.32*l);
  albedo=mix(albedo,albedo*vec3(.32,.53,.48),tideBand*.92);
  diffuseColor.rgb=albedo*(1.-.21*wet);
  if(lit){
    float sparkle=.91+.08*sin(tideClock*3.2+vCut.x*1.7+vCut.z);
    vec3 tint=mix(albedo,vec3(1.0,.31,.075),.42);
    float glass=clamp(.4+l*l,.41,1.);
    float pillar=abs(sin(vCut.x*6.7+vCut.z*3.21));
    float heat=pow(max(0.,cos(vCut.y*3.2-1.6)),3.);
    float veil=smoothstep(.06,.35,pillar);
    float lightValue=kind==8.?(.54+.87*heat+.42*veil):(.162+.42*veil+.53*heat)*glass;
    lightValue*=1.+.31*smoothstep(15.,75.,length(vLocalEye));
    totalEmissiveRadiance+=mix(tint,vec3(1.,.36,.095),.49)*lightValue*sparkle*2.21;
    diffuseColor.rgb*=.13;
  }
  float flake=clamp((l-.39)*2.6,0.,1.);
  float relief=l*(rock?.49:timber?.38:cloth?.15:.086);
`;
// The point lights illuminate the pier. Broader glints model reflections
// of their paper shades in the shallow pools that collect on the boards.
const puddle=/* glsl */`
  if((timber||rock)&&wn.y>.79){
    vec3 eyeRay=normalize(vLocalEye);
    vec3 wetNormal=inverseTransformDirection(normal,viewMatrix);
    float face=smoothstep(.77,.995,wetNormal.y);
    float pool=smoothstep(.172,.721,weather*.54+l*.32+.35*capillary);
    float grazing=1.-clamp(dot(eyeRay,wn),0.,1.);
    vec3 slate=vec3(.057,.091,.155)*(.78+1.77*grazing);
    float shine=0.;
    for(int s=0;s<4;++s){
      vec3 p=vec3((s%2==1?1.:-1.)*(s<2?2.23:3.57),3.03,s<2?-1.71:-5.71);
      vec3 delta=p-vCut;
      vec3 halfway=normalize(eyeRay+normalize(delta));
      vec2 along=normalize(delta.xz);
      vec2 slope=halfway.xz-wn.xz+vec2(.085,-.107)*(l-.53);
      vec2 roughSlope=vec2(dot(slope,along),dot(slope,vec2(along.y,-along.x)));
      float glint=exp(-dot(roughSlope*roughSlope,vec2(19.,142.)));
      vec2 toShore=normalize(p.xz-vCut.xz-vLocalEye.xz);
      float track=dot(delta.xz,vec2(toShore.y,-toShore.x))+.16*(l-.5);
      float streak=exp(-38.6*track*track)*smoothstep(.02,.93,dot(delta.xz,toShore));
      shine+=(.47*glint+2.07*streak)/(1.+.062*dot(delta,delta));
    }
    float visibility=face*(.073+.872*pool)*smoothstep(.24,.61,vBasin.y);
    float beads=sampleStave(vCut.xz*vec2(2.7,1.3),vec2(0.,1.)).r;
    float salt=sampleStave(vCut.xz*vec2(.49,2.48),vec2(1.,0.)).r;
    float seam=pow(abs(sin(vCut.z*36.+salt*.38)),6.);
    float scatter=.044+1.08*l*l+1.44*smoothstep(.38,.732,beads+.13*seam)*pool;
    scatter*=.53+.56*capillary+.23*seam;
    outgoingLight+=visibility*scatter*(slate+vec3(1.,.45,.145)*shine*1.98);
  }
`;

export function surfaces(ctx:WorldContext,roots:T.Group[],atlas:T.Texture) {
  atlas.anisotropy=Math.min(8,ctx.renderer.capabilities.getMaxAnisotropy());
  const time={value:0};
  const material=new T.MeshStandardMaterial({
    side:T.DoubleSide,roughness:.68,vertexColors:true,
  });
  material.name="Wetted stone, glazed ceramic, oilcloth and cedar";
  material.onBeforeCompile=shader=>{
    shader.uniforms.staves={value:atlas};
    shader.uniforms.tideClock=time;
    shader.vertexShader=`
      uniform float tideClock;
      attribute vec4 inlay;
      varying vec3 vEtching;
      varying vec3 vCut;
      varying vec3 vBasin;
      varying vec3 vLocalEye;
    `+shader.vertexShader.replace("#include <begin_vertex>",`
      #include <begin_vertex>
      vEtching=inlay.xyz;
      vCut=position;
      float gust=tideClock*2.6+position.x*1.1+position.z*.6+position.y*.43;
      transformed+=inlay.w*vec3(.24+sin(gust)*.12+.07*cos(2.4*gust),.06*sin(gust*2.2),.21*cos(gust)+.1*cos(2.6*gust));
      vBasin=(modelMatrix*vec4(transformed,1.)).xyz;
      vLocalEye=transpose(mat3(modelMatrix))*(cameraPosition-vBasin);
    `);
    shader.fragmentShader=prelude+shader.fragmentShader
      .replace("#include <color_fragment>","#include <color_fragment>\n"+coat)
      .replace("#include <opaque_fragment>",puddle+"\n#include <opaque_fragment>")
      .replace("#include <roughnessmap_fragment>",`
        float roughnessFactor=clamp((ceramic?.26:.72)-.397*wet-.147*flake+.083*(capillary-.5),.169,.93);
      `)
      .replace("#include <metalnessmap_fragment>",`
        float metalnessFactor=ceramic?.28:timber?.034:.018;
      `)
      .replace("#include <normal_fragment_maps>",`
        vec3 sx=normalize(dFdx(-vViewPosition)),sy=normalize(dFdy(-vViewPosition));
        vec3 xEdge=cross(sy,normal), yEdge=cross(normal,sx);
        float det=dot(sx,xEdge)*faceDirection;
        vec3 bump=sign(det)*(dFdx(relief)*xEdge+dFdy(relief)*yEdge);
        normal=normalize(max(.025,abs(det))*normal-bump);
      `);
  };
  const human=new Set(["Pell","Mio","Ira","Luma","Nao","Sola"]);
  function apply(obj:T.Object3D){
    if(human.has(obj.name))return;
    if(obj instanceof T.Mesh&&obj.material instanceof T.MeshPhongMaterial&&obj.geometry.hasAttribute("inlay")){
      obj.material=material;
    }
    obj.children.forEach(apply);
  }
  roots.forEach(apply);
  const points=[-1,1].map(()=>{
    const point=new T.PointLight(0xffac5b,6,9,2);
    ctx.scene.add(point);return point;
  });
  const spill=new T.PointLight(0xffcb91,6,9,2);
  ctx.scene.add(spill);
  return {
    atlas,material,
    update(t:number,boat:Position,port:number,market:boolean){
      time.value=t;
      const h=harbours[port];
      const fade=1-T.MathUtils.smoothstep(distance(h,boat),13,31);
      for(let i=0;i<points.length;i++){
        const p=at(port,(i?1:-1)*2.17,-1.52);
        points[i].position.set(p.x,3.12,p.z);
        points[i].intensity=fade*(8.79+.28*Math.sin(t*4.11+i));
      }
      const q=at(port,market?-3.16:-.37,market?-4.59:.52);
      spill.position.set(q.x,market?2.616:2.191,q.z);spill.intensity=(market?4.69:6.88)*fade;
    },
    dispose(){
      for(const light of [...points,spill])light.removeFromParent();
      material.dispose();atlas.dispose();
    },
  };
}
