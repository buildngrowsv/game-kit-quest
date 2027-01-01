import * as THREE from "three";
import { Loft, Skeleton, clamp, cubic, curve, finish, mix, oiled, plus, saltGlaze, shade, tau, type Point } from "./loft";
import type { Sailing } from "./sloop";
import { boots, brace as railGrip, coat, crook, droppedHood, hinge, reach, sleeves } from "./tailor";
import { spring, type Pressure } from "./tackle";

const bronze = 0xba8a5d, gold = 0xe9bf77, ink = 0x201c1b;
const rudder: Point = [0, .773, 2.397];
const windKnot: Point = [-.397, 1.451, 1.358];

function helm(wood: Loft, trim: Loft) {
  wood.sweep([[0, -.62, 2.66, .007], [0, -.564, 2.588, .05, .228],
    [0, -.313, 2.574, .052, .211], [0, .25, 2.452, .045, .09],
    [0, .721, 2.401, .055, .057], [0, .82, 2.393, .03, .04]], 0xcea077, 10, 2, [0, 0, 1]);
  wood.sweep([[0, .569, 2.498, .003], [0, .752, 2.401, .074], [.027, .818, 2.182, .066],
    [.08, .916, 1.732, .052], [.112, 1.021, 1.24, .03], [.132, 1.033, 1.105, .024], [.15, 1.039, 1.019, .022],
    [.15, 1.039, 1.001, 0]], 0xffd397, 12, 3);
  trim.line([[.113, 1.021, 1.234], [.12, 1.027, 1.205]], .033, bronze, 12);
  trim.line([[.148, 1.039, 1.022], [.145, 1.039, 1.039]], .029, gold, 12);
  for (let i = 0; i < 6; i++) {
    const p = mix([.001, .761, 2.403], [.112, 1.021, 1.24], i * .16);
    trim.bead(plus(p, [0, .065 - .007 * i, 0]), .009, .009, .012, bronze, 6, 4);
  }
  for (const y of [.43, .64]) trim.line([[0, y, 2.41], [0, y + .033, 2.41]], .074, 0x92684e, 12);
  trim.line([[0, .505, 2.516], [0, .688, 2.46], [0, .806, 2.404], [.02, .87, 2.23]], .016, bronze, 9, 3);
}

// Section table: height, skull breadth, front-to-back radius and centreline.
// The nose bridge, sockets and cheeks are sculpted in the same continuous skin.
function portrait(g: Loft, lids:number, gaze:number) {
  const head = g.skin;
  const center = -.392;
  const skull = [
    [1.302, .009, .017, 1.176], [1.314, .042, .055, 1.194], [1.33, .059, .067, 1.202],
    [1.358, .071, .082, 1.215], [1.383, .079, .091, 1.226], [1.407, .079, .095, 1.235],
    [1.432, .082, .099, 1.232], [1.468, .083, .101, 1.239], [1.492, .075, .091, 1.238],
    [1.516, .049, .068, 1.231], [1.53, .002, .003, 1.237],
  ];
  const profile = (u: number, v: number): Point => {
    const x = cubic(skull, u, 1) * Math.sin(tau * v), y = cubic(skull, u, 0);
    const front = Math.max(0, Math.cos(tau * v));
    const z = cubic(skull, u, 3) - cubic(skull, u, 2) * Math.cos(tau * v);
    const bump = (dx: number, dy: number, sx: number, sy: number) =>
      Math.exp(-(((Math.abs(x) - dx) / sx) ** 2 + ((y - dy) / sy) ** 2));
    const shape = .019 * bump(0, 1.391, .011, .034) + .015 * bump(0, 1.372, .013, .012)
      + .008 * bump(.043, 1.385, .024, .017) - .006 * bump(.032, 1.408, .019, .013)
      + .007 * bump(.014, 1.37, .007, .006) + .004 * bump(0, 1.348, .024, .01);
    return [center + x, y, z - shape * front];
  };
  g.sweep([[-.407, 1.174, 1.276, .071], [-.399, 1.269, 1.257, .057],
    [center, 1.35, 1.236, .054], [center, 1.391, 1.24, .065]], 0xa15b38, 15, 3);
  g.surface(45, 60, profile, (u, v, p) => shade(0x713b2e, 0xce8257, .63 + .25 * Math.cos(tau * v)
    - .164 * Math.cos(u * 25) - .196 * clamp((p[1] - 1.407) * 16)), undefined, true);
  for (const s of [-1, 1]) {
    const x = center + s * .033;
    const inner: Point = [x - s * .015, 1.404, 1.143];
    const outer: Point = [x + s * .015, 1.409, 1.159];
    const lid = curve(inner, outer, [0, .0066, -.002], 8);
    const lower = curve(inner, outer, [0, -.0042, -.002], 8);
    g.skin = lids;
    g.surface(8, 2, (t, v) => mix(lid[Math.round(8 * t)], lower[Math.round(8 * t)], v), 0xd3b29a);
    g.line(lid, .0018, 0x3f201a, 5);
    g.line(lower, .0013, 0x885444, 5);
    g.skin = gaze;
    g.bead([x - s * .003, 1.4065, 1.146], .0053, .0055, .0027, 0x483525, 9, 5);
    g.bead([x - s * .004, 1.407, 1.143], .0033, .0033, .0023, 0x160e13, 7, 5);
    g.bead([x - s * .006, 1.4085, 1.141], .0013, .0014, .0008, 0xfff7d2, 6, 4);
    g.skin = head;
    g.sweep([[x - s * .016, 1.421, 1.131, .0028], [x + s * .003, 1.427, 1.139, .0039],
      [x + s * .024, 1.425, 1.158, .002], [x + s * .031, 1.421, 1.169, .0003]], 0x3c231a, 6, 3);
    g.bead([center + s * .011, 1.366, 1.116], .0034, .0018, .002, 0x632e25, 6, 5);
    g.bead([center + s * .076, 1.393, 1.239], .011, .027, .016, 0xb47750);
    g.ring([center + s * .08, 1.363, 1.235], .008, .012, .0017, gold, "xy", 12);
  }
  for (let i = 0; i < 3; i++) g.line(curve([center - .024, 1.346, 1.139], [center + .024, 1.346, 1.139],
    [0, i * .0031 - .0032, -.0124], 9), i === 1 ? .00125 : .0028, [0xb6604e, 0x512b28, 0x9f4d40][i], 5);
}

function hair(g: Loft, head: number, gather: number, fringe: number) {
  const start: Point = [-.393, 1.451, 1.241];
  function crown(t: number, v: number): Point {
    const turn = tau * v + .18 * Math.sin(t * Math.PI);
    const edge = Math.PI * (.621 - .239 * Math.cos(turn)) + .058 * Math.sin(7 * turn);
    const blade = t * edge;
    const r = .099 + .0025 * Math.cos(24 * turn + blade * 4) + .002 * Math.cos(turn * 11);
    return [start[0] + r * Math.sin(blade) * Math.sin(turn), start[1] + .101 * Math.cos(blade),
      start[2] - .124 * Math.sin(blade) * Math.cos(turn)];
  }
  g.surface(23, 64, crown, (u, v) => shade(0x171619, 0x523126, .423 + .26 * Math.sin(v * 153 + u * 13)), undefined, true);
  // Swept locks wrap back to a knotted strand at the nape. A few fly-aways
  // and the loose end share the moving crown and a second wind joint.
  for (const s of [-1, 1]) {
    for (let j = 0; j < 14; j++) {
      const f = j / 13;
      const p: Point = [-.391 + .028 * s, 1.491 - .062 * f, 1.143 + .069 * f];
      g.sweep([[...p, .004], [-.391 + s * (.043 + .046 * f), 1.542 - .11 * f, 1.207, .011],
        [-.392 + s * (.047 + .049 * f), 1.535 - .11 * f, 1.272, .011],
        [-.397 + s * .048, 1.486 - .054 * f, 1.353, .009], [...windKnot, .003]],
        shade(0x1a1618, 0x603c2a, .312 + .237 * Math.sin(j * 17)), 5, 2);
    }
    for (let i = 0; i < 4; i++) {
      const x = -.39 + s * (.071 + i * .004);
      g.sweep([[x, 1.452, 1.184, .005], [x + .004, 1.418, 1.177 + .006 * i, .0045],
        [x - .011, 1.383 - i * .006, 1.193, .003], [x + .012, 1.356 - .01 * i, 1.211, .0001]], ink, 5, 3);
    }
  }
  g.skin = u => [head, gather, u];
  g.bead(windKnot, .064, .043, .046, 0x271b1a, 14, 8);
  g.ring([-.395, 1.45, 1.385], .046, .043, .005, 0x7c4227);
  g.skin = u => [gather, fringe, u * 2.13 - .52];
  for (let i = 0; i < 34; i++) {
    const a = tau * i / 34, z = Math.sin(a) * .029, y = Math.cos(a) * .039;
    const w = i % 5 === 0 ? .00255 : .004 + .003 * Math.cos(a * 3);
    const flick = Math.sin(7*a);
    g.sweep([[-.4, 1.452 + y * .61, 1.372 + z, w],
      [-.331, 1.466 + y, 1.423 + z, w * 1.417], [-.284, 1.443 + y, 1.448 + z, w * .852],
      [-.213 + .014 * flick, 1.469 + y * .847 + .012 * flick, 1.45 + z * .7, w * .554],
      [-.153 + .047 * Math.sin(2 * a), 1.466 + y - .041 * Math.sin(a * 4), 1.474 + z * 1.42, .0006]],
      shade(0x21181a, 0xac7443, .39 + .352 * Math.cos(8 * a)), 5, 3);
  }
}

// Place the elbow at the intersection of two spheres around the shoulder and
// hand. The pole points back over the bench. Both hand contacts stay fixed
// to what is being held, including during a rapid turn to the other side.
function armature(spine: THREE.Bone, joint: THREE.Bone, tiller?: THREE.Bone) {
  const origin = new THREE.Vector3(), hand = new THREE.Vector3(), axis = new THREE.Vector3();
  const pole = new THREE.Vector3();
  const upper = .322, lower = .316;
  const grip = new THREE.Vector3(...reach).sub(new THREE.Vector3(...rudder));
  return () => {
    origin.set(tiller ? .189 : -.131, tiller ? .428 : .423, tiller ? -.121 : -.134)
      .multiply(spine.scale).applyQuaternion(spine.quaternion).add(spine.position);
    if (tiller) hand.copy(grip).applyQuaternion(tiller.quaternion).add(tiller.position);
    else hand.set(...railGrip);
    axis.subVectors(hand, origin);
    const distance = Math.max(.039, axis.length());
    axis.divideScalar(distance);
    pole.set(tiller ? .16 : -.337, tiller ? -.693 : .031, .715);
    pole.addScaledVector(axis, -pole.dot(axis)).normalize();
    const along = (upper*upper + distance*distance - lower*lower) / (2*distance);
    const bend = Math.sqrt(Math.max(.0001, upper*upper - along*along));
    joint.position.copy(origin).addScaledVector(axis, along).addScaledVector(pole, bend);
  };
}

function waxed(asset: (key: string) => THREE.Texture, key: string) {
  const map = asset(key);
  map.colorSpace = THREE.SRGBColorSpace;
  map.wrapS = map.wrapT = THREE.RepeatWrapping;
  map.anisotropy = 4;
  return key === "oilskin" ? oiled(map, .085, .427) : oiled(map, .044, .147);
}

export function seatCourier(root: THREE.Group, asset: (key: string) => THREE.Texture, wood: THREE.MeshStandardMaterial) {
  const rig = new Skeleton(root);
  const spine = rig.joint("coat", [-.433, .738, 1.412]);
  const head = rig.joint("look", [-.397, 1.259, 1.269], spine);
  const lids = rig.joint("eyelids", [-.392,1.4065,1.146],head);
  const gaze = rig.joint("sightline", [-.392,1.4065,1.146],lids);
  const port = rig.joint("bracing elbow", crook);
  const elbow = rig.joint("working elbow", hinge);
  const tiller = rig.joint("tiller and grip", rudder);
  const gather = rig.joint("knotted hair", windKnot, head);
  const fringe = rig.joint("wind tips", [-.282, 1.442, 1.45], gather);
  const cowl = rig.joint("lower hood", [-.407, 1.224, 1.37], spine);
  const hem = rig.joint("wind under coat", [-.43, .825, 1.389], spine);
  const metal = new Loft(rig), cloth = new Loft(rig), hide = new Loft(rig), headMesh = new Loft(rig);
  const arm = new Loft(rig), blade = new Loft(rig), charm = new Loft(rig);
  boots(cloth, hide, metal);
  arm.skin = metal.skin = tiller;
  helm(arm, metal);
  cloth.skin = hide.skin = metal.skin = spine;
  coat(cloth, hide, metal, spine, hem);
  cloth.skin = metal.skin = cowl;
  droppedHood(cloth, metal);
  sleeves(cloth, hide, headMesh, [spine, elbow, port, tiller]);
  headMesh.skin = head;
  portrait(headMesh,lids,gaze);
  hair(headMesh, head, gather, fringe);
  blade.skin = spine;
  blade.sweep([[-.626, .622, 1.392, .008], [-.648, .738, 1.388, .029, .016],
    [-.658, .974, 1.386, .038, .017]], 0x62372e, 9);
  blade.line([[-.692, .967, 1.381], [-.609, .986, 1.393]], .013, gold);
  blade.line([[-.656, .961, 1.389], [-.681, 1.115, 1.366]], .016, 0x583829);
  blade.bead([-.681, 1.113, 1.366], .026, .024, .025, 0x9ccab8);
  charm.skin = spine;
  charm.ring([-.628, .687, 1.628], .029, .03, .005, gold);
  charm.bead([-.628, .687, 1.637], .023, .024, .011, 0x7df0d7);
  const canvas = waxed(asset, "oilskin"), saddlery = waxed(asset, "saddlery");
  canvas.color.setRGB(2.143, 3.253, 4.026);
  saddlery.color.setRGB(3.183, 4.376, 5.207);
  cloth.mount(root, "Eight-gore oilskin coat • folded hood and sleeves", canvas);
  hide.mount(root, "Tanned leather • postbag, harness, boots", saddlery);
  arm.mount(root, "Cedar tiller", wood);
  metal.mount(root, "Copper fittings and hand-sewn edging", saltGlaze({ roughness: .438, metalness: .36 }));
  headMesh.mount(root, "Courier • face, hands, windblown hair", saltGlaze({ roughness: .654 }));
  const sword = blade.mount(root, "Pilgrim's blade", finish({ metalness: .31, roughness: .376 }));
  const glass = charm.mount(root, "Sea glass charm", new THREE.MeshBasicMaterial({ vertexColors: true, toneMapped: false }), false);
  // The back straightens above the bench. Hands remain pinned to the rail
  // and tiller even as the shoulders roll or the tiller comes hard over.
  const bone = rig.bones;
  bone[spine].scale.set(1.206, 1.204, 1.165);
  bone[tiller].rotation.x = .041;
  const working = armature(bone[spine], bone[elbow], bone[tiller]);
  const brace = armature(bone[spine], bone[port]);
  const wrist = spring(14.6, .92), turn = spring(9.7, .73), trail = spring(8.93, .46);
  const glance = spring(9.67,.734), shoulder = spring(6.42,.778);
  let previousReef = -1, reefStart = -10, last = -1;
  return (t: number, state: Sailing, air: Pressure) => {
    const { helm, speed } = state;
    // One look down to check the tiller as the sail comes in. The eyes
    // lead, the near shoulder settles, and the collar catches up last.
    // Skip the gesture across a cut, a resumed save or an instant reef.
    if (t < last || t-last>.32 || state.reef-previousReef>.441) reefStart=-10;
    else if (previousReef<.113 && state.reef>=.113) reefStart=t;
    previousReef=state.reef;
    last=t;
    const elapsed=t-reefStart;
    const attention=clamp(elapsed*3.86)*clamp((1.734-elapsed)*1.21)*clamp(state.reef*2.91);
    const check=glance(t,attention), settle=shoulder(t,check);
    const steer = wrist(t, helm), lean = turn(t, steer);
    const pressure = air.load * .637, balance = Math.sin(t * 1.69);
    const hairLift = trail(t, (air.gust - air.trim * .32) + .21 * Math.sin(5.71 * t));
    const nudge = air.pitch - root.rotation.x;
    bone[tiller].rotation.y = -.137 + .104 * steer;
    bone[spine].position.set(-.388 - .027 * lean + .064 * air.heel, .821 - .018 * Math.abs(lean) + .006 * balance, 1.412 + .07*nudge);
    bone[spine].rotation.set(-.069 - pressure * .079 - .36*air.pitch + .018 * balance - .049*settle,
      -.185*lean + .072 + .014*balance - .117*settle, .126 * lean - .48 * air.heel - .017 * balance - .056*settle);
    working();
    brace();
    const course=-.62*steer+.234*Math.sin(t*.916);
    bone[head].rotation.set(.043 + .033 * balance - .26*air.pitch - .247*check,
      course*(1-.78*check) - .769*check, -.079 * lean - .254*air.heel -.11*check);
    const blink=Math.max(0,Math.cos(1.547*t+.77*Math.sin(.493*t)-1.206))**193;
    bone[lids].scale.y = Math.max(.036,1-.893*blink-.17*air.wet-.12*check);
    bone[gaze].position.set(.0021*(helm + attention)+.0007*Math.sin(3.44*t),-.0013*attention,0);
    bone[gather].rotation.set(.043 * Math.sin(t * 4.11), -.378 + .369*air.gust - .027*speed, -.17 - .147*air.wet + .463*pressure + air.breath);
    bone[fringe].rotation.set(.217 * Math.cos(t * 7.14), .457 * hairLift, .253 * Math.cos(t * 7.422) - .41*hairLift);
    bone[cowl].rotation.set(-.041 * Math.cos(t * 3.96) - pressure * .171, air.gust * .179-.113*settle, .043 * balance);
    bone[hem].rotation.set(-.073*pressure - .023*balance, -.135*air.trim, .102*air.gust - .124*air.heel);
    sword.visible = state.blade;
    glass.visible = state.charm;
    canvas.roughness = .671 - .262 * air.wet;
    saddlery.roughness = .52 - .136 * air.wet;
  };
}
