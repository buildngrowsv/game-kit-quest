import * as THREE from "three";
import { Loft, Skeleton, curve, plus, sample, type Point } from "./loft";
export type Spirit = "ray" | "moth" | "crab" | "whale";
export type Intent = { tell: number; strike: number; hurt: number; health: number };
export type Pose = { time: number; strike: number; hurt: number; flash: number; surge: number; shell: number; health: number; pulse: number };
export type Action = (pose: Pose) => void;
export const ink = 0x0d182c, gold = 0xe2a953, sides = [-1, 1];

/** One skeleton controls the shell, ornament and pupils, including any folding wing. */
export class SpiritBody {
  readonly form = new THREE.Group();
  readonly rig = new Skeleton(this.form);
  readonly hide = new Loft(this.rig);
  readonly light = new Loft(this.rig);
  readonly actions: Action[] = [];
  readonly runoff: { bone: number; nozzle: Point }[] = [];
  readonly vents: Point[] = [];
  // Seconds since the back last broke the surface on the whale's heave.
  breath = 0;

  weight(which: Loft["skin"]) {
    this.hide.skin = this.light.skin = which;
  }

  hinge(name: string, at: Point, action: (bone: THREE.Bone, pose: Pose) => void, parent = 0) {
    const id = this.rig.joint(name, at, parent), bone = this.rig.bones[id];
    this.actions.push(p => action(bone, p));
    return id;
  }

  // A wet double lid surrounds a recessed pupil, lit iris ring and a pin of reflected sky.
  eye(center: Point, r: number, s: number, aquatic = false) {
    const { hide, light } = this;
    const parent=typeof hide.skin==="number" ? hide.skin : 0;
    const close = (time:number, hurt:number, shell:number) => {
      const blink = Math.max(0, Math.cos(time*1.39+.034*s)) ** 143;
      return Math.min(1,blink*.981+.55*hurt+.196*shell);
    };
    const eye = this.hinge("iris", center, (bone, { time, hurt, shell }) => {
      bone.scale.y = Math.max(.047,1-close(time,hurt,shell))*(aquatic ? .68 : 1);
      bone.rotation.y = -.132*s+.073*Math.sin(2.17*time)+.086*Math.sin(.806*time);
    },parent);
    const was = hide.skin;
    if (aquatic) {
      const at = (x: number, y: number, z: number) => plus(center, [x * s * r, y * r, z * r]);
      hide.bead(center, 1.24*r, .71*r, r*.593, 0x0c1420, 16, 10);
      this.weight(eye);
      light.bead(at(.074, .013, .474), .736 * r, .77 * r, .236 * r, 0x99b0b7, 15, 8);
      hide.bead(at(.092, .054, .682), .503 * r, .576 * r, .181 * r, 0x0b1423, 15, 8);
      light.bead(at(-.185, .326, .848), .13 * r, .097 * r, .037 * r, 0xffffff);
      for (const sign of sides) {
        const lid=this.hinge("orbital fold",center,(bone,{time,hurt,shell})=>{
          bone.rotation.x=sign*(sign>0 ? .567 : .327)*close(time,hurt,shell);
        },parent);
        this.weight(lid);
        hide.surface(16,4,(u,v)=>{
          const arch=Math.sin(Math.PI*u);
          return at(-1.19+u*2.38,sign*arch*(.489+.462*v),.369+(.503-.431*v)*arch);
        },(_,v)=> v===0?0x182339:sign>0?0x335369:0x7e9391);
        hide.sweep([[...at(-1.94, -.39, -.21), .04 * r], [...at(-.926, sign * .537, .426), .189 * r],
          [...at(-.026, sign * .637, .655), .132 * r], [...at(.844, sign * .468, .493), .169 * r],
          [...at(1.7, .482, -.451), .027 * r]], sign > 0 ? 0x31435a : 0x5b7581, 8, 3);
      }
      this.weight(was);
      return;
    }
    hide.bead(center, r * 1.11, r, r * .68, ink, 15, 10);
    this.weight(eye);
    light.bead(plus(center, [0, 0, .516 * r]), .743 * r, .78 * r, r * .25, 0xfff3df, 14, 8);
    hide.bead(plus(center, [-s * r * .084, -.023 * r, .744 * r]), .395 * r, .633 * r, r * .19, 0x080f28, 12, 8);
    light.bead(plus(center, [-.206 * r, .307 * r, .947 * r]), .158 * r, .169 * r, .065 * r, 0xffffff, 8);
    hide.line(sample(13, q => plus(center, [s * Math.cos(Math.PI * q) * r * 1.1, (.85 * Math.sin(Math.PI * q) + .05) * r, .266 * r])), r * .113, gold);
    this.weight(was);
  }

  // Curved feeler, suspended teardrop and finely tapering tip.
  lure(from: Point, tip: Point, bend: Point, width: number, color: number) {
    const path = curve(from, tip, bend);
    this.hide.sweep(path.map((p, i) => [...p, width * (1 - i / 18)]), color, 8, 1);
    this.light.bead(tip, width * 1.19, width * 1.55, width * 1.19, 0xfff7fd, 9);
  }
}
