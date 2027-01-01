import * as T from "three";
import { at, harbours } from "../chart";
import { tide } from "../water";
import { Yard, type P, TAU, cos, sin, rope, Finish as F } from "./atelier";
import type { Port } from "./port";

// The painter is tied around a fixed post and a moving stem. Its centreline
// is evaluated in quay space so the two ends never jump free of their turns.
function painter(port: Port, side: number) {
  const line = new Yard(), sections = 17, sides = 7;
  const start = new T.Vector3(1.786, side > 0 ? 1.094 : 1.164, side > 0 ? -.275 : -3.138);
  const end = new T.Vector3(), along = new T.Vector3(), across = new T.Vector3(), up = new T.Vector3();
  for (let i = 0; i <= sections; i++) {
    for (let j = 0; j < sides; j++) {
      const a = TAU * j / sides;
      const id = line.vertex([i * .097, .018 * sin(a), .018 * cos(a)], rope, F.Grain, i * .097, .018 * a);
      if (i) {
        const q = j === sides - 1 ? id + 1 - sides : id + 1;
        line.join(id - sides, id, q, q - sides);
      }
    }
  }
  const mesh = port.add(port.near, line, side > 0 ? "Bow painter" : "Stern line");
  const position = mesh.geometry.getAttribute("position") as T.BufferAttribute;
  const normal = mesh.geometry.getAttribute("normal") as T.BufferAttribute;
  position.setUsage(T.DynamicDrawUsage);
  normal.setUsage(T.DynamicDrawUsage);
  mesh.geometry.boundingSphere = new T.Sphere(new T.Vector3(2.86, .92, side > 0 ? -.46 : -3.69), 1.86);
  return (boat: T.Mesh) => {
    end.set(0, .871, 1.886 * side).applyQuaternion(boat.quaternion).add(boat.position);
    // Catenary approximation for shallow droop at fixed line length. A wave
    // pulling the bow offshore reduces the droop and checks the boat's yaw.
    const length = side > 0 ? 1.345 : 2.49;
    const sag = Math.sqrt(Math.max(.009, length * length - end.distanceToSquared(start))) * .298;
    for (let i = 0; i <= sections; i++) {
      const u = i / sections;
      along.subVectors(end, start);
      along.y -= 4 * sag * (1 - 2 * u);
      along.normalize();
      across.set(-along.z, 0, along.x).normalize();
      up.crossVectors(across, along);
      for (let j = 0; j < sides; j++) {
        const a = TAU * j / sides + u * 4.1, c = cos(a), s = sin(a);
        const x = across.x * c + up.x * s, y = up.y * s, z = across.z * c + up.z * s;
        const v = i * sides + j;
        normal.setXYZ(v, x, y, z);
        position.setXYZ(v,
          start.x + (end.x - start.x) * u + .019 * x,
          start.y + (end.y - start.y) * u - 4 * sag * u * (1 - u) + .019 * y,
          start.z + (end.z - start.z) * u + .019 * z);
      }
    }
    position.needsUpdate = normal.needsUpdate = true;
  };
}

export function knotEnds(b: Yard) {
  for (const side of [-1, 1]) {
    const path: P[] = [];
    for (let i = 0; i <= 36; i++) {
      const a = TAU * i / 12;
      path.push([.062 * cos(a), .829 + .00248 * i, side * 1.887 + .062 * sin(a)]);
    }
    b.wire(path, .016, rope, 6);
    b.wire([[-.045, .902, side * 1.89], [.037, .887, side * 1.945],
      [.092, .832, side * 1.899], [.062, .798, side * 1.826], [.022, .769, side * 1.812]], .013, rope, 6);
  }
}

export function afloat(p: Port, boat: T.Mesh) {
  const port = harbours.findIndex(h => h.id === p.kind);
  const centre = at(port, 3.5, -2.347), yaw = harbours[port].yaw - .25;
  const c = cos(yaw), s = sin(yaw);
  const level = (x: number, z: number, t: number) => tide(centre.x + x*c + z*s, centre.z - x*s + z*c, t);
  const bow = painter(p, 1), stern = painter(p, -1), ripple = wash(p,boat,port);
  p.ticks.push((t, state) => {
    const front = level(0, 1.35, t), back = level(0, -1.35, t), middle = level(0, 0, t);
    const left = level(-.42, 0, t), right = level(.42, 0, t);
    const surge = state.reduced ? 0 : sin(t * 1.25 + .38);
    const check = Math.tanh(1.73 * surge);
    const roll = Math.atan2(right - left, .84) * .71 + .029 * surge;
    const pitch = Math.atan2(back - front, 2.7) * .86;
    const heave = .42 * middle + .165 * (front + back) + .125 * (left + right);
    const crest = Math.max(middle, (left + right) * .5, .5 * (front + back));
    boat.position.set(3.5 + .043 * check, .053 + heave + Math.max(0, crest - heave - .039), -2.347 + .014 * surge);
    boat.rotation.set(pitch, -.25 + .012 * check, roll, "YXZ");
    if (p.near.visible) {
      bow(boat);
      stern(boat);
      ripple(t);
    }
  });
}

// Each cross-section has three rounded lays. Light and the darker interstices
// revolve together around the core, including where the line falls slack.
export function handrail(b:Yard, from:P, to:P, fall:number, thickness:number) {
  const sections=34, sides=9;
  const dx=to[0]-from[0],dy=to[1]-from[1],dz=to[2]-from[2];
  const breadth = Math.hypot(dx,dz), ax = -dz/breadth,az = dx/breadth;
  for (let i=0;i<=sections;i++) {
    const t=i/sections, along=dy-4*fall*(1-2*t);
    const d=Math.hypot(breadth,along);
    const upX=az*along/d, upY=-breadth/d, upZ=-ax*along/d;
    for (let j=0;j<sides;j++) {
      const a=TAU*j/sides+.426*i;
      const radius=thickness*(j%3===0?.821:1.107);
      const q=b.vertex([
        from[0]+dx*t + radius*(ax*cos(a)+upX*sin(a)),
        from[1]+dy*t-4*t*(1-t)*fall + radius*upY*sin(a),
        from[2]+dz*t + radius*(az*cos(a)+upZ*sin(a)),
      ], j%3===0 ? 0x775434 : j%3===1 ? 0xd3a771 : 0xf0cb98, F.Silk,t*breadth,a*thickness);
      if(i>0) {
        const next=j===sides-1 ? q+1-sides : q+1;
        b.join(q-sides,q,next,next-sides);
      }
    }
  }
}

// A moored hull sheds small wavelets as the painter checks its motion. Fit a
// narrow strip to the wet cross-section of each strake, sampling real water
// heights at both edges. It stays in quay space while the boat rolls.
function wash(p:Port, boat:T.Mesh, port:number) {
  const sections=20, g=new T.BufferGeometry();
  const position=new T.BufferAttribute(new Float32Array((sections+1)*4*3),3).setUsage(T.DynamicDrawUsage);
  const uv:number[]=[], indices:number[]=[];
  for(let s=0;s<2;s++){
    for(let i=0;i<=sections;i++){
      const k=uv.length/2;
      uv.push(i/sections,0,i/sections,1);
      if(i)indices.push(k-2,k-1,k,k,k-1,k+1);
    }
  }
  g.setAttribute("position",position);
  g.setAttribute("uv",new T.Float32BufferAttribute(uv,2));
  g.setIndex(indices);
  g.boundingSphere=new T.Sphere(new T.Vector3(3.5,.08,-2.347),2.42);
  const drive={value:0};
  const m=new T.ShaderMaterial({
    uniforms:{clock:p.palette.clock,drive},
    transparent:true,depthWrite:false,side:T.DoubleSide,
    vertexShader:`
      varying vec2 vLine;
      void main(){
        vLine=uv;
        gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
      }`,
    fragmentShader:`
      uniform float clock, drive;
      varying vec2 vLine;
      void main(){
        float s=vLine.x, r=vLine.y;
        float crest=.266+.047*sin(34.*s-clock*2.7)+.019*cos(s*91.+4.*clock);
        float foam=.49+.29*sin(37.*s-1.31*clock)+.19*sin(72.*s+clock*2.6);
        float d=abs(crest-r);
        float edge=1.-smoothstep(.014,.092+foam*.077,d);
        float line=fract(r*1.93-.552*clock+.073*cos(41.*s+clock));
        float ring=(1.-smoothstep(.01,.088,abs(line-.5)))*(1.-r);
        float contact=1.-smoothstep(.07,.87,r);
        float bubbles=.52+.31*sin(411.*s+4.1*clock+15.*r)+.16*cos(537.*s+1.9*clock);
        float light=(edge*.79+ring*.53)*(.33+.64*foam)*(.57+.65*bubbles);
        float fade=smoothstep(0.,.11,min(s,1.-s));
        vec3 col=mix(vec3(.011,.036,.048),vec3(.51,.83,.868),light);
        gl_FragColor=vec4(col,fade*drive*(contact*.51+light*.49));
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
  });
  const mesh=new T.Mesh(g,m);
  mesh.name="Moving strake waterline";
  mesh.renderOrder=2;
  p.near.add(mesh);
  const jetty=harbours[port], c=cos(jetty.yaw),s=sin(jetty.yaw);
  const q=new T.Vector3();
  return (time:number) => {
    drive.value=.66+Math.min(.34,Math.abs(boat.rotation.z)*4.83);
    let k=0;
    for(const side of [-1,1]) {
      for(let i=0;i<=sections;i++){
        const u=2*i/sections-1, z=1.813*u;
        const width=(1-Math.abs(u)**2.15)*(.991-.121*u)+.021;
        q.set(.268*side*width,-.053,z).applyQuaternion(boat.quaternion).add(boat.position);
        const sample=tide(jetty.x+c*q.x+s*q.z,jetty.z+c*q.z-s*q.x,time);
        const wet=.222+1.179*(sample-q.y);
        for(let j=0;j<2;j++){
          const x=side*(width*(wet-.046)+j*(.229+.086*width));
          q.set(x,-.053,z).applyQuaternion(boat.quaternion).add(boat.position);
          const level=j?tide(jetty.x+c*q.x+s*q.z,jetty.z+c*q.z-s*q.x,time):sample;
          position.setXYZ(k++,q.x,level+.009,q.z);
        }
      }
    }
    position.needsUpdate=true;
  };
}
