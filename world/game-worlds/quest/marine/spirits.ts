import * as THREE from "three";
import { tide } from "../water";
import { clamp, release, tau } from "./loft";
import { surfaceOf } from "./hide";
import { spring } from "./tackle";
import { glassRay, silkMoth } from "./wings";
import { ironCrab, bellWhale } from "./deep";
import { SpiritBody, type Spirit, type Intent, type Pose } from "./anatomy";

const ember = new THREE.Color(0xffbd3f), seaGlass = new THREE.Color(0x45f7eb), pearl = new THREE.Color(0xcd96ff);
type Resolver = (key: string) => THREE.Texture;

/** Pearls shed from the water and fall back. The current changes direction
 * before a surge and pushes outwards under the force of a counter. */
function undertow(root: THREE.Group, kind: Spirit) {
  const count = kind === "whale" ? 142 : 93;
  const geo = new THREE.BufferGeometry();
  const vertices = new THREE.BufferAttribute(new Float32Array(count * 6), 3);
  vertices.setUsage(THREE.DynamicDrawUsage);
  geo.setAttribute("position", vertices);
  const waterLight = new THREE.LineBasicMaterial({ transparent: true, depthWrite: false,
    blending: THREE.AdditiveBlending, toneMapped: false });
  const drops = new THREE.LineSegments(geo, waterLight);
  drops.name = "Pearl tide";
  drops.frustumCulled = false;
  root.add(drops);
  const size = kind === "whale" ? 2.13 : kind === "crab" ? 1.71 : 1.19;
  return ({ time, pulse, hurt, strike, surge, shell }: Pose, color: THREE.Color) => {
    waterLight.color.copy(color);
    waterLight.opacity = .72 + .16 * pulse;
    for (let i = 0; i < count; i++) {
      const phase = (i * .61971) % 1;
      const age = (i * .3125 + time * (.53 + .66 * phase)) % 1;
      const direction = i * 2.412 + time * .676 + age * (.62 - 1.17 * surge);
      const spread = size * (.371 + .94 * ((i * .7387) % 1) + .26 * age + .39 * hurt - .21 * shell);
      const x = Math.cos(direction) * spread;
      const z = Math.sin(direction) * spread * (kind === "whale" ? 1.425 : .76) + .657 * strike;
      const fall = .346 + .547 * phase + strike * .82 + hurt * .314;
      const y = -.114 + 4 * age * (1 - age) * fall;
      const d = (1 - 2 * age) * fall * .084;
      const tail = .01 + .01 * Math.sin(tau * age);
      vertices.setXYZ(i * 2, x, y, z);
      vertices.setXYZ(i * 2 + 1, x - z * tail, y + d, z + x * tail);
    }
    vertices.needsUpdate = true;
  };
}

/** Jets follow the skinned edge until detachment, then inherit its velocity.
 * No timers or free-running simulation. A new visit to the fight reseeds them. */
function runoff(root: THREE.Group, spirit: SpiritBody) {
  if (!spirit.runoff.length) return null;
  const rig = spirit.rig.bind(), toRoot = new THREE.Matrix4();
  const anchors = spirit.runoff.map(({ bone, nozzle }) => ({
    bone: rig.bones[bone],
    bind: new THREE.Vector3(...nozzle).applyMatrix4(rig.boneInverses[bone]),
    p: new THREE.Vector3(),
    v: new THREE.Vector3(),
    clearance: 0, impact: 0, wet: 0,
  }));
  const beads = Array.from({ length: anchors.length * 8 }, (_, i) => ({
    anchor: anchors[i % anchors.length], p: new THREE.Vector3(), v: new THREE.Vector3(),
    age: 0, life: .21 + (i * .126371) % .33, phase: (i * .63911) % 1, air: false,
  }));
  // Unequal launch times make two separate columns of breath. The initial
  // droplets keep rising as the valves close and the head sinks again.
  const mist = spirit.vents.flatMap(vent => Array.from({length:141},(_,i)=>{
    const direction = i*2.4, launch = .051+((i*.768597)%1)*.341;
    const radius = (.146+((i*.481615)%1)*.78)*.931;
    const s = Math.sign(vent[0]);
    const p = new THREE.Vector3(...vent);
    return {
      origin:p.clone(), p, launch, age:-1,
      vx:s*(.523+.33*radius)+Math.cos(direction)*radius,
      vy:3.314+1.711*Math.sin(launch*7.72)+.848*Math.sin(21*i),
      vz:-.292+Math.sin(direction)*radius,
      linger:.54+.451*((i*.313147)%1),
    };
  }));
  const geo = new THREE.BufferGeometry(), xyz = new THREE.Float32BufferAttribute((beads.length+mist.length) * 6, 3);
  xyz.setUsage(THREE.DynamicDrawUsage);
  geo.setAttribute("position", xyz);
  const spill = new THREE.LineSegments(geo, new THREE.LineBasicMaterial({
    color: 0xaed4da, transparent: true, depthWrite: false, opacity: .62, blending: THREE.AdditiveBlending,
  }));
  spill.name = "Water shed from the flight edges";
  spill.frustumCulled = false;
  root.add(spill);
  let last = -1;
  const target = new THREE.Vector3(), world = new THREE.Vector3();
  return (time: number) => {
    const step = time - last, reset = last < 0 || step < 0 || step > .19;
    if (!step) return;
    last = time;
    root.updateWorldMatrix(true, true);
    toRoot.copy(root.matrixWorld).invert();
    for (const anchor of anchors) {
      world.copy(anchor.bind).applyMatrix4(anchor.bone.matrixWorld);
      target.copy(world).applyMatrix4(toRoot);
      if (reset) anchor.v.set(0, 0, 0);
      else anchor.v.subVectors(target, anchor.p).multiplyScalar(1 / step).clampLength(0, 3.6);
      const clearance = world.y - tide(world.x, world.z, time);
      // Cross the actual moving water plane at the tip of a claw or wing.
      // A descending fin throws a short fan, a rising fin drains gradually.
      const entering = !reset && clearance < 0 && anchor.clearance >= 0;
      anchor.impact = entering ? clamp((anchor.clearance-clearance)/(step*2.2)) : 0;
      anchor.wet = clearance < .067 ? 1 : reset ? 0 : Math.max(0,anchor.wet-step*.886);
      anchor.clearance = clearance;
      anchor.p.copy(target);
    }
    let drawn = 0;
    for (let j = 0; j < beads.length; j++) {
      const bead = beads[j], { anchor, v, p, life, phase } = bead;
      if (anchor.impact>.06) {
        bead.age=0;
        bead.air=true;
        p.copy(anchor.p);
        p.y -= anchor.clearance;
        v.copy(anchor.v).multiplyScalar(.34);
        const out = 1.13*anchor.impact;
        v.x += Math.cos(phase*tau)*out;
        v.z += Math.sin(phase*tau)*out;
        v.y = .583 + anchor.impact*(.814 + 1.51*phase);
      } else if (reset || bead.age + step >= life) {
        bead.age = reset ? life * phase : 0;
        bead.air = anchor.wet > phase && anchor.clearance>0;
        p.copy(anchor.p);
        v.copy(anchor.v).multiplyScalar(.64);
        v.x += (phase - .5) * .712;
        v.z -= phase * .231;
        v.y -= .264 + phase * .63;
      } else bead.age += step;
      if (!bead.air) continue;
      const t = bead.age;
      const x = p.x + t * v.x, y = p.y + t * v.y - 4.91 * t * t, z = p.z + t * v.z;
      const shutter = (1 - t / life) * .028;
      xyz.setXYZ(drawn++, x, y, z);
      xyz.setXYZ(drawn++, x + shutter * v.x, y + shutter * (v.y - 9.82 * t), z + shutter * v.z);
    }
    for (const speck of mist) {
      const t = spirit.breath - speck.launch;
      const {p,vx,vy,vz,linger} = speck;
      if (t<0 || t>linger) {
        speck.age=-1;
        continue;
      }
      if (reset || speck.age<0 || t<speck.age) p.copy(speck.origin).applyMatrix4(spirit.form.matrix);
      speck.age=t;
      const x=p.x+t*vx+.682*t*t, y=p.y+t*vy-4.905*t*t, z=p.z+t*vz;
      const shutter=.019*(1-t/linger);
      xyz.setXYZ(drawn++,x,y,z);
      xyz.setXYZ(drawn++,x+vx*shutter,y+(vy-9.81*t)*shutter,z+vz*shutter);
    }
    geo.setDrawRange(0,drawn);
    xyz.needsUpdate = true;
  };
}

export function createGuardian(kind: Spirit, asset: Resolver) {
  const root = new THREE.Group(), guardian = new SpiritBody();
  const { form, hide, light, actions } = guardian;
  root.name = kind + " • guardian";
  form.name = "Breath and attack";
  root.add(form);
  const build = { ray: glassRay, moth: silkMoth, whale: bellWhale, crab: ironCrab };
  const rest = build[kind](guardian);
  const material = surfaceOf(kind, asset), skin = material.skin;
  const shine = new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.DoubleSide, toneMapped: false });
  hide.mount(form, "Carved hide", skin);
  light.mount(form, "Tide light • intent", shine, false);
  const phase = { ray: .47, moth: 1.17, whale: .39, crab: .69 }[kind];
  const dust = undertow(root, kind);
  const stream = runoff(root, guardian);
  // Signal first. The whole body follows a fraction later. The bell whale
  // needs more time to reverse its inertia than a silk moth.
  const rate = { ray: 14, moth: 21, whale: 9.3, crab: 13.6 }[kind];
  const closing = spring(rate, .77), driving = spring(rate, .68);
  const advance = spring(rate * 1.23, .73), hit = spring(rate * 1.64, .63);
  const lift = spring(kind === "ray" ? 8.11 : 4.41, .87), roll = spring(5.39,.844);
  let active = true;
  const pose: Pose = { time: 0, strike: 0, hurt: 0, health: 1, pulse: 0, flash: 0, surge: 0, shell: 0 };
  return {
    root,
    update(time: number, state: Intent) {
      const { tell } = state, health = clamp(state.health);
      const strike = clamp(advance(time, state.strike)), hurt = clamp(hit(time, state.hurt));
      const shell = clamp(closing(time, Number(tell === 2)));
      const surge = clamp(driving(time, Number(tell === 1)));
      const flash = clamp(1-shell-surge);
      const beat = time * phase * Math.PI;
      const pulse = (Math.sin(time * [5.71, 3.1, 1.84][tell] + .13) + 1) / 2;
      const current = [ember, seaGlass, pearl][tell] ?? seaGlass;
      Object.assign(pose, { time, strike, hurt, health, shell, surge, flash, pulse });
      const surgeForward = strike * Math.sin((1 - strike) * 2.54 + 1.48);
      const recoil = Math.sin(hurt * Math.PI * 1.52) * hurt;
      const scale = kind === "whale" ? 1.36 : 1;
      form.position.set(.18 * recoil, rest + scale * (.096 * Math.sin(beat) + .34 * surgeForward - .14 * surge + .104 * flash
        + .04 * pulse - .14 * hurt) - .23 * (1 - health), scale * (surgeForward * .99 - .49 * hurt - surge * .25));
      form.rotation.set(-.114 * flash + .074 * surge - .156 * surgeForward + .24 * hurt + .043 * Math.cos(beat),
        .069 * Math.sin(beat * .82) + .13 * recoil, .065 * Math.sin(beat * .7) + .231 * recoil);
      if (kind === "whale" || kind === "ray") {
        // The mantle floats on a three-point patch. Its limbs can lift
        // clear, but the animal only leaves the water during a breach.
        const span = kind === "ray" ? 1.12 : 1.67;
        const {x,y,z} = root.position;
        const dx = span*Math.cos(root.rotation.y), dz = -span*Math.sin(root.rotation.y);
        const port = tide(x-dx,z-dz,time), starboard = tide(x+dx,z+dz,time);
        const swell = .68*tide(x,z,time) + .16*(port+starboard) - y;
        if (kind === "ray") {
          const wingbeat = .056*Math.sin(time*2.524-.866);
          form.position.y = rest+wingbeat+.069*flash-.073*surge+.027*pulse
            -.139*(1-health)+.41*surgeForward-.091*hurt;
        }
        form.position.y += lift(time,swell);
        form.rotation.z += roll(time,(starboard-port)/(.2+2*span));
      }
      if (kind === "whale") {
        // Lead the crest of the same heave used by the pectorals and jaw.
        const period = 2 / phase;
        guardian.breath = (time + period - .318) % period;
        form.position.y += .242 * Math.sin(beat + .82) + .113*surgeForward;
        form.rotation.x -= .1 + .042 * Math.cos(beat);
      }
      if (kind === "moth") form.position.y += .078 * Math.sin(time*7.32-.68);
      shine.color.copy(current).lerp(ember, hurt * .56).multiplyScalar(.92 + pulse * .51 + .38 * strike);
      skin.emissive.copy(current).multiplyScalar(.005 + .023 * pulse + .061 * strike);
      skin.emissive.r += hurt * .143;
      skin.emissive.g += hurt * .021;
      skin.roughness = (kind === "moth" ? .68 : .32) + (1 - health) * .17;
      dust(pose, current);
      for (const action of actions) action(pose);
      stream?.(time);
    },
    dispose() {
      if (!active) return;
      active = false;
      material.release();
      release(root);
    },
  };
}
