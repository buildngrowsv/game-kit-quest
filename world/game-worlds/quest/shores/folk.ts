// The quay singers. Each one has their own cut of coat, head dress and work tool.
// Feet stay on the boards while the spine, gaze, singing mouth and greeting arm move.
import * as T from "three";
import { Yard, Finish as F, sin, cos, brass, ivory, dye, accent, type Shore, type Tick } from "./atelier";
import { welcome, presentBlade } from "./performance";
import { TideLight } from "./tide-light";
import { profiles, portrait, features, attachFeatures, eyeMotion, type Person } from "./portrait";
import { layers, trousers, forearm, shoulder, fingers } from "./garments";
import { Sculpture, wardrobe } from "./wardrobe";

type Cast = {
  kind: Shore;
  parent: T.Object3D;
  material: T.Material;
  costume: ReturnType<typeof wardrobe>;
  light: TideLight;
  ticks: Tick[];
};

// The same bend drives silhouette, normals and shadow. Rotating the
// grain about the elbow avoids losing volume on the outside of the turn.
function sleeveBend(mesh: T.Mesh, elbow: T.Mesh) {
  const g = mesh.geometry;
  const pos = g.getAttribute("position") as T.BufferAttribute;
  const normal = g.getAttribute("normal") as T.BufferAttribute;
  const p0 = pos.array.slice(), n0 = normal.array.slice();
  const weight = Float32Array.from({length: pos.count}, (_, i) =>
    T.MathUtils.clamp((-pos.getY(i) - 0.195) / 0.214, 0, 1));
  const q = new T.Quaternion(), v = new T.Vector3(), tip = new T.Vector3();
  const down = new T.Vector3(0, -1, 0);
  const bend = new T.Quaternion();
  pos.setUsage(T.DynamicDrawUsage);
  normal.setUsage(T.DynamicDrawUsage);
  g.computeBoundingSphere();
  if(g.boundingSphere) g.boundingSphere.radius += 0.37;
  return () => {
    tip.copy(down).applyQuaternion(elbow.quaternion);
    bend.setFromUnitVectors(down, tip);
    // Allow forearm twist only below the crook. Spreading the bend over a
    // continuous curve keeps the elbow round through the deepest flexion.
    for(let i=0;i<weight.length;i++) {
      const w = weight[i];
      if (w===0) continue;
      v.fromArray(p0, i * 3);
      const along = -v.y - .302;
      if (w < 1) {
        const eased = w * w * (3 - 2 * w);
        q.identity().slerp(bend, eased);
        if (w > .64) q.slerp(elbow.quaternion, T.MathUtils.smoothstep(w, .64, 1));
        const outside = Math.max(0, 1 - Math.abs(along) / .083);
        const tuck = Math.max(0, v.x * tip.x + v.z * tip.z) * 5.8 * outside;
        v.y = 0;
        v.multiplyScalar(1 - tuck).applyQuaternion(q);
        v.y -= along * (1 - w);
        v.addScaledVector(tip, along * w);
      } else {
        q.copy(elbow.quaternion);
        v.y = -along;
        v.applyQuaternion(q);
      }
      pos.setXYZ(i, v.x, v.y - .302, v.z);
      v.fromArray(n0,i*3).applyQuaternion(q);
      normal.setXYZ(i, v.x, v.y, v.z);
    }
    pos.needsUpdate = normal.needsUpdate = true;
  };
}

function singer(c: Cast, name: Person, x: number, z: number, turn: number, height: number, bit = 0) {
  const seated = name === "Luma",
    hip = seated ? 0.551 : 0.94,
    id = profiles[name][4];
  const root = new T.Group(),
    b = new Sculpture(),
    cloth = c.costume.material;
  root.name = name;
  root.position.set(x, 0.852, z);
  root.rotation.y = turn;
  root.scale.setScalar(height);
  c.parent.add(root);
  const shadows = new TideLight(c.light.clock);
  for (const s of [-1, 1]) {
    trousers(b, name, s);
    shadows.pool(s * (seated ? 0.105 : 0.139), 0.006, (seated ? 0.4 : s * (name === "Pell" ? -.043 : .046)) + 0.048, 0.134, 0.245, 0.89);
  }
  shadows.hang(root);
  const legs = b.mesh(cloth, "Sea boots and tucked breeches");
  root.add(legs);
  layers(b, name);
  const torso = b.mesh(cloth, "Coat, scarf and purse");
  torso.position.y = hip;
  root.add(torso);
  const head = new T.Group();
  head.position.set(0, 0.583, 0.027);
  torso.add(head);
  const mobileEyes = c.kind !== "home" ? new Sculpture() : undefined;
  const variants = (seated ? [false, true] : [false]).map((older) => {
    const mesh = portrait(name, older, c.costume.face);
    features(name, older, b, mobileEyes);
    const hair = b.mesh(cloth, "Hair, eyes, ears and headwear");
    attachFeatures(hair, mesh);
    head.add(mesh, hair);
    return { mesh, hair, older };
  });
  const eyes = mobileEyes ? eyeMotion(mobileEyes,name,cloth,head) : undefined;
  let gaze = .091, follow = .091, lastLook = 0;
  const arms = [-1, 1].map((s) => {
    shoulder(b, name, s);
    const sleeve = b.mesh(cloth, "Shoulder seam");
    sleeve.position.set(s * (name === "Pell" ? .188 : name === "Mio" || seated ? .164 : .185),
      name === "Pell" ? .429 : .436, 0);
    torso.add(sleeve);
    forearm(b, name, s);
    const elbow = b.mesh(cloth, "Elbow to folded cuff");
    elbow.position.set(0, -0.302, 0);
    sleeve.add(elbow);
    fingers(b, name, s);
    const hand = b.mesh(cloth, "Palm and phalanges");
    hand.position.set(0, -.294, 0);
    hand.scale.set(.946,.998,.927);
    elbow.add(hand);
    return { sleeve, elbow, hand, deform: sleeveBend(sleeve,elbow) };
  });
  const gesture = name === "Nao" ? presentBlade(root,torso,arms[0]) : undefined;
  const greetReef = name === "Pell" && c.kind === "reef"
    ? welcome(legs, torso, head, arms[0], arms[1]) : undefined;
  let firstWord: number|undefined;
  c.ticks.push((t, state) => {
    root.visible = seated ? state.rescued : !bit || ((state.returned & bit) !== 0) === (c.kind === "home");
    if (!root.visible) { firstWord = undefined; return; }
    if (!c.parent.visible && !state.speaking) { firstWord = undefined; return; }
    const reduced = !!state.reduced;
    const sing = c.kind === "home" && (seated || bit > 0) && state.ending !== "quiet";
    const speaking=(c.kind!=="home"&&state.speaking==="interview")||
      (name==="Nao"&&state.speaking==="forge")||(name==="Ira"&&state.speaking==="inn");
    if(!speaking)firstWord=undefined;
    else firstWord??=t;
    const beat=firstWord===undefined?0:t-firstWord;
    const aside=speaking?T.MathUtils.smoothstep(beat,2.75,4.1)*(1-T.MathUtils.smoothstep(beat,5.13,6.92)):0;
    const look=seated?-.29:sing?(name==="Pell"?.41:name==="Sola"?-.54:-.12):aside*.24;
    const lift = sing ? 0.108 : 0;
    const breath = sin(t * 1.91 + id * 2.71),
      pulse = sin(t * 3.27 + id * 4.13);
    const syllable = Math.max(0, 0.52 + 0.31 * sin(7.81 * t + id) + 0.27 * sin(t * 14.39 + id * 3.19));
    for (const part of variants) {
      part.mesh.visible = part.hair.visible = !seated || state.mother === part.older;
      const weights = part.mesh.morphTargetInfluences;
      if (weights) {
        weights[0] = syllable * (sing ? 0.974 : speaking&&beat<6.1 ? 0.62 : 0.032);
        const phase = (t + 0.437 * id) % (3.62 + 0.073 * id);
        const contact = greetReef && speaking && beat < 4.71;
        weights[1] = reduced ? 0 : contact
          ? T.MathUtils.smoothstep(beat, 1.628, 1.714) - T.MathUtils.smoothstep(beat, 1.733, 1.847)
          : Math.max(0, 1 - Math.abs(phase - 1.174) * 10.1);
        weights[2] = contact ? .345 + .575 * T.MathUtils.smoothstep(beat, .21, .87)
          - .6 * T.MathUtils.smoothstep(beat, 2.61, 4.06) : sing ? .887 : .291;
      }
    }
    const watching = state.speaking==="fight" || state.speaking==="lost";
    const greet=watching ? .05 : c.kind==="home"?.015:name==="Sola"?.31+.086*pulse:.11+.017*breath;
    const balance=name==="Pell"?-.017:name==="Sola"?.025:seated?0:.018;
    torso.position.x=balance+.007*breath;
    torso.position.y=hip+.007*breath;
    torso.rotation.set(
      (seated ? 0.094 : 0.012) + 0.016 * breath+.076*aside,
      0.076 * sin(t * 0.78 + id) + 0.105 * greet+look*.44,
      -0.031 + 0.017 * pulse+balance,
    );
    head.rotation.set(
      (watching ? 0.39 : 0.044) - lift + 0.045 * sin(t * 2.13 + id)+.274*aside,
      -0.69 * turn + 0.02 + 0.096 * sin(t * 0.81 + id)+look,
      -0.106 + 0.068 * sin(t * 1.127 + id),
    );
    const [left, right] = arms;
    if (greetReef && !watching) {
      greetReef(t, speaking ? beat : undefined, reduced, state.speaking === "pier" || state.speaking === "walk");
    } else if (seated) {
      for (const [i, { sleeve, elbow, hand }] of arms.entries()) {
        const s = i * 2 - 1;
        sleeve.rotation.set(-0.174, 0, s * 0.186);
        elbow.rotation.set(-1.069 + 0.029 * breath, 0, -s * 0.293);
        hand.rotation.set(0.604, 0, 0);
      }
    } else {
      left.sleeve.rotation.set(-0.041 + 0.026 * breath, -0.045, -0.187 + 0.031 * breath);
      left.elbow.rotation.set(-0.136 - 0.18 * lift, 0.018, 0.104);
      left.hand.rotation.set(0.023, 0.665, 0.036 - 0.087 * breath);
      right.sleeve.rotation.set(-0.089 - 0.209 * greet, 0.041, 0.178 + 0.429 * greet + 0.035 * breath);
      right.elbow.rotation.set(-0.229 - 0.155 * greet, 0.04, 0.049 + 1.781 * greet + 0.073 * pulse);
      right.hand.rotation.set(0.034 - 0.219 * greet, -0.84 + 0.968 * greet, 0.021 + 0.56 * greet + 0.102 * breath);
      if(watching) {
        // Tuck the forearm in and shield the eyes from spray.
        right.sleeve.rotation.set(-.73, .21, .36);
        right.elbow.rotation.set(-1.44 + .07 * breath, -.32, -.64);
        right.hand.rotation.set(-.39, .45, .17);
        left.sleeve.rotation.x=-.38;
      }else if(name==="Mio"){
        left.sleeve.rotation.set(-.35,-.26,-.42);
        left.elbow.rotation.set(-1.73+.09*breath,.14,.93);
        left.hand.rotation.set(.51,.41,.34);
        right.elbow.rotation.set(-.64-.31*aside,.32,-.19);
      }else if(name==="Sola"||name==="Nao"){
        left.sleeve.rotation.z=-.52;
        left.elbow.rotation.set(-.91,.18,1.09);
        right.sleeve.rotation.x=-.47;
        right.elbow.rotation.set(-.62+.14*breath,.36,-.24);
        right.hand.rotation.set(.22,-.36,-.42);
        if (name === "Nao") {
          const show = speaking ? T.MathUtils.smoothstep(beat, .14, .89)
            - .6 * T.MathUtils.smoothstep(beat, 2.8, 3.57) : 0;
          const offer = !state.blade ? show : .29 * show;
          // Her right hand traces the bevel over the cradle. On purchase
          // she settles back and acknowledges the courier with a nod.
          const assent = state.blade && speaking ? .073 + .052 * breath : 0;
          torso.rotation.y -= .207 * show;
          head.rotation.y += .354 - .583 * offer - .188 * show;
          head.rotation.x += .234 * offer + assent;
          gesture?.(offer,pulse);
          right.sleeve.rotation.set(.037, -.113, .293 - .047 * offer);
          right.elbow.rotation.set(-.243 + .041 * pulse, -.116, -.042 + .014 * offer);
          right.hand.rotation.set(.095, -.88, -.047);
        }
      }else if(name==="Ira"||sing){
        left.sleeve.rotation.set(-.41,.19,-.47);
        left.elbow.rotation.set(-.81-.14*breath,.23,.71);
        right.sleeve.rotation.set(-.33,-.45,.49);
        right.elbow.rotation.set(-.63,-.29,-.77+.07*breath);
      }
    }
    if (eyes) {
      const looking = speaking && !watching;
      const target = looking ? T.MathUtils.clamp(state.look ?? .091,-.73,.73) : .091;
      const dt = T.MathUtils.clamp(t-lastLook,0,.12);
      lastLook=t;
      gaze = reduced ? target : T.MathUtils.damp(gaze,target,32,dt);
      follow = reduced ? target : T.MathUtils.damp(follow,target,6.1,dt);
      const slide = (follow-.091)*.79;
      head.rotation.y+=slide;
      if (looking) {
        head.rotation.z-=.044*slide;
        torso.rotation.y+=.118*slide;
      }
      const residue = looking ? gaze - turn - torso.rotation.y - head.rotation.y : 0;
      eyes(residue,variants[0].mesh.morphTargetInfluences?.[1] ?? 0);
    }
    left.deform();
    right.deform();
  });
}

export function cast(c: Cast) {
  if (c.kind === "home") {
    singer(c, "Ira", 0.462, -1.51, -0.11, 0.98);
    singer(c, "Nao", -2.56, -5.8, 0.55, 1.02);
    singer(c, "Luma", -0.77, -1.55, 0.21, 0.96);
    singer(c, "Pell", -1.197, -3.22, 0.35, 1.05, 1);
    singer(c, "Mio", -0.135, -2.85, 0.03, 0.94, 2);
    singer(c, "Sola", 1.265, -2.93, -0.25, 1.04, 4);
    c.light.pool(0.462, 0.862, -1.51, 0.53, 0.33);
    c.light.pool(-2.56, 0.862, -5.8, 0.46, 0.31);
  } else {
    const bit = { reef: 1, grove: 2, kiln: 4 }[c.kind];
    singer(
      c,
      ({ reef: "Pell", grove: "Mio", kiln: "Sola" } as const)[c.kind],
      0.38,
      -1.42,
      -0.11,
      c.kind === "grove" ? 0.97 : 1.06,
      bit,
    );
    c.light.pool(0.38, 0.862, -1.42, 0.57, 0.4);
    // The signer leaves a knotted cloth and a wax-sealed note at the capstan.
    const letter = new Yard();
    letter.place(0.38, 0.854, -1.4, -0.24, () => {
      letter.board(0, 0.017, 0, 0.66, 0.034, 0.47, dye[c.kind], F.Silk);
      letter.board(0, 0.043, 0, 0.52, 0.019, 0.35, accent[c.kind], F.Silk);
      letter.quad(
        [-0.153, 0.055, 0.095],
        [0.153, 0.055, 0.095],
        [0.138, 0.12, -0.153],
        [-0.147, 0.12, -0.153],
        ivory,
      );
      letter.oval([0, 0.098, -0.016], 0.042, 0.015, 0.043, 0xbc2720);
      letter.wire(
        [
          [-0.28, 0.047, 0.161],
          [-0.22, 0.099, 0.014],
          [-0.26, 0.076, -0.14],
        ],
        0.012,
        brass,
      );
    });
    const token = letter.mesh(c.material, "Forwarding letter");
    c.parent.add(token);
    c.ticks.push((_, state) => {
      token.visible = (state.returned & bit) !== 0;
    });
  }
}
