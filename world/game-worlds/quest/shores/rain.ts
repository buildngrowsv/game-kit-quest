import * as T from "three";
import { seeded } from "./atelier";
import type { Port } from "./port";

// Water caught on the plank tops. Each impact throws a droplet back up and
// excites a small ring, cropped at the caulking. Reflected colour follows
// the eye and the lantern, even from the opposite end of the gangway.
export function boardRain(p: Port) {
  const random = seeded(4903);
  const hit: number[] = [], uv: number[] = [], stamp: number[] = [], faces: number[] = [];
  for (let i=0; i<332; i++) {
    const apron = i>209;
    const centre = apron ? -4.708 - .287 * Math.floor(11 * random()) : -.145 - .285*Math.floor(16*random());
    const x = (random() - .5) * (apron ? 13.45 : 3.45);
    const offset = (random() - .5) * .229;
    if (x < -2.05 && centre < -4.8 && centre > -7.2) continue;
    const speed = .41+.67*random(), phase = random(), spread = .049+.051*random();
    // First the expanding ring in the plane of the board, then two tiny
    // impact beads in the air above it. Both share impact time and seed.
    for (let role=0; role<3; role++) {
      const base = hit.length / 3;
      for (let j=0; j<4; j++) {
        hit.push(x, .853, centre+offset);
        uv.push(j<2 ? -1 : 1, j===0 || j===3 ? -1 : 1);
        stamp.push(phase,speed,spread,role + offset + .125);
      }
      faces.push(base,base+1,base+2,base,base+2,base+3);
    }
  }
  const g=new T.BufferGeometry();
  g.setAttribute("position",new T.Float32BufferAttribute(hit,3));
  g.setAttribute("uv",new T.Float32BufferAttribute(uv,2));
  g.setAttribute("stamp",new T.Float32BufferAttribute(stamp,4));
  g.setIndex(faces);
  const rain={value:0};
  const m = new T.ShaderMaterial({
    transparent:true, side:T.DoubleSide, blending:T.AdditiveBlending, depthWrite:false,
    uniforms:{rain,clock:p.palette.clock},
    vertexShader: /* glsl */`
      uniform float clock, rain;
      attribute vec4 stamp;
      varying vec2 vRing;
      varying vec3 vShade;
      varying float vFade, vRadius, vOffset;
      void main() {
        float t=fract(clock*stamp.y+stamp.x);
        float role=floor(stamp.w);
        float reach=stamp.z;
        vec3 q=position;
        vec3 eye=transpose(mat3(modelMatrix))*(cameraPosition-(modelMatrix*vec4(position,1.)).xyz);
        vec2 lamp=vec2(sign(q.x)*(q.z< -3. ? 3.57:2.23),q.z< -3.?-5.71:-1.71);
        vec2 beam=normalize(lamp-q.xz-eye.xz);
        float across=dot(lamp-q.xz,vec2(beam.y,-beam.x));
        float gold=exp(-1.48*across*across);
        vShade=mix(vec3(.31,.52,.75),vec3(1.53,.91,.36),gold);
        vRing=uv;
        float k=t/(.345*stamp.y);
        vFade=rain*max(0.,1.-k);
        vRadius=.11+.87*sqrt(min(k,1.));
        vOffset=fract(stamp.w)-.125;
        if(role<.5){
          q.xz+=reach*uv;
          vOffset+=reach*uv.y;
          gl_Position=projectionMatrix*modelViewMatrix*vec4(q,1.);
        } else {
          float u=min(1.,k*(1.99+.61*role));
          float angle=stamp.x*39.52+2.93*role;
          q.xz+=vec2(cos(angle),sin(angle))*.043*u;
          q.y+=.119*u*(1.-u);
          vec4 point=modelViewMatrix*vec4(q,1.);
          point.xy+=uv*vec2(.004,.007)*min(1.,-point.z*.49);
          vFade=rain*(1.-u);
          vRadius=-1.;
          gl_Position=projectionMatrix*point;
        }
      }
    `,
    fragmentShader: /* glsl */`
      varying vec2 vRing;
      varying vec3 vShade;
      varying float vFade, vRadius, vOffset;
      void main() {
        if(vFade<=.006 || abs(vOffset)>.135)discard;
        float d=length(vRing);
        float ink=1.-smoothstep(.12,.95,d);
        if(vRadius>0.) {
          float width=clamp(.51*fwidth(d),.046,.17);
          ink=(1.-smoothstep(.01,width,abs(d-vRadius))) * (.11+.31*abs(vRing.y));
        }
        gl_FragColor=vec4(vShade,vFade*ink);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }
    `,
  });
  const mesh = new T.Mesh(g,m);
  mesh.name = "Drizzle striking the planks";
  mesh.renderOrder=2;
  p.near.add(mesh);
  p.ticks.push((_,state)=>{
    rain.value=state.reduced?0:state.rain??0;
    mesh.visible=rain.value>.001;
  });
}
