import * as T from "three";
import { Reflector } from "three/addons/objects/Reflector.js";
import type { WorldContext } from "../../src/lib/game-studio/worlds/contract";
import type { Helm } from "./chart";

// Four breakwaters wrap around the piers. Long waves dissipate in the
// last few metres but the reflection, wind chop and tidal movement remain.
function fetchAt(x:number,z:number){
  const d=Math.min(x*x+(z-92)**2,x*x+(z+100)**2,(Math.abs(x)-100)**2+(z+8)**2);
  const k=Math.min(1,Math.max(0,(d-24*24)/(38*38-24*24)));
  return .171+.829*k*k*(3-2*k);
}
const shoal=/* glsl */`
float headland(vec2 p){
  vec2 reef=vec2(abs(p.x)-100.,p.y+8.);
  vec2 cape=vec2(p.x,abs(p.y+4.)-96.);
  return min(dot(reef,reef),dot(cape,cape));
}
float breadth(float a){
  // Curve through the waterline half-breadths of the cedar clinker.
  float fore=max(0.,a+.36),stern=max(0.,-a-.79);
  return .927-.075*fore*fore-.012*fore*fore*fore-.168*stern*stern-.057*stern*stern*stern;
}
`;

// The hull samples the same three wave trains and long cross swell as the
// displaced surface. Vary their phase along the crest to interrupt repetition.
export function tide(x: number, z: number, t: number) {
  const cross=Math.sin(.141*x+.218*z-.56*t)+.67*Math.cos(.24*x-.12*z+.71*t);
  const wave=Math.sin(.53*x-.4*z+1.65*t+cross*.95);
  const rise=Math.sin(.416*x+.564*z+1.32*t-.89*cross);
  // A packet of short wind waves runs up the windward face. The slope,
  // not a scrolling texture, determines where a crest can break.
  const windward=.5+.5*wave;
  const chop=.055*Math.sin(1.27*x-1.44*z+3.07*t+.69*rise-.74*wave+cross);
  return fetchAt(x,z)*(windward*chop+.091*cross+(.259+.076*rise)*wave+.098*(wave*wave-.5)+
    .161*Math.sin(.29*x+.93*z-2.13*t+cross*1.27)+.057*Math.sin(1.52*x+.6*z+3.2*t-cross));
}
const vertexShader = /* glsl */`
uniform mat4 textureMatrix;
uniform vec3 waterline;
uniform vec4 foamTrack[11];
uniform float clock;
uniform vec4 keel;
uniform float speed;
uniform float contact;
varying vec3 sea;
varying vec3 trail;
varying vec2 gradient;
varying vec4 mirror;
${shoal}
void main(){
  mirror=textureMatrix*vec4(position,1.);
  vec4 p=modelMatrix*vec4(position,1.);
  float swell=sin(.141*p.x+.218*p.z-.56*clock)+.67*cos(.24*p.x-.12*p.z+.71*clock);
  vec2 drift=cos(.141*p.x+.218*p.z-.56*clock)*vec2(.141,.218)
    -.67*sin(.24*p.x-.12*p.z+.71*clock)*vec2(.24,-.12);
  float phase=.53*p.x-.4*p.z+clock*1.65+swell*.95;
  float wave=sin(phase);
  float fetch=.171+.829*smoothstep(576.,1444.,headland(p.xz));
  float rise=sin(.416*p.x+.564*p.z+1.32*clock-.89*swell);
  float windPhase=1.27*p.x-1.44*p.z+3.07*clock+.69*rise-.74*wave+swell;
  float windward=.5+.5*wave;
  float chop=.055*sin(windPhase);
  p.y=fetch*(windward*chop+.091*swell+(.259+.076*rise)*wave+.098*(wave*wave-.5)
    +.161*sin(.29*p.x+.93*p.z-clock*2.13+swell*1.27)
    +.057*sin(1.52*p.x+.6*p.z+clock*3.2-swell));
  // Interpolate the analytical slope of the long waves. Derivatives of
  // the screen-space triangles alone show a hard seam at every grid edge.
  gradient=fetch*(.091*drift+(.259+.076*rise+.196*wave)*cos(phase)*(vec2(.53,-.4)+.95*drift)
    +.076*wave*cos(.416*p.x+.564*p.z+1.32*clock-.89*swell)*(vec2(.416,.564)-.89*drift)
    +.161*cos(.29*p.x+.93*p.z-clock*2.13+swell*1.27)*(vec2(.29,.93)+1.27*drift)
    +.057*cos(1.52*p.x+.6*p.z+clock*3.2-swell)*(vec2(1.52,.6)-drift));
  gradient+=fetch*.055*windward*cos(windPhase)*(vec2(1.27,-1.44)+drift);
  vec2 hull=p.xz-keel.xy;
  float along=dot(hull,keel.zw);
  float beam=abs(dot(hull,keel.wz*vec2(1.,-1.)));
  float ahead=clamp(along*.33+.53,0.,1.);
  float moving=speed*.079;
  trail=vec3(20.,1.,0.);
  if(contact<.5&&dot(hull,hull)<650.){
    // A short history taken at the stern. A turn leaves its old wake
    // behind, even when the skipper has come to a complete stop.
    float best=400.;
    vec4 previous=foamTrack[0];
    for(int i=1;i<=10;i++){
      vec4 sampleB=foamTrack[i];
      vec2 dr=sampleB.xy-previous.xy;
      float q=clamp(dot(p.xz-previous.xy,dr)/max(.00001,dot(dr,dr)),0.,1.);
      vec4 station=mix(previous,sampleB,q);
      float d2=dot(p.xz-station.xy,p.xz-station.xy);
      if(d2<best){
        best=d2;trail=vec3(sqrt(d2),clamp((clock-station.z)*.61,0.,1.),station.w);
      }
      previous=sampleB;
    }
    float ridge=abs(trail.x-.82-3.54*trail.y);
    p.y+=.109*trail.z*(1.-trail.y)*smoothstep(.02,.21,trail.y)*
       (1.-smoothstep(.023,.58+trail.y,ridge));
    // Relative to the plane through the heel and pitch samples. Blend
    // back into the approaching wave over one beam, not one grid cell.
    float foot=waterline.y-dot(hull,waterline.xz);
    float edge=max(beam-breadth(along),max(along-2.52,-along-2.226));
    float curl=1.-smoothstep(.046,.71,abs(beam-1.12+min(0.,along+1.)*.274));
    float wash=smoothstep(-.16,.37,edge)*(1.-smoothstep(.37,1.27,edge));
    float w=.18+.062*smoothstep(1.51,2.33,abs(along));
    float runup=moving*wash*(.051+.176*ahead);
    float crest=foot+w+runup+.024*sin(clock*5.+along*4.);
    float clearance=smoothstep(-.002,.91,edge);
    gradient=mix(-waterline.xz,gradient,clearance);
    p.y=mix(crest,p.y+runup,clearance);
    p.y+=moving*curl*.124*smoothstep(0.,2.,-along)*(1.-smoothstep(2.,11.,-along));
  }
  // A diving ray drives a pair of advancing ripples around its fins.
  // The boat is absent when ashore. Return to the unbroken swell.
  if(contact>1.5){
    vec2 knot=vec2(hull.x*.76,hull.y*.49);
    float edge=length(knot);
    float beat=sin(clock*2.524-hull.y*.53-hull.x*.72);
    p.y+=exp(-2.35*edge*edge)*.16*(beat-.37)
      +.16*exp(-14.*pow(abs(edge-1.),2.))*(.43-.39*beat);
  }
  sea=p.xyz;
  gl_Position=projectionMatrix*viewMatrix*p;
}`;
const fragmentShader = /* glsl */`
uniform sampler2D tDiffuse;
uniform sampler2D whitecaps;
uniform float clock;
uniform float reflection;
uniform vec4 keel;
uniform float speed;
uniform float contact;
uniform float rain;
uniform float dawn;
uniform vec3 ring;
varying vec3 sea;
varying vec3 trail;
varying vec2 gradient;
varying vec4 mirror;
${shoal}
float hash(vec2 p){
 vec3 p3=fract(p.xyx*vec3(.1031,.1030,.0973));
 p3+=dot(p3,p3.yzx+33.33);return fract((p3.x+p3.y)*p3.z);
}
float noise(vec2 p){
 vec2 i=floor(p), f=fract(p); f=f*f*(3.-2.*f);
 return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+1.),f.x),f.y);
}
void main(){
 vec2 p=sea.xz;
 float t=clock;
 vec3 view=normalize(cameraPosition-sea);
 float d=length(cameraPosition-sea);
 float nearWater=1.-smoothstep(18.,68.,d);
 float r1=noise(p*vec2(.86,2.22)+vec2(.32*t,-.55*t));
 vec2 skew=mat2(.85,.527,-.527,.85)*p;
 float r2=noise(skew*vec2(2.7,6.8)-vec2(.93*t,-.65*t)+r1*1.15);
 float r3=noise(p*vec2(7.1,14.)+vec2(.32*t,-1.22*t)+r2);
 float r4=noise(skew*vec2(19.,25.)-vec2(2.2*t,.9*t)+r3*.58);
 float chop=sea.y + .073*(r1-.5)+.024*(r2-.5)+nearWater*(.013*r3+.004*r4);
 float lace=texture2D(whitecaps,p*.172+vec2(t*.027,t*.041)+.055*r1).r;
 float churn=texture2D(whitecaps,p.yx*vec2(.25,.18)+vec2(t*.103,-t*.087)+r2*.031).r;
 vec2 origin=sea.xz-keel.xy;
 float response=1.-smoothstep(1.91,4.2,length(origin));
 // Carry fine capillary normals over each swell with the geometric normal
 // at a moving contact, where the wave is genuinely pushed out of shape.
 vec3 surface=vec3(p.x,chop-sea.y,p.y);
 vec3 n=normalize(cross(dFdx(surface),dFdy(surface)));
 if(n.y<0.) n=-n;
 vec3 detail=n/max(n.y,.001);
 vec3 geometric=normalize(cross(dFdx(sea),dFdy(sea)));
 if(geometric.y<0.)geometric=-geometric;
 vec2 slopeXZ=mix(-gradient,geometric.xz/max(.18,geometric.y),.86*response);
 n=normalize(vec3(detail.x+slopeXZ.x,1.,detail.z+slopeXZ.y));
 n=normalize(mix(vec3(0.,1.,0.),n,.87-.24*smoothstep(24.,92.,d)));
 vec3 sun=normalize(vec3(-55.,24.65,-95.));
 vec3 ray=reflect(-view,n);
 float lit=max(0.,dot(ray,sun));
 float sheen=.058+.52*pow(1.-max(0.,dot(view,n)),3.);
 float slope=max(0.,dot(n.xz,normalize(sun.xz)));
 vec3 sky=mix(vec3(.061,.109,.18),vec3(.314,.249,.23),pow(max(0.,dot(normalize(ray.xz),normalize(sun.xz))),6.));
 sky=mix(sky,vec3(.085,.205,.39),smoothstep(.0,.75,ray.y));
 vec3 reflected=sky;
 if(reflection>.5){
   vec2 uv=mirror.xy/mirror.w;
   vec2 distort=n.xz*vec2(.061,.14)*(.45+min(1.,9./d));
   reflected=texture2D(tDiffuse,clamp(uv+distort,.002,.998)).rgb;
   // Limit the reflected disk of each lamp. The shape of the reflection
   // then comes from the small facets below instead of a second broad halo.
   reflected=reflected/(1.+.71*reflected);
   reflected=mix(reflected*vec3(.37,.46,.58),sky*.78,.23);
 }
 float shore=sqrt(headland(p))-21.6;
 bool west=abs(p.x)-abs(p.y+4.)>4.;
 vec2 side=west?vec2(0.,sign(p.x)):vec2(-sign(p.y+4.),0.);
 vec2 outToSea=vec2(-side.y,side.x);
 vec2 h=west?vec2((p.y+8.)*sign(p.x),76.-abs(p.x)):vec2(dot(side,p),72.-abs(p.y+4.));
 float tower=length(p+vec2(0.,5.));
 float coast=min(shore,abs(tower-4.));
 float swell=smoothstep(-.25,.26,sea.y+.15*(r1-.5));
 vec3 water=mix(vec3(.004,.018,.034),vec3(.024,.069,.091),swell*(.56+.44*r2));
 water+=vec3(.009,.038,.054)*exp(-abs(coast)*.132);
 float crest=smoothstep(.085,.56,sea.y+.092*(r2-.5));
 // Green transmission is strongest at the thin edge of a backlit wave.
 water+=vec3(.017,.091,.088)*crest*(.28+.72*r2)*(.62+slope);
 vec3 col=mix(water,reflected,sheen);
 col+=vec3(.114,.127,.143)*pow(1.-max(.0,dot(n,view)),4.5)*nearWater*(r3*.7+.3);
 col+=vec3(.85,.734,.61)*(pow(lit,635.)*2.26+.165*pow(lit,85.));
 // Hull occlusion and a broken Kelvin wake, in heading coordinates.
 vec2 loc=p-keel.xy;
 float a=dot(loc,keel.zw), b=abs(dot(loc,vec2(keel.w,-keel.z)));

 float profile=length(vec2(a*.39,b));
 col*=.49+.51*smoothstep(.52,1.46,profile+.15*r2);
 float edge=max(b-breadth(a),max(a-2.42,-a-2.22));
 float front=smoothstep(.37,2.17,a);
 float bow=1.-smoothstep(.021,.419+.013*speed,abs(edge-.097+.46*(r2-.5)+.17*(r1-.5)));
 float veil=smoothstep(.31,.76,.36*lace+.34*r2+.16*r1+.14*churn);
 bow*=mix(1.,.21+1.13*veil,front);
 float flank=trail.x-.85-3.54*trail.y+.58*(r2-.5)+.37*(r1-.5);
 float wake=1.-smoothstep(.015,.438+1.76*trail.y,abs(flank));
 float age=trail.y;
 float fade=trail.z*(1.-smoothstep(.028,.964,age))*smoothstep(.019,.122,age);
 float white=clamp(wake*fade*1.15+bow*(.37+.077*speed),0.,1.);
 if(contact>1.5){
   float wash=sin(t*2.524-loc.y*.53-loc.x*.72);
   float rim=length(vec2(loc.x*.76,loc.y*.49));
   white=clamp(white*.39+(1.-smoothstep(.017,.42,abs(rim-1.03+.31*(r1-.5))))*(.63-.52*wash),0.,1.);
   col*=.65+.35*smoothstep(.51,1.31,rim);
 }
 float froth=1.-smoothstep(0.,1.55,abs(coast-.54+.4*sin(t*1.25)+1.35*(r1-.5)));
 // From the exposed basalt to the lee of the quay the surf breaks up
 // around discrete piles, then dies beneath the walkway.
 float pier=max(abs(h.x)-1.86,h.y);
 float apron=max(abs(h.x)-7.93,h.y+4.65);
 float moored=length((h-vec2(3.5,-2.34))*vec2(1.14,.47))-.82;
 float shade=1.-smoothstep(-.33,1.6,min(min(pier,apron),moored));
 float post=length(vec2(abs(h.x)-1.741,h.y+.272+1.431*clamp(floor((-h.y+.443)/1.431),0.,3.)));
 float ripple=abs(length(p-ring.xy)-ring.z);
 froth*=mix(.054,1.,smoothstep(6.,15.,abs(h.x)));
 froth+=.39*(1.-smoothstep(.14,.47,post+.1*(r1-.49)));
 float echo=(1.-smoothstep(.04,.25,ripple))*(1.-smoothstep(1.,14.,ring.z))*step(.01,ring.z);
 float aerated=smoothstep(.209,.55,sea.y+.358*(r1-.5)+.168*(r3-.5));
 float lip=smoothstep(.21,.55,sea.y)*smoothstep(.083,.311,n.z-.36*n.x);
 aerated+=lip*(.19+.56*churn);
 aerated+=.16*nearWater*smoothstep(.06,.39,sea.y)*smoothstep(.18,.75,r4);
 // A breaking crest leaves streaks and wind shadows across several waves.
 float line=noise(skew*vec2(.13,.29)+vec2(.17*t,-.074*t)+.11*r1);
 aerated*=.131+1.27*smoothstep(.27,.74,line);
 float billow=exp2(-trail.x*trail.x*.52)*fade*(.48+.44*r1)*(.38+.74*churn);
 float foam=clamp((white+billow+.64*froth)*(.95*lace+churn*.91+.064)
     +aerated*(1.27*lace+.58*churn)*(.34+.66*nearWater),0.,1.);
 // Transport the four principal bays and their lanterns through the normal
 // field. The track of each light joins the viewer to its real position.
 if(shore<66.){
   vec2 localView=normalize(vec2(dot(side,view.xz),dot(outToSea,view.xz)));
   float scatter=.54*(r1-.5)+.35*(r2-.5)+.41*nearWater*(r3-.5);
   vec2 across=vec2(localView.y,-localView.x);
   float slopeShift=dot(side,n.xz)*.56;
   vec3 gold=vec3(0.);
   for(int j=0;j<8;j++){
     float signX=j%2==0?-1.:1.;
     vec2 lamp=j<2?vec2(2.231*signX,-1.71):j<4?vec2(4.91*signX,-8.4):
        j<6?vec2(9.64*signX,-11.99):vec2(14.51*signX,-16.81);
     vec2 delta=h-lamp;
     float range=dot(delta,localView);
     float spread=(j<2?.108:.31)+max(range,0.)*.022;
     float offset=dot(delta,across)+spread*(slopeShift+2.89*scatter);
     float m=offset/spread;
     float beam=1./(1.+m*m*(j<2?3.8:1.84));
     float intensity=smoothstep(.02,1.91,range)*exp2(-.048*max(0.,range-6.));
     vec2 ground=-side*delta.x-outToSea*delta.y;
     vec3 lampRay=normalize(vec3(ground.x,j<2?3.18:2.55,ground.y)-vec3(0.,sea.y,0.));
     float aligned=pow(max(dot(ray,lampRay),0.),18.);
     intensity*=mix(.056+.37*aligned,1.,smoothstep(7.,29.,d));
     if(j>1)intensity*=mix(.18,1.,smoothstep(0.,4.45,abs(h.x)));
     float lightWave=.89+.11*sin(t*2.62+lamp.x);
     gold+=mix(vec3(1.,.298,.052),vec3(1.,.603,.227),float(j%3)*.5)*
       intensity*beam*lightWave*(j<2?1.06:.93);
   }
   float broken=smoothstep(.405,.805,.42*r1+.37*r2+.21*r3+.093*n.y-.2*abs(n.z));
   col+=gold*(.085+3.54*broken*broken)*smoothstep(-5.,2.,h.y)*(1.-smoothstep(47.,66.,shore));
 }
 col=mix(col,vec3(.62,.77,.86),foam*.96);
 col*=1.-.69*shade;
 col+=vec3(.24,1.,.85)*(echo*.73+white*.172*r2*r2);
 // Light scattered from the submerged casting.
 col+=vec3(.045,.555,.43)*exp(-tower*.38)*(.75+.25*sin(t*1.7+tower*1.5));
 vec2 drop=p*3.14; vec2 cell=floor(drop);
 float dropAge=fract(t*2.51+hash(cell));
 float diam=length((fract(drop)-.5)*vec2(1.,1.2));
 col+=.062*rain*nearWater*(1.-dropAge)*(1.-smoothstep(.005,.044,abs(diam-dropAge*(.24+.21*hash(cell-7.)))))*step(.78,hash(cell+11.));
 gl_FragColor=vec4(mix(col*(1.+dawn*.13),vec3(.122,.175,.25),smoothstep(70.,211.,d)),1.);
 #include <tonemapping_fragment>
 #include <colorspace_fragment>
}`;

export function makeWater({scene, renderer}: WorldContext, mask:T.Texture) {
  mask.wrapS=mask.wrapT=T.RepeatWrapping;
  mask.anisotropy=4;
  // Variable spacing allocates the tessellation to the first ~35 metres.
  const grid = new T.PlaneGeometry(2, 2, 224, 224);
  const pos = grid.getAttribute("position");
  const bend = (u:number) => 12*u + 95*u**3 + 166*u**7;
  for (let i = 0; i < pos.count; i++) pos.setXY(i, bend(pos.getX(i)), bend(pos.getY(i)));
  const shader = { name:"Soundings", vertexShader,fragmentShader, uniforms:{
    whitecaps:{value:null},tDiffuse:{value:null}, color:{value:new T.Color()}, textureMatrix:{value:new T.Matrix4()},
    clock:{value:0}, rain:{value:0}, reflection:{value:1}, dawn:{value:0}, keel:{value:new T.Vector4()},
    foamTrack:{value:new Float32Array(44)},speed:{value:0}, contact:{value:0}, waterline:{value:new T.Vector3()}, ring:{value:new T.Vector3(0,0,20)},
  }};
  const ocean = new Reflector(grid,{textureWidth:672,textureHeight:400,multisample:0,clipBias:.001,shader});
  const surface = ocean.material as T.ShaderMaterial;
  const u = surface.uniforms;
  u.whitecaps.value=mask;
  ocean.name = "Tidal basin";
  ocean.rotation.x = -Math.PI/2;
  ocean.frustumCulled = false;
  const reflect = ocean.onBeforeRender;
  const lastEye=new T.Vector3(),lastLook=new T.Quaternion(),lastLens=new T.Matrix4();
  let lastTime=-Infinity;
  // Ripples, lantern scatter and rain still run every frame. Reuse a mirror
  // only while the camera has come to rest on a moored conversation.
  const draw:T.Object3D["onBeforeRender"]=(...args)=>{
    const camera=args[2], now=u.clock.value;
    if(u.contact.value===1&&now>=lastTime&&now-lastTime<.047&&
       lastEye.distanceToSquared(camera.position)<.000001&&
       Math.abs(lastLook.dot(camera.quaternion))>.9999998&&
       lastLens.equals(camera.projectionMatrix))return;
    reflect.call(ocean,...args);
    lastTime=now;lastEye.copy(camera.position);lastLook.copy(camera.quaternion);lastLens.copy(camera.projectionMatrix);
  };
  const capable = renderer.extensions.has("EXT_color_buffer_float") || renderer.extensions.has("EXT_color_buffer_half_float");
  scene.add(ocean);
  let sampleTime=-1;
  const trail=u.foamTrack.value as Float32Array;
  return {
    quality(level:string) {
      const active=level!=="low" && capable;
      ocean.onBeforeRender = active ? draw : () => {};
      lastTime=-Infinity;
      u.reflection.value = +active;
      if (!active) u.tDiffuse.value = null;
      else u.tDiffuse.value = ocean.getRenderTarget().texture;
    },
    pulse(x:number,z:number){u.ring.value.set(x,z,.02);},
    fitHull(root:T.Object3D) {
      const plane=u.waterline.value as T.Vector3;
      plane.set(0,1,0).applyQuaternion(root.quaternion);
      plane.divideScalar(Math.max(.1,plane.y));
      plane.y=root.position.y;
    },
    update(t:number,dt:number,boat:Helm,rain:number,dawn:number,berthed:boolean,ray?:T.Vector3) {
      ocean.position.set(boat.x,0,boat.z);
      u.contact.value=ray?2:berthed?1:0;
      if(berthed)sampleTime=-1;
      else {
        const x=boat.x-1.94*Math.sin(boat.heading),z=boat.z+1.94*Math.cos(boat.heading);
        if(sampleTime<0||sampleTime>t){
          for(let i=0;i<trail.length;i+=4){trail[i]=x;trail[i+1]=z;trail[i+2]=t;trail[i+3]=0;}
          sampleTime=t;
        }
        if(t-sampleTime>.166){
          trail.copyWithin(4,0,40);sampleTime=t;
        }
        trail[0]=x;trail[1]=z;trail[2]=t;trail[3]=Math.min(1,boat.speed*.091);
      }
      if(ray) u.keel.value.set(ray.x,ray.z,1,0);
      else if(berthed) u.keel.value.set(500,500,1,0);
      else u.keel.value.set(boat.x,boat.z,Math.sin(boat.heading),-Math.cos(boat.heading));
      u.clock.value=t;u.speed.value=berthed?0:boat.speed;u.rain.value=rain;u.dawn.value=dawn;
      u.ring.value.z = Math.min(20, u.ring.value.z + dt*4.9);
    },
    dispose(){scene.remove(ocean);ocean.dispose();mask.dispose();grid.dispose();},
  };
}
