import { wardrobe } from "./wardrobe";
import * as T from "three";
import {
  Yard,
  Finish as F,
  type P,
  type Shore,
  type Tick,
  TAU,
  sin,
  cos,
  ink,
  brass,
  ivory,
  rope,
  cedar,
  light,
  mix,
  neighbourhood,
  pigment,
} from "./atelier";
import { TideLight } from "./tide-light";

export class Port {
  root = new T.Group();
  ticks: Tick[] = [];
  palette = pigment();
  material = this.palette.material;
  fx = new TideLight(this.palette.clock);
  near = neighbourhood(this.root, "Landing details", 42);
  quayFx = new TideLight(this.palette.clock);
  skyline = new Yard();
  joinery = new Yard();
  detail = new Yard();
  readonly costume: ReturnType<typeof wardrobe>;
  constructor(
    public kind: Shore,
    asset: (key: string) => T.Texture,
  ) {
    this.costume = wardrobe(asset);
    this.root.name = "shore-" + kind;
  }
  add(parent: T.Object3D, yard: Yard, name: string) {
    const mesh = yard.mesh(this.material, name);
    parent.add(mesh);
    return mesh;
  }
  finish() {
    this.add(this.root, this.skyline, "Terraces and harbour");
    const middle = neighbourhood(this.root, "Town detail", 82);
    this.add(middle, this.joinery, "Eaves and gardens");
    this.add(this.near, this.detail, "Pier joinery");
    this.fx.hang(this.root);
    this.quayFx.hang(this.near);
  }
  dispose() {
    const materials = new Set<T.Material>();
    this.root.traverse((object) => {
      if (object instanceof T.Mesh || object instanceof T.Points) {
        object.geometry.dispose();
        if (
          object.material === this.material ||
          object.material.userData.quayPortrait ||
          object.material.transparent
        ) {
          materials.add(object.material);
        }
      }
    });
    for (const m of materials) m.dispose();
    if (!materials.has(this.material)) this.material.dispose();
    this.costume.release();
    this.root.removeFromParent();
    this.root.clear();
    this.ticks.length = 0;
  }
}

export function lantern(b: Yard, x: number, y: number, z: number, scale: number, color = light, fine = false) {
  b.place(
    x,
    y,
    z,
    0,
    () => {
      b.loft(
        0,
        0,
        0,
        [
          [-0.264, 0.086],
          [-0.225, 0.148],
          [-0.145, 0.178],
          [0.148, 0.178],
          [0.23, 0.142],
          [0.256, 0.092],
        ],
        color,
        12,
        F.Light,
      );
      b.loft(
        0,
        0,
        0,
        [
          [0.219, 0.173],
          [0.245, 0.203],
          [0.303, 0.074],
          [0.34, 0.041],
        ],
        ink,
        12,
        F.Glaze,
      );
      b.loft(
        0,
        0,
        0,
        [
          [-0.326, 0.05],
          [-0.307, 0.079],
          [-0.272, 0.128],
          [-0.267, 0.162],
          [-0.229, 0.16],
        ],
        brass,
        12,
        F.Glaze,
      );
      if (fine) {
        for (const [y, r] of [
          [-0.263, 0.174],
          [-0.226, 0.169],
          [0.215, 0.178],
          [0.251, 0.204],
          [0.301, 0.096],
        ]) {
          b.loft(
            0,
            y,
            0,
            [
              [0, r],
              [0.012, r],
              [0.014, r - 0.014],
            ],
            brass,
            12,
            F.Glaze,
          );
        }
        // Six ribbed brass corners and hammered rivets catch the wet highlights.
        for (let j = 0; j < 6; j++) {
          const t = (j * TAU) / 6;
          b.oval([0.179 * sin(t), -0.242, 0.179 * cos(t)], 0.011, 0.011, 0.011, ivory, 6, F.Glaze);
          b.wire(
            [
              [0.043 * sin(t), 0.337, 0.043 * cos(t)],
              [0.126 * sin(t), 0.287, 0.126 * cos(t)],
              [0.211 * sin(t), 0.242, 0.211 * cos(t)],
            ],
            0.0066,
            brass,
            5,
            F.Glaze,
          );
          const angle = t + TAU / 12;
          b.tube(
            [.173 * sin(angle), -.094, .173 * cos(angle)],
            [.173 * sin(angle), .081, .173 * cos(angle)],
            .009,
            .004,
            color,
            5,
            F.Spark,
          );
        }
        b.loft(
          0,
          0.344,
          0,
          [
            [0, 0.052],
            [0.043, 0.044],
            [0.056, 0.017],
          ],
          brass,
          10,
          F.Glaze,
        );
      }
      if (fine) {
        for (let i = 0; i < 6; i++) {
          const a = (i * TAU) / 6;
          b.tube(
            [sin(a) * .182, -.242, cos(a) * .182],
            [sin(a) * .191, .254, cos(a) * .191],
            .013,
            .014,
            0x5b3b27,
            6,
            F.Glaze,
          );
        }
        for(const y of [-.148,.157]){
          b.loft(0,y,0,[[0,.183],[.012,.185],[.016,.178]],0x715539,12,F.Glaze);
        }
        b.wire(
          [
            [0, -0.29, 0],
            [0, -0.36, 0],
            [0.018, -0.408, 0],
          ],
          0.012,
          brass,
        );
        b.loft(
          0.018,
          -0.412,
          0,
          [
            [-0.118, 0.035],
            [-0.044, 0.02],
            [0, 0.01],
          ],
          0xbe3022,
          9,
          F.Silk,
        );
      }
    },
    scale,
  );
}

export function line(a: P, b: P, sag: number, t: number): P {
  const [x, y, z] = mix(a, b, t);
  return [x, y - 4 * sag * t * (1 - t), z];
}
export function cable(b: Yard, from: P, to: P, sag: number, radius = 0.017, color = rope, n = 10) {
  const path: P[] = [];
  for (let i = 0; i <= n; i++) path.push(line(from, to, sag, i / n));
  b.wire(path, radius, color);
}

// Selvage sewn fast along the top. Motion grows towards the free end.
export function silk(b: Yard, a: P, c: P, h: number, color: number, taper = 0.88, amplitude = 1) {
  const n = 5,
    m = h > 1.2 ? 9 : 5;
  for (let j = 0; j <= m; j++) {
    const t = j / m,
      k = 1 - (1 - taper) * t;
    const shade = j === 1 || j === m - 1 ? ivory : color;
    for (let i = 0; i <= n; i++) {
      const u = i / n,
        p = mix(a, c, 0.5 + (u - 0.5) * k);
      p[0] += 0.16 * sin(t * 4.7) * t * h;
      p[1] -= h * t;
      p[2] += 0.11 * sin(u * 8 + t * 3) * t;
      const q = b.vertex(p, shade, F.Silk, u, h * t, 0.84 + 0.21 * sin(u * 8 + t * 3), t * amplitude);
      if (i * j) b.join(q - 1, q, q - n - 1, q - n - 2);
    }
  }
}

export function festoon(port: Port, a: P, z: P, sag: number, color: number, count: number, cloth = false) {
  const b = port.skyline;
  cable(b, a, z, sag, 0.025, cedar, 14);
  for (let i = 1; i < count; i++) {
    const t = i / count;
    const p = line(a, z, sag, t);
    if (cloth && i % 3 !== 0) {
      silk(
        b,
        line(a, z, sag, t - 0.29 / count),
        line(a, z, sag, t + 0.29 / count),
        0.7 + 0.33 * sin(t * 17),
        i % 2 ? color : ivory,
        0.25,
        0.61,
      );
    } else {
      b.tube(p, [p[0], p[1] - 0.155, p[2]], 0.014, 0.014, ink, 5);
      const y = p[1] - 0.365;
      lantern(b, p[0], y, p[2], 0.67, i % 2 ? light : color);
      port.fx.glow(p[0], y, p[2], 1.75, i % 2 ? light : color);
    }
  }
}
