import * as THREE from "three";
import { Loft, clamp, curve, mix, plus, sample, shade, tau, type Point } from "./loft";
import type { Sailing } from "./sloop";

// Closed-form damped oscillator. Actuating a sheet or crossing through the eye
// of the wind takes time. A scene cut must not replay the intervening gusts.
export function spring(frequency: number, damping: number) {
  const drag = frequency * damping, ring = Math.sqrt(frequency * frequency - drag * drag);
  let value = 0, speed = 0, previous = -1;
  return (time: number, target: number) => {
    const dt = time - previous;
    if (previous < 0 || dt > .32 || dt < 0) {
      speed = 0;
      value = target;
    } else if (dt > 0) {
      const loss = Math.exp(-drag * dt);
      const q = loss * Math.sin(ring * dt) / ring, p = loss * Math.cos(ring * dt);
      const offset = value - target;
      value = target + offset * (p + drag * q) + speed * q;
      speed = speed * (p - drag * q) - frequency * frequency * q * offset;
    }
    previous = time;
    return value;
  };
}

export type Pressure = {
  gust: number; trim: number; load: number; breath: number; slack: number;
  cross: number; heel: number; pitch: number; spray: number; wet: number;
};

/** One gust reaches the free pennant, helm, sheet and sail in that order.
 * Angular velocity also talks to the tiller when the keel takes a wave. */
export function windLoad(root: THREE.Group) {
  const luff = spring(11.5, .79), trim = spring(5.3, .77), pressure = spring(8.41, .57);
  const heel = spring(5.21, .69), pitch = spring(6.06, .74), wet = spring(2.56, .96);
  const load: Pressure = { gust: 0, trim: 0, load: 0, breath: 0, slack: 0, cross: 0,
    heel: 0, pitch: 0, spray: 0, wet: 0 };
  return (time: number, state: Sailing) => {
    const { wind, speed, helm, reef, rain } = state;
    const turbulence = Math.sin(time * 1.965 - .8) * Math.cos(time * .792) + .412 * Math.sin(time * 5.173);
    const strength = Math.abs(wind);
    const drive = clamp(.234 + strength * .613 + speed * .031);
    load.gust = luff(time, wind + .166 * drive * turbulence);
    load.trim = trim(time, .68 * load.gust - .433 * helm - .641 * root.rotation.z);
    load.cross = Math.min(1, 1.83 * Math.abs(load.gust - load.trim));
    load.breath = drive * (.041 * turbulence + .023 * Math.cos(time * 3.92 + .24));
    load.load = clamp(pressure(time, drive + load.breath - .186 * load.cross));
    load.slack = clamp(1 - load.load + .43 * reef);
    load.heel = heel(time, root.rotation.z);
    load.pitch = pitch(time, root.rotation.x);
    load.spray = clamp(.51 * rain + .044 * speed + .63 * Math.abs(load.heel - root.rotation.z));
    load.wet = clamp(wet(time, .89 * rain + .38 * load.spray));
    return load;
  };
}

// Three twisted strands described by their common outer surface. Broad turns
// cast their own ridged shadows. The lay is measured in metres along the rope.
export function hawser(batch: Loft, points: Point[], r: number, tone = 0xc5a478, step = 1, turns = 0) {
  let length = 0;
  for (let i = 1; i < points.length; i++) {
    const a = points[i - 1], b = points[i];
    length += Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]);
  }
  const pitch = tau * (turns || Math.min(30, length / (r * 7.2)));
  const twist = (t: number, rad: number) => Math.sin(3 * rad - pitch * t);
  batch.sweep(points.map(p => [...p, r]),
    (t, v) => shade(0x4d3022, tone, .688 + .32 * twist(t, tau * v) + .047 * Math.cos(25 * v + t * 93)),
    8, step, undefined, (t, rad) => r * .162 * twist(t, rad));
}

export function cleat(trim: Loft, p: Point, side: number, belayed = false) {
  const at = (x: number, y: number, z: number) => plus(p, [side * x, y, z]);
  // Paired cast knees, a burnished top and a figure-of-eight with a locking hitch.
  for (const s of [-1, 1]) {
    const lower = at(0, .034, .041 * s);
    trim.sweep([[...lower, .039], [...at(0, .081, .033 * s), .025],
      [...at(0, .122, .042 * s), .021]], 0x634337, 7);
    trim.bead(at(0, .054, .086 * s), .017, .014, .016, 0xc38f61, 7, 4);
  }
  trim.sweep([[...at(0, .163, -.167), .004], [...at(0, .152, -.132), .022],
    [...at(0, .124, -.063), .028], [...at(0, .119, 0), .033],
    [...at(0, .124, .063), .028], [...at(0, .152, .132), .022], [...at(0, .163, .167), .004]],
    (t, v) => shade(0x644635, 0xe6b781, .32 + .41 * Math.cos(v * tau) + .2 * Math.cos(t * 13)), 9, 3);
  if (!belayed) return;
  hawser(trim, sample(54, u => {
    const a = u * tau * 2;
    return at(.063 * Math.sin(2 * a), .128 + .05 * Math.cos(2 * a) + .022 * u, .122 * Math.sin(a));
  }), .012, 0xe1be8e);
  hawser(trim, [at(0, .202, 0), at(-.08, .116, .063), at(-.124, .037, .114),
    at(-.145, -.12, .096), at(-.134, -.167, .013)], .013, 0xc7a478, 3);
}

const atPinrail = (x:number, y:number, z:number):Point => [-.073+x-y*.018,.31+y,-.63+z-y*.034];

function lanyard(side:number,turns:number) {
  return sample(turns*21, u => {
    const a = u*tau*turns;
    return atPinrail((.166 + (.047+.018*u)*Math.sin(a))*side,
      .558+.213*Math.cos(a)-.017*u,.248+.051*u-.111*Math.cos(a));
  });
}

// The slack end pays out over the port pin as the peak travels down the
// yard. Measure the actual length of the wound turns once at build time.
export function halyard(batch:Loft, peak:Point, sheave:Point) {
  const lead = batch.vertexCount;
  batch.line([peak,sheave],.014,0xb68d69,8);
  const fixed = batch.vertexCount;
  batch.line([sheave,plus(sheave,[0,.031,.037]),plus(sheave,[-.063,.02,.046]),
    [-.162,3.79,-.734],[-.177,3.69,-.696],atPinrail(-.166,.77,.137)],.012,0xc29d79,7);
  const coils = lanyard(-1,4), first = batch.indexCount;
  hawser(batch,coils,.012,0xe2be91);
  const stride = (batch.indexCount-first)/(coils.length-1);
  const cumulative = [0];
  for(let i=1; i<coils.length; i++){
    const a=coils[i], b=coils[i-1];
    cumulative.push(cumulative[i-1]+Math.hypot(a[0]-b[0],a[1]-b[1],a[2]-b[2]));
  }
  const initialLength=Math.hypot(sheave[0]-peak[0],sheave[1]-peak[1],sheave[2]-peak[2]);
  const limit=cumulative[coils.length-1]+initialLength;
  return {
    lead, fixed,
    draw(geometry:THREE.BufferGeometry, lowered:Point){
      const paid=Math.hypot(sheave[0]-lowered[0],sheave[1]-lowered[1],sheave[2]-lowered[2]);
      let end=coils.length-1;
      while (end>0 && cumulative[end]>limit-paid+.00001) end--;
      geometry.setDrawRange(0,first+stride*end);
    }
  };
}

export function mastFurniture(wood: Loft, trim: Loft) {
  const at = atPinrail;
  for (const side of [-1, 1]) {
    const shoe = at(.105 * side, .054, 0);
    wood.sweep([[...at(.27 * side, 0, 0), .024], [...at(.194 * side, .029, 0), .052, .069],
      [...shoe, .074, .068], [...at(.091 * side, .257, 0), .021, .058]], 0xd8bd92, 8, 2);
    trim.bead(plus(shoe, [side * .057, .011, .05]), .021, .019, .019, 0x9c6f46, 7, 4);
  }
  for (const y of [.118, .211, 1.543, 3.246, 3.424]) {
    const r = .145 - Math.min(y * .071, .076);
    trim.sweep([[...at(0, y - .015, 0), r], [...at(0, y, 0), r + .003],
      [...at(0, y + .046, 0), r]], 0x74513b, 16);
    for (const h of [0, .041]) trim.ring(at(0, y + h, 0), r, r, .006, 0xd29c5e, "xz", 15);
  }
  // A rectangular pinrail projects inboard. Spare line hangs from its own belaying pin.
  wood.sweep([[...at(-.229, .693, .134), .016], [...at(-.207, .693, .134), .061, .028],
    [...at(.206, .693, .134), .061, .028], [...at(.223, .693, .134), .016]], 0xcaa586, 8, 2);
  for (const x of [-.166, -.081, .081, .166]) {
    trim.sweep([[...at(x, .589, .134), .008], [...at(x, .694, .134), .014],
      [...at(x, .752, .134), .014], [...at(x, .792, .134), .023],
      [...at(x, .823, .134), .002]], 0xb3834a, 7);
    if (x !== -.166) trim.line([at(x * .471, 2.94, .101), at(x, .743, .127)], .008, 0xc8b596, 5);
  }
  for (const side of [-1, 1]) {
    const x = side * .166;
    if(side>0) hawser(trim,lanyard(side,4),.012,0xd9b587);
    trim.line(curve(at(x - .068, .659, .18), at(x + .068, .659, .188), [0, -.02, .075]), .014, 0x6e472e);
  }
}

/** Both standing and hauling parts are bent by the same sheet block.
 * The pin on the gunwale remains fixed. As pressure drops the bight hangs. */
export function runningRig(root: THREE.Group, clew: Point) {
  const g = new Loft();
  const foot: Point = [.872, .732, 1.776];
  const upper = plus(clew, [-.042, -.126, .034]);
  const lower = plus(foot, [.061, .043, -.01]);
  for (const center of [lower, upper]) {
    for (const side of [-1, 1]) {
      const cheek = plus(center, [0, 0, .036 * side]);
      g.bead(cheek, .082, .051, .014, 0x8f5632, 10, 6);
      g.ring(cheek, .076, .048, .008, 0x412c23, "xy", 14);
      g.bead(plus(cheek, [0, 0, side * .018]), .017, .018, .008, 0xffc475, 8, 4);
    }
    g.ring(center, .042, .047, .01, 0xca985a, "xy", 13);
  }
  g.ring(clew, .048, .048, .012, 0xc9945e);
  g.line([plus(clew, [-.03, -.043, 0]), plus(upper, [.018, .041, .012])], .016, 0x845e40);
  g.line([foot, lower], .019, 0x98603a);
  for (const [shift, color] of [[-.029, 0xaf8561], [.029, 0xe3c39a]]) {
    hawser(g, sample(35, u => plus(mix(lower, upper, u), [0, shift, shift * .63])), .013, color);
  }
  const line = g.mount(root, "Working sheet • two part purchase", new THREE.MeshStandardMaterial({
    vertexColors: true, roughness: .692, side: THREE.DoubleSide,
  }));
  const p = line.geometry.getAttribute("position") as THREE.BufferAttribute, rest = p.array.slice();
  const weight = Float32Array.from({ length: p.count }, (_, i) => {
    const q = (p.getX(i) - lower[0]) / (upper[0] - lower[0]);
    return q < .045 ? 0 : q > .952 ? 1 : q;
  });
  p.setUsage(THREE.DynamicDrawUsage);
  return (dx: number, dy: number, dz: number, sag: number) => {
    for (let i = 0; i < p.count; i++) {
      const t = weight[i];
      p.setXYZ(i, rest[3*i] + dx*t, rest[3*i+1] + dy*t - sag*t*(1-t)*4, rest[3*i+2] + dz*t);
    }
    p.needsUpdate = true;
  };
}
