import * as THREE from "three";
import { Loft, Skeleton, clamp, cubic, curve, lerp, mix, oiled, plus, release, saltGlaze, sample, shade, tau, type Point } from "./loft";
import { rigLateen, tack, sparFoot, sparTip } from "./lateen";
import { cleat, hawser, mastFurniture, spring, windLoad, type Pressure } from "./tackle";
import { creel, lanterns, stores } from "./deck";
import { seatCourier } from "./courier";

export type Sailing = { speed: number; helm: number; wind: number; rain: number; blade: boolean; charm: boolean; reef: number };
const pitch = 0x211e1d, paint = 0x3a302b, bronze = 0x8b6750, brass = 0xbf9965;
const rope = 0xc7ae85, timber = 0xb5a18b;

// Lines plan from the stem to the transom. Columns are z, sheer, half-breadth, keel height.
const frames = [
  [-2.64, .98, .026, .43], [-2.37, .77, .27, .03], [-1.97, .65, .52, -.24],
  [-1.34, .56, .76, -.46], [-.59, .514, .91, -.56], [.12, .5, .974, -.58],
  [.77, .516, 1.014, -.55], [1.32, .555, .976, -.47], [1.81, .63, .879, -.29],
  [2.21, .716, .754, -.056],
];
function plank(t: number, h: number, side: number, lap = 0): Point {
  const z = cubic(frames, t, 0);
  const width = cubic(frames, t, 2) * (.054 + .946 * Math.sin(h * 1.48) ** .77);
  return [
    side * (width + lap),
    lerp(cubic(frames, t, 3), cubic(frames, t, 1), h),
    z + (.5 - h) * (.3 - .62 * t) - .146 * clamp((t-.855)*6.897)**2 * h,
  ];
}

function clinker(wood: Loft, trim: Loft) {
  const stripes = [0x74544a, 0x93574b, 0x836054, 0x9e8a77, 0xcab8a8, 0xe1cbb1, 0xdbc9c3, 0xc9afa1, 0xe3d2c9];
  const n = stripes.length;
  for (const side of [-1, 1]) {
    for (let j = 0; j < n; j++) {
      const c = stripes[j];
      wood.surface(57, 6, (u, v) => {
        const cut = Math.cos(53*u + 4*j) * Math.sin(17*u + 5*v) * .0026;
        const crown = .005 * Math.sin(Math.PI*v) + .0038 * Math.sin(v*7.9 + u*20 + 13*j);
        const edge = (j + v)/n;
        const ripple = .013*Math.sin(47*u+j)*Math.sin(Math.PI*edge)/n;
        return plank(u, clamp(edge+ripple), side, .019*(1-v) + crown + cut);
      }, (u, v) => shade(pitch, c, (v === 0 ? .53 : v < .33 ? .89 : 1) - .048 * Math.cos(18*u+5*j)),
        (u, v) => [u * 2.1 + j * .12, .105 * (j + v)]);
      trim.line(sample(32, t => plank(t, j / n, side, .014)), j === 7 ? .016 : .009,
        j === 8 ? 0x665040 : pitch, 5);
    }
    // A gunwale in two materials with a raised brass bead and a dark inner rail.
    wood.sweep(sample(45, t => plank(t, 1, side)).map(p => [...p, .064, .05]),
      (u, v) => shade(0xb09780, 0xfcebd4, .57 + .2*Math.sin(v*tau*5 + u*14) + .234*Math.cos(79*u)),
      12, 1, [0, 1, 0], (u, a) => .0034 * Math.cos(a*8 + 3.6*Math.sin(u*11)) + .0021 * Math.cos(94*u));
    trim.line(sample(32, t => plank(t, 1, side, -.047)), .027, paint);
    trim.line(sample(32, t => plus(plank(t, 1, side, .033), [0, .044, 0])), .009, 0x997a61);
    for (let j = 1; j < 16; j++) {
      const t = j / 16;
      wood.line(sample(6, v => plank(t, .2 + v * .78, side, -.039)), .035, timber, 6);
      for (const h of [.51, .71, .937]) {
        trim.bead(plank(t, h, side, .015), .017, .019, .019, pitch, 7, 4);
        trim.bead(plank(t, h, side, .024), .013, .014, .014, 0xc18f62, 7, 4);
      }
      trim.bead(plus(plank(t, 1, side, .014), [0, .05, 0]), .011, .008, .012, bronze, 6, 4);
    }
    // The stem carries a pair of inset "eyes" so the vessel sees her own way home.
    for (let row = 0; row < 3; row++) {
      const r = [.117, .081, .048][row];
      trim.line(sample(22, s => plank(.169 + r * .29 * Math.cos(tau * s), .762 + r * Math.sin(tau * s), side, .023 + row * .004)),
        [.016, .028, .022][row], [brass, 0x446f6b, pitch][row], 6);
    }
    trim.line(sample(20, s => plank(.22 + s * .22, .756 - .08 * Math.sin(s * Math.PI), side, .024)), .013, brass);
  }
  // Stern boards, stem and keel are real end closures, visible from under the quarter.
  const transom = (x: number, h: number, relief = .022): Point => {
    const bow = h * (1 - x*x);
    return plus(mix(plank(1, h, -1), plank(1, h, 1), x * .5 + .5), [0, -.031*bow, .146*bow + relief]);
  };
  for (let j = 0; j < n; j++) {
    wood.surface(28, 5, (u, v) => transom(2*u-1, (j + v)/n, .018 * (1-v) + .004*Math.sin(Math.PI*v)),
      (u, v) => shade(pitch, stripes[j], .651 + v * .37 - .083*Math.sin(u*27 + j*2.87)), (u, v) => [u, (v + j) / n]);
    trim.line(sample(17, t => transom(t*2-1, j/n, .012)), .008, pitch);
  }
  wood.line(sample(22, t => transom(t*2-1, 1, 0)), .057, 0xe2d4cc, 12);
  trim.line(sample(22, t => transom(t*2-1, .997, .056)), .009, brass);
  // Upright knees and two sets of narrow iron straps reinforce the rudder stock.
  for (const side of [-1, 1]) {
    wood.line(sample(8, t => transom(side*.993, .26+.754*t, 0)), .04, 0xc9a77e, 8);
    for (const q of [.19, .83]) {
      trim.surface(14, 5, (t, u) => transom(side*(q + .033*(u-.5)), .32+.673*t, .02+.005*Math.sin(u*Math.PI)),
        (t,u) => shade(0x372722,0xa67e54, .72*Math.sin(Math.PI*u) + .22*Math.cos(19*t)));
      for (const y of [.408, .573, .787, .927]) trim.bead(transom(q*side, y, .027), .014, .016, .01, brass, 6, 4);
    }
    const post = transom(.9*side, 1, -.085);
    wood.sweep([[...plus(post, [0,-.359,0]), .061], [...post,.045],
      [...plus(post, [0,.116,0]), .057], [...plus(post,[0,.15,0]), .049]], 0xd9bf9b, 8);
    trim.ring(plus(post,[0,.124,0]), .058, .057, .008, bronze, "xz", 11);
    trim.bead(plus(post,[0,.149,0]), .051,.012,.05, 0x95795c, 8, 4);
    // A short safety chain on the transom with interlocking bronze links.
    const eye = transom(side * .576, .995, .043);
    trim.ring(plus(eye, [0, .013, .029]), .031, .038, .008, bronze, "xy", 12);
    for (let i = 0; i < 7; i++) {
      const lower = .044 + i * .033;
      trim.ring(plus(eye, [.014 * Math.sin(i * .7), -lower, .026 - .166 * lower]),
        .016, .027, .0074, i % 2 ? 0xc8b18d : bronze, i % 2 ? "xy" : "yz", 9);
    }
  }
  trim.line([transom(-.14, .431), [0, .267, 2.417], transom(.14, .431)], .033, bronze, 7);
  wood.line(sample(28, t => plank(t, 0, 0)), .062, 0x7b483d, 8);
  wood.sweep([[0, .19, -2.4, .028], [0, .42, -2.49, .067], [0, .89, -2.75, .074], [0, 1.08, -2.8, .061],
    [0, 1.19, -2.695, .058], [0, 1.145, -2.623, .048], [0, 1.085, -2.66, .002]], 0x9c5231, 12, 3);
  trim.line([[0, .97, -2.777], [0, 1.034, -2.798]], .073, brass, 14);

  // Each deck strip follows the run of the hull. Slightly cambered to shed rain.
  const deck = (t: number, x: number): Point => {
    const [w, y, z] = plank(t, 1, 1);
    return [(w - .064) * x, Math.max(.278 + .025 * (1 - x * x), y - .247), z + .109*(1-x*x)*t**10];
  };
  for (let i = 0; i < 13; i++) {
    const f = (v: number) => 2 * (i + v) / 13 - 1;
    wood.surface(38, 5, (u, v) => plus(deck(.064+.936*u, f(v)), [0, -.006*Math.cos(v*tau), 0]),
      (u, v) => {
        const [x,,z] = deck(.064 + .936*u, f(v));
        const shadow = (cx: number, cz: number, radius: number) => Math.exp(-((x-cx)**2 + (z-cz)**2)/(radius*radius));
        const ao = .98 - .47*shadow(-.076,-.637,.293) - .524*shadow(-.423,1.136,.565)
          - .416*shadow(-.13,1.836,.387) - .21 * Math.abs(x);
        return shade(0x2a1d1e, i % 3 === 0 ? 0xe8b182 : 0xffce95,
          (v === 0 || v === 1 ? .31 : 1) * (.846 + .143 * Math.sin(u * 13 + i)) * ao);
      },
      (u, v) => [u * 2.4 + Math.cos(i * 3), (i + v) * .08]);
  }
  for (const [t, length] of [[.335, .23], [.535, .14], [.792, .35]]) {
    const [x, y, z] = plank(t, .96, 1);
    wood.sweep([[-x, y, z, .05, .036], [-x * .92, y, z, length * .49, .04],
      [x * .92, y, z, length * .49, .04], [x, y, z, .025, .036]], 0xffdca4, 12, 1);
    for (const s of [-1, 1]) trim.bead([s * (x - .127), y + .037, z], .021, .012, .021, bronze, 6, 4);
  }
}

function cargo(root: THREE.Group, trim: Loft, wood: Loft) {
  const rig = new Skeleton(root);
  const glass = new Loft(rig);
  const swings: Array<(t:number, p:Pressure)=>void> = [];
  creel(trim);
  stores(wood, trim);
  for (const s of [-1, 1]) {
    // Recovered blue glass floats, each caught in a knotted diamond net.
    for (const t of [ .409, .707, .778 ]) {
      if (s === 1 && t === .707) continue;
      const [x, y, z] = plank(t, 1, s);
      const p: Point = [x + s * .149, y - .118, z];
      const r = .128 + .012 * Math.sin(26 * t);
      const pivot:Point = [x+s*.091,y+.037,z];
      const joint = rig.joint("Lashing at gunwale",pivot);
      const sway = spring(7.31+r*11,.369), rub = spring(9.74,.49);
      const body = rig.bones[joint];
      swings.push((time, air)=>{
        const slap=air.spray*.095*Math.sin(time*5.74+z*1.61);
        const away=sway(time,-s*root.rotation.z + .68*s*(air.heel-root.rotation.z) + slap);
        // Inside motion stops against the wood. The second axis trails
        // behind the wave when the fore and aft lashings take a sea.
        body.rotation.z=s*Math.max(-.057,away);
        body.rotation.x=rub(time,-.63*air.pitch-.117*air.spray+.024*Math.cos(3*time+z));
        body.rotation.y=.163*air.trim + .101*Math.sin(time*1.786+3*t);
      });
      glass.skin = joint;
      glass.bead(p, r, r, r, t === .707 ? 0x7c8e83 : 0x9eafa6, 13, 9);
      for (const q of [-1, 1]) {
        for (let i = 0; i < 5; i++) {
          glass.line(sample(14, u => {
            const a = (i / 5 + q * .351 * u) * tau;
            const span = Math.sin(Math.PI * u) * (r + .006);
            return plus(p, [span * Math.cos(a), (r + .007) * Math.cos(Math.PI * u), span * Math.sin(a)]);
          }), .0089, 0xd9b583, 5);
        }
      }
      trim.line([[x - s * .074, y + .007, z], [x - s * .024, y + .081, z],pivot], .013, rope, 6, 3);
      glass.line([pivot,plus(p,[0,r-.004,0])],.014,rope,6);
      glass.ring(plus(p, [0, r * .94, 0]), .037, .038, .008, rope, "xz", 11);
      trim.line(sample(26, u => [x + .067 * Math.cos(u * tau * 3), y + .07 * Math.sin(u * tau * 3),
        z + u * .082 - .04]), .01, rope, 5);
    }
    for (const t of [.28, .879]) cleat(trim, plank(t, 1, s), s, s < 0 || t > .8);
    trim.line(sample(66, t => [-.388 + .163 * Math.cos(t * tau * 5), .33 + t * .079,
      -.252 + .189 * Math.sin(t * tau * 5) + (s === 1 ? .86 : 0)]), .017, rope);
  }
  // A cross-grained hatch with a brass pull and peened hinge plates.
  for (let i = 0; i < 4; i++) {
    const x = .081 + .111 * i;
    wood.sweep([[x, .628, 1.914, .041, .035], [x, .64, 1.948, .058, .036],
      [x, .655, 2.24, .058, .033], [x, .653, 2.28, .051, .026]], 0xd2bb9f, 9, 2);
    for (const z of [1.982, 2.199]) trim.bead([x, .682, z], .011, .008, .012, bronze, 6);
  }
  trim.line([[.04, .681, 1.976], [.46, .681, 1.976]], .012, bronze, 6);
  trim.ring([.25, .693, 2.203], .049, .038, .009, brass);
  glass.mount(root,"Salt glass • tied fishing floats",saltGlaze({roughness:.163,metalness:.075,emissive:0x1c251e}),false);
  return (time:number, air:Pressure)=>{for(const swing of swings)swing(time,air);};
}

function standingRig(wood: Loft, trim: Loft) {
  const mast: Point = [-.139, 3.762, -.766];
  wood.sweep([[-.072, .27, -.63, .09], [-.077, .55, -.641, .082], [-.106, 2, -.693, .073], [...mast, .056], [-.141, 3.792, -.77, .001]], 0xffdcab, 12);
  wood.line([sparFoot, sparTip], .048, 0xf0bf79, 10);
  for (const t of [.034, .061, .454, .507, .778, .972]) {
    const p = mix(sparFoot, sparTip, t);
    trim.line([mix(sparFoot, sparTip, t - .012), p, mix(sparFoot, sparTip, t + .009)], .055, bronze, 9);
  }
  mastFurniture(wood, trim);
  for (const [y, r, turns] of [[.56, .09, 5], [1.327, .08, 4], [2.85, .071, 6], [3.542, .069, 5]]) {
    trim.line(sample(11 * turns, t => [-.068 - y * .019 + r * Math.cos(t * tau * turns), y + t * .026 * turns,
      -.631 - .035 * (y - .27) + r * Math.sin(t * tau * turns)]), .014, rope);
  }
  trim.line([mast, [0, .987, -2.72]], .011, pitch);
  trim.line([tack, [0, .874, -2.49]], .019, rope);
  const stays: [Point, Point][] = [];
  // Deadeyes and blocks take the load off the mast. Dark scores in their
  // rims carry the rope, with a copper axle on each cheek.
  for (const t of [.04, .77, .966]) {
    const p = mix(sparFoot, sparTip, t);
    const q = t > .5 ? mast : [-.093, 1.426, -.674] as Point;
    const block = plus(p, [-.082, .013, .04]);
    wood.bead(block, .052, .079, .044, 0xd9ac7d);
    trim.ring(block, .049, .078, .01, pitch, "xy", 16);
    trim.bead(plus(block, [0, 0, .04]), .017, .018, .015, brass);
    trim.line([plus(block, [-.032, .022, -.01]), q, plus(block, [.007, .061, .017])], .011, rope, 6);
    trim.line(sample(25, u => plus(p, [.063 * Math.cos(tau * u * 3), (u - .5) * .093,
      .061 * Math.sin(tau * u * 3)])), .013, rope, 5);
  }
  for (const s of [-1, 1]) {
    const head: Point = [s * .055 - .138, 3.613, -.76];
    const dead: Point = s < 0 ? [-.91, .684, -.307] : [.594, .781, -1.787];
    const chain: Point = s < 0 ? [-.91, .538, -.307] : [.594, .638, -1.787];
    stays.push([head, dead]);
    if (s < 0) stays.push([head, [-.985, .547, 1.11]]);
    else stays.push([head, [.975, .547, 1.07]]);
    for (const q of [dead, chain]) {
      wood.bead(q, .04, .057, .057, 0xa06536);
      trim.ring(q, .047, .057, .011, bronze, "yz", 14);
    }
    for (let j = -1; j <= 1; j++) {
      const shift: Point = [.036 * s, 0, j * .023];
      trim.line([plus(dead, shift), plus(chain, shift)], .008, rope, 5);
    }
    for (let i = 0; s < 0 && i < 7; i++) {
      const p = mix(head, dead, .58 + i * .053);
      trim.line(curve(p, mix(head, stays.at(-1)![1], .58 + i * .053), [0, -.037, 0], 4), .008, rope, 5);
    }
  }
  for (const [a, b] of stays) {
    hawser(trim, sample(55, u => mix(a, b, u)), .016, 0xae8667);
    // A worn flax strand winds around the tarred core, visible from the helm.
    trim.line(sample(99, t => plus(mix(a, b, t), [.0126 * Math.cos(tau * t * 21), 0, .0126 * Math.sin(tau * t * 21)])),
      .0048, 0xc5ac8c, 4);
    for (const s of [-1, 1]) {
      const end = plus(b, [s * .073, -.008, s * .092]);
      trim.line(curve(mix(a, b, .881), end, [s * .008, -.023, .01], 5), .009, 0x9c8062, 5);
    }
  }
  return stays;
}

/** Trails slide along the shrouds, break free and split when they hit a ratline. */
function rigRain(root: THREE.Group, stays: [Point, Point][]) {
  const count = 68, xyz = new THREE.BufferAttribute(new Float32Array(count * 12), 3);
  const geo = new THREE.BufferGeometry();
  xyz.setUsage(THREE.DynamicDrawUsage);
  geo.setAttribute("position", xyz);
  const material = new THREE.LineBasicMaterial({ color: 0xc3efff, transparent: true, depthWrite: false });
  const drops = new THREE.LineSegments(geo, material);
  drops.name = "Rain • shrouds and broken falls";
  drops.frustumCulled = false;
  root.add(drops);
  const gravity = new THREE.Vector3(), inverse = new THREE.Quaternion();
  return (time: number, rain: number, speed: number) => {
    drops.visible = rain > .018;
    if (!drops.visible) return;
    material.opacity = .78 * rain;
    const n = Math.ceil(count * Math.sqrt(rain));
    geo.setDrawRange(0, n * 4);
    gravity.set(0, -9.81, 0).applyQuaternion(inverse.copy(root.quaternion).invert());
    for (let i = 0; i < n; i++) {
      const [a, b] = stays[i % stays.length];
      const seed = (i * .381966) % 1, period=.637 + seed*.442;
      const age = (time + i*.7292)%period;
      const flight = Math.max(0, age-.321), slide = Math.min(age,.321);
      const s = seed * .717 + .031 + .936*slide*slide + .601 * flight;
      const kick = .5 * flight * flight;
      const x = lerp(a[0], b[0], s) + gravity.x*kick, y = lerp(a[1], b[1], s) + gravity.y*kick;
      const z = lerp(a[2], b[2], s) + (gravity.z + speed*.448)*kick;
      const trail = .018 + flight*.087, k=i*4;
      // Small fan on impact, then a speeding detached fall. The initial
      // impact point and the sliding bead both lie on the actual stay.
      const split = Math.max(0,1-age*9.6);
      xyz.setXYZ(k,x,y,z);
      xyz.setXYZ(k+1,x+trail*b[0],y-trail*(1.3+flight*3.8),z+trail*(b[2]-a[2]));
      xyz.setXYZ(k+2,x,y,z);
      xyz.setXYZ(k+3,x+split*(seed-.5)*.117,y+.041*split,z-.043*split);
    }
    xyz.needsUpdate = true;
  };
}

export function createBoat(asset: (key: string) => THREE.Texture) {
  const root = new THREE.Group();
  root.name = "The post sloop • Oriel";
  const wood = new Loft(), trim = new Loft(), lamp = new Loft();
  clinker(wood, trim);
  const panes = new Loft();
  const fenders=cargo(root,trim,wood);
  lanterns(wood, trim, lamp, panes);
  const stays = standingRig(wood, trim);
  const cedar = asset("cedar");
  cedar.colorSpace = THREE.SRGBColorSpace;
  cedar.wrapS = cedar.wrapT = THREE.RepeatWrapping;
  cedar.anisotropy = 4;
  const varnish = oiled(cedar, .071, .117);
  varnish.color.setRGB(2.497, 2.841, 3.537);
  wood.mount(root, "Lapstrake cedar • planks, thwarts, spars", varnish);
  // The fine wire, basket reeds and yarn are narrower than a shadow texel.
  // Let the solid deck, uprights, mast and crew cast the moving silhouette.
  trim.mount(root, "Brightwork, lanyards and creel", saltGlaze({ metalness: .19, roughness: .59, bumpMap: cedar, bumpScale: .067 }), false);
  const lampMat = new THREE.MeshBasicMaterial({ color: 0xffe4bf, vertexColors: true, toneMapped: false, side: THREE.DoubleSide });
  const flames = lamp.mount(root, "Wicks • horn lanterns", lampMat, false);
  const paneMat = new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, opacity: .572, depthWrite: false, toneMapped: false, side: THREE.BackSide });
  panes.mount(root, "Smoked horn panes", paneMat, false);
  const wick = flames.geometry.getAttribute("position"), flameRest = wick.array.slice();
  const flame = new THREE.PointLight(0xff963e, .55, 1.86, 2);
  flame.position.set(.42, 1.126, 1.736);
  flame.name = "Light over the after bench";
  root.add(flame);
  const rain = rigRain(root, stays), sail = rigLateen(root, asset), courier = seatCourier(root, asset, varnish);
  const wind = windLoad(root);
  return {
    root,
    update(time: number, state: Sailing) {
      const pressure = wind(time, state);
      fenders(time,pressure);
      rain(time, state.rain, state.speed);
      sail(time, state, pressure);
      courier(time, state, pressure);
      const flicker = 1 + .047 * Math.sin(time * 8.91) + .033 * Math.cos(time * 12.1);
      lampMat.color.setHex(0xffedd5).multiplyScalar(2.26 * flicker);
      paneMat.color.setRGB(1.062*flicker, .914*flicker, .794*flicker);
      const tilt = .023 * Math.sin(time*8.413) - .096 * pressure.heel;
      for (let i=0;i<wick.count;i++) {
        const x=flameRest[3*i], y=flameRest[3*i+1], z=flameRest[3*i+2];
        const rise=clamp((y-(x>0?1.046:1.253))/.173);
        wick.setXYZ(i,x+tilt*rise*rise,y+(flicker-1)*.191*rise,z+pressure.pitch*.047*rise);
      }
      wick.needsUpdate = true;
      flame.intensity = .519 * flicker;
      varnish.roughness = .486 - .24 * pressure.wet;
    },
    dispose: () => release(root),
  };
}
