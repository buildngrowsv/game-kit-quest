// The Bell Below • original joinery, lofting and glazed surfaces.
// A whole terrace (including its lit panes) is a single indexed draw. Units are metres.
import * as T from "three";

export type Shore = "home" | "reef" | "grove" | "kiln";
export interface QuayState {
  returned: number;
  sold: number;
  rescued: boolean;
  lit: boolean;
  ending: string;
  mother: boolean;
  key?: boolean;
  lamps?: number;
  speaking?: string;
  reduced?: boolean;
  blade?: boolean;
  rain?: number;
  look?: number;
}
export type P = [number, number, number];
export type Profile = [y: number, radius: number, depth?: number, offsetZ?: number, offsetX?: number];
export type Tick = (seconds: number, state: QuayState) => void;
export const TAU = Math.PI * 2;
export const ink = 0x192333,
  oak = 0x98503b,
  cedar = 0x63362e,
  rope = 0xd49a5b,
  ivory = 0xffe5a3;
export const tile = 0x1a666d,
  brass = 0xd89640,
  pine = 0x1a413e,
  light = 0xffbe5a;
export const accent = { home: 0xffb531, reef: 0x37eae0, grove: 0xff739e, kiln: 0xff5429 };
export const dye = { home: 0xe58020, reef: 0x1b968f, grove: 0xcf345e, kiln: 0xbe321d };
export enum Finish {
  Satin = 0,
  Plaster = 1,
  Cut = 2,
  Grain = 3,
  Glaze = 4,
  Light = 5,
  Silk = 6,
  Leaf = 7,
  Spark = 8,
}
export const { sin, cos, PI } = Math;
const palette = new Map<number, T.Color>();
const tint = (hex: number) => {
  if (!palette.has(hex)) palette.set(hex, new T.Color(hex));
  return palette.get(hex)!;
};
export function seeded(seed: number) {
  let s = seed;
  return () => (s = (Math.imul(1664525, s) + 1013904223) >>> 0) / 4294967296;
}
export function mix(a: P, b: P, u: number): P {
  return [a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u, a[2] + (b[2] - a[2]) * u];
}
export function len(a: P, b: P) {
  return Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
}

/** Index sharing follows actual joins. Cut stone has creases, turned wood is smooth. */
export class Yard {
  private xyz: number[] = [];
  private rgb: number[] = [];
  private coat: number[] = [];
  private triangles: number[] = [];
  private x = 0;
  private y = 0;
  private z = 0;
  private c = 1;
  private s = 0;
  private scale = 1;
  shade = 1;
  place(x: number, y: number, z: number, yaw: number, draw: () => void, scale = 1) {
    const a = this.x,
      b = this.y,
      d = this.z,
      c = this.c,
      s = this.s,
      k = this.scale,
      v = this.shade;
    this.x += k * (x * c + z * s);
    this.y += k * y;
    this.z += k * (z * c - x * s);
    this.c = c * cos(yaw) - s * sin(yaw);
    this.s = s * cos(yaw) + c * sin(yaw);
    this.scale *= scale;
    draw();
    this.x = a;
    this.y = b;
    this.z = d;
    this.c = c;
    this.s = s;
    this.scale = k;
    this.shade = v;
  }
  vertex([x, y, z]: P, colour: number, f: Finish, u = 0, v = 0, ao = 1, breeze = 0) {
    const c = tint(colour),
      k = this.scale,
      intensity = ao * this.shade;
    this.xyz.push(this.x + (x * this.c + z * this.s) * k, this.y + y * k, this.z + (z * this.c - x * this.s) * k);
    this.rgb.push(c.r * intensity, c.g * intensity, c.b * intensity);
    this.coat.push(u * k, v * k, f, breeze * k);
    return this.xyz.length / 3 - 1;
  }
  tri(a: number, b: number, c: number) {
    this.triangles.push(a, b, c);
  }
  join(a: number, b: number, c: number, d: number) {
    this.triangles.push(a, b, c, a, c, d);
  }
  quad(a: P, b: P, c: P, d: P, colour: number, f = Finish.Plaster, bottom = 0.88, top = 1) {
    const u = len(a, b),
      v = len(a, d);
    const i = this.vertex(a, colour, f, 0, 0, bottom);
    this.vertex(b, colour, f, u, 0, bottom);
    this.vertex(c, colour, f, u, v, top);
    this.vertex(d, colour, f, 0, v, top);
    this.join(i, i + 1, i + 2, i + 3);
  }
  fill(a: P, b: P, c: P, colour: number, f = Finish.Plaster) {
    this.tri(
      this.vertex(a, colour, f, 0, 0, 0.8),
      this.vertex(b, colour, f, len(a, b), 0),
      this.vertex(c, colour, f, 0, len(a, c)),
    );
  }
  // Broad side follows the horizontal normal so angled roof battens keep a constant width.
  beam(a: P, b: P, width: number, depth: number, colour: number, f = Finish.Grain) {
    const x = b[0] - a[0],
      y = b[1] - a[1],
      z = b[2] - a[2];
    const h = Math.hypot(x, z),
      l = Math.hypot(h, y);
    if (l < 0.00001) return;
    const u = h ? -z / h : 1,
      v = h ? x / h : 0;
    const dx = (-v * y) / l,
      dy = h / l,
      dz = (u * y) / l;
    function corner(p: P, i: number, j: number): P {
      return [
        p[0] + (u * width * i + dx * depth * j) / 2,
        p[1] + (dy * depth * j) / 2,
        p[2] + (v * width * i + dz * depth * j) / 2,
      ];
    }
    const r = corner(a, -1, -1),
      s = corner(a, 1, -1),
      t = corner(a, 1, 1),
      w = corner(a, -1, 1);
    const R = corner(b, -1, -1),
      S = corner(b, 1, -1),
      A = corner(b, 1, 1),
      W = corner(b, -1, 1);
    this.quad(r, R, S, s, colour, f, 0.66, 0.7);
    this.quad(s, S, A, t, colour, f, 0.7, 1.05);
    this.quad(t, A, W, w, colour, f, 1.15, 1);
    this.quad(w, W, R, r, colour, f, 0.96, 0.72);
    this.quad(r, s, t, w, colour, f);
    this.quad(R, W, A, S, colour, f);
  }
  board(x: number, y: number, z: number, w: number, h: number, d: number, colour: number, f = Finish.Grain) {
    this.beam([x - w / 2, y, z], [x + w / 2, y, z], d, h, colour, f);
  }
  tube(a: P, b: P, r: number, end: number, colour: number, n = 7, f = Finish.Satin) {
    const dx = b[0] - a[0],
      dy = b[1] - a[1],
      dz = b[2] - a[2];
    const h = Math.hypot(dx, dz),
      l = Math.hypot(h, dy);
    if (l < 0.00001) return;
    const x = h ? -dz / h : 1,
      z = h ? dx / h : 0;
    const start = this.xyz.length / 3;
    for (let i = 0; i < n; i++) {
      const angle = (TAU * i) / n;
      const u = cos(angle),
        v = sin(angle);
      const ax = x * u - ((z * dy) / l) * v,
        ay = (h / l) * v,
        az = z * u + ((x * dy) / l) * v;
      const shade = 0.86 + 0.1 * cos(angle * 3);
      this.vertex([a[0] + ax * r, a[1] + ay * r, a[2] + az * r], colour, f, 0, angle * r, shade);
      this.vertex([b[0] + ax * end, b[1] + ay * end, b[2] + az * end], colour, f, l, angle * end);
      const k = start + 2 * i,
        j = start + 2 * ((i + 1) % n);
      this.join(k, k + 1, j + 1, j);
    }
  }
  wire(path: P[], r: number, colour: number, steps = 5, f = Finish.Satin) {
    for (let i = 1; i < path.length; i++) this.tube(path[i - 1], path[i], r, r, colour, steps, f);
  }
  // A loft may drift in both axes. Used for chimneys, pots, people's features and alder trunks.
  loft(x: number, y: number, z: number, rings: Profile[], colour: number, n = 14, f = Finish.Satin) {
    const start = this.xyz.length / 3;
    for (let j = 0; j < rings.length; j++) {
      const [h, w, d = w, dz = 0, dx = 0] = rings[j];
      const ao = j ? (j === 1 ? 0.87 : 1) : 0.59;
      for (let i = 0; i < n; i++) {
        const angle = (TAU * i) / n;
        this.vertex([x + w * sin(angle) + dx, y + h, z + d * cos(angle) + dz], colour, f, angle * w, h, ao);
        if (j) {
          const a = start + (j - 1) * n + i,
            b = a + (i + 1 === n ? 1 - n : 1);
          this.join(a, b, b + n, a + n);
        }
      }
    }
    const k = start + n * (rings.length - 1);
    for (let i = 1; i + 1 < n; i++) {
      this.tri(start, start + i + 1, start + i);
      this.tri(k, k + i, k + i + 1);
    }
  }
  oval(p: P, w: number, h: number, d: number, colour: number, n = 10, f = Finish.Satin) {
    const rings: Profile[] = [];
    const segments = Math.ceil(n / 2);
    for (let i = 0; i <= segments; i++) {
      const a = PI * ((i * 0.98) / segments + 0.01);
      rings.push([-cos(a) * h, w * sin(a), d * sin(a)]);
    }
    this.loft(...p, rings, colour, n, f);
  }
  mesh(material: T.Material, name: string) {
    const g = new T.BufferGeometry();
    g.setAttribute("position", new T.Float32BufferAttribute(this.xyz, 3));
    g.setAttribute("color", new T.Float32BufferAttribute(this.rgb, 3));
    g.setAttribute("inlay", new T.Float32BufferAttribute(this.coat, 4));
    g.setIndex(this.triangles);
    g.computeVertexNormals();
    g.computeBoundingSphere();
    if (g.boundingSphere) g.boundingSphere.radius += 1.2;
    this.xyz = [];
    this.coat = [];
    this.rgb = [];
    this.triangles = [];
    const m = new T.Mesh(g, material);
    m.name = name;
    m.castShadow = m.receiveShadow = true;
    return m;
  }
}

// The scene's surfaces() pass binds the shared weather atlas and PBR shader to
// all marked architectural batches. The unbound form also supports inspection.
export function pigment() {
  return {
    clock: { value: 0 },
    material: new T.MeshPhongMaterial({ vertexColors: true, side: T.DoubleSide }),
  };
}

export function neighbourhood(parent: T.Object3D, name: string, range: number) {
  const level = new T.LOD(),
    inside = new T.Group();
  level.name = name;
  level.addLevel(inside, 0);
  level.addLevel(new T.Group(), range, 0.04);
  parent.add(level);
  return inside;
}
