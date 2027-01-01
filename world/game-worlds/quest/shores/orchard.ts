import { Yard, Finish as F, type P, TAU, sin, cos, seeded, mix, ivory, cedar, rope, accent, pine } from "./atelier";
import { Port } from "./port";

type Random = () => number;
const leaves = [0x183f39, 0x256354, 0x417454, 0x637f43, 0x939348];
const bloom = [0x923753, 0xb04d67, 0xe87186, 0xf69b9f, 0xffc2b3];
const copper = [0x83363d, 0xae4633, 0xcc5935, 0xe68334, 0xffba50];

function spray(b: Yard, p: P, w: number, angle: number, h: number, color: number) {
  const x = w * cos(angle),
    z = w * sin(angle),
    [px, py, pz] = p;
  const a = b.vertex(p, color, F.Leaf, 0, 0, 0.46);
  b.vertex(
    [px + x * 0.5 + z * 0.282, py + h * 0.66 + w * 0.13, pz + z * 0.5 - x * 0.282],
    color,
    F.Leaf,
    0.5,
    0,
    0.79,
    w * 0.239,
  );
  b.vertex([px + x, py + h, pz + z], color, F.Leaf, 1, 1, 1.326, w * 0.644);
  b.vertex([px + x * 0.5 - z * 0.282, py + h * 0.66, pz + z * 0.5 + x * 0.282], color, F.Leaf, 0.5, 1, 1, w * 0.33);
  b.join(a, a + 1, a + 2, a + 3);
}

// An envelope holds the shade. Individual lobes, leaf sprays and pendant
// flowering whips break up the outline even when seen against the sky.
function crown(p: Port, tip: P, size: number, colours: number[], r: Random) {
  const b = p.skyline,
    a = p.joinery,
    [x, y, z] = tip;
  const n = 9,
    offsets = Array.from({ length: n }, () => 0.719 + r() * 0.453);
  const root = b.vertex([x, y - size * 0.362, z], colours[0], F.Leaf, 0, 0, 0.42);
  for (let j = 0; j < 3; j++)
    for (let i = 0; i < n; i++) {
      const t = (i * TAU) / n,
        radius = size * offsets[i] * [0.77, 1, 0.491][j];
      const point: P = [
        x + radius * cos(t),
        y + size * ([-0.199, 0.016, 0.246][j] + 0.179 * r()),
        z + radius * sin(t),
      ];
      const id = b.vertex(
        point,
        colours[j + (r() < 0.62 ? 0 : 1)],
        F.Leaf,
        i * 0.091,
        j * 0.043,
        0.607 + j * 0.317,
        (0.413 + j * 0.167) * Math.min(size, 0.9),
      );
      const next = id + (i + 1 === n ? 1 - n : 1);
      if (j === 0) b.tri(root, id, next);
      else b.join(id - n, id, next, next - n);
      if (j === 1) {
        for (let k = 0; k < 3; k++)
          spray(
            a,
            point,
            (0.192 + r() * 0.294) * size,
            t + (r() - 0.5) * 1.79,
            (r() - 0.38) * size * 0.38,
            colours[1 + Math.floor(r() * 3)],
          );
        if (colours === bloom && r() < 0.214) {
          const h = (0.34 + r() * 0.61) * size;
          for (let k = 0; k < 6; k++) {
            const offset: P = [point[0] + 0.082 * k, point[1] - (h * k) / 6, point[2]];
            spray(a, offset, size * 0.233, t + (k % 2) * 1.82, -h * 0.315, colours[1 + Math.floor(r() * 4)]);
          }
        }
      }
    }
  const cap = b.vertex([x, y + 0.52 * size, z], colours[4], F.Leaf, 0, 1, 1.2, 0.357);
  for (let i = 0; i < n; i++) b.tri(cap, cap - n + ((i + 1) % n), cap - n + i);
  for (let i = 0; i < 22; i++) {
    const t = r() * TAU,
      d = 0.248 + r() * 0.659;
    const q: P = [x + size * d * cos(t), y + (1 - d) * 0.526 * size, z + size * d * sin(t)];
    spray(a, q, size * (r() * 0.36 + 0.22), t + r() * 0.691, size * r() * 0.229, colours[2 + Math.floor(r() * 3)]);
  }
}

function orchardTree(
  p: Port,
  x: number,
  y: number,
  z: number,
  h: number,
  w: number,
  lean: number,
  colours: number[],
  r: Random,
  giant = false,
) {
  const b = p.skyline,
    a = p.joinery;
  const bend: P = [x + lean * 0.37, y + h * 0.39, z - 0.099 * w],
    fork: P = [x + lean * 0.45, y + h * 0.602, z + 0.17 * w];
  b.loft(
    x,
    y,
    z,
    [
      [-0.594, h * 0.123],
      [0.2, h * 0.118],
      [h * 0.272, h * 0.071, h * 0.063, 0, lean * 0.15],
      [h * 0.39, h * 0.059, h * 0.069, bend[2] - z, bend[0] - x],
      [h * 0.509, h * 0.056, h * 0.053, w * 0.113, lean * 0.281],
      [h * 0.643, h * 0.043, h * 0.056, fork[2] - z, fork[0] - x],
    ],
    0x53323b,
    10,
    F.Grain,
  );
  for (let i = 0; i < 6; i++) {
    const t = (i * TAU) / 6;
    b.tube(
      [x + sin(t) * h * 0.145, y, z + cos(t) * h * 0.165],
      [x, y + h * 0.219, z],
      h * 0.061,
      h * 0.043,
      cedar,
      6,
      F.Grain,
    );
  }
  const count = giant ? 14 : 6;
  for (let i = 0; i < count; i++) {
    const t = i * 2.399 + r() * 0.611,
      u = i / count;
    const from = mix(bend, fork, u * 0.968),
      radial = w * (1.067 - 0.774 * u) * (0.781 + r() * 0.419);
    const knuckle: P = [
      x + lean * 0.731 + cos(t) * radial * 0.548,
      y + h * (0.538 + u * 0.282),
      z + sin(t) * radial * 0.671,
    ];
    const crownPoint: P = [
      x + lean + cos(t) * radial,
      y + h * (0.696 + 0.296 * u + r() * 0.076),
      z + sin(t) * radial,
    ];
    b.tube(from, knuckle, h * 0.054, h * 0.031, 0x532e35, 8, F.Grain);
    b.tube(knuckle, crownPoint, h * 0.035, h * 0.013, 0x6d3d39, 7, F.Grain);
    const s = (giant ? 0.35 : 0.54) * w * (0.8 + 0.518 * r());
    crown(p, crownPoint, s, colours, r);
    const branches = giant ? 4 : 2;
    for (let j = 0; j < branches; j++) {
      const ang = t + (j % 2 ? 1.49 : -1.49) + 0.452 * r(),
        d = 0.452 + r() * 0.704;
      const offset: P = [
        crownPoint[0] + s * cos(ang) * d,
        crownPoint[1] + s * (r() - 0.546) * 0.684,
        crownPoint[2] + s * sin(ang) * d,
      ];
      const v = mix(knuckle, crownPoint, 0.659);
      a.tube(v, offset, h * 0.014, h * 0.006, 0x6b4039, 5);
      crown(p, offset, s * (0.358 + r() * 0.51), colours, r);
    }
  }
}

function vines(p: Port, x: number, y: number, z: number, span: number, r: Random) {
  const b = p.joinery;
  for (let i = 0; i < Math.ceil(span * 2.5); i++) {
    const u = x + span * (r() - 0.5),
      drop = 0.228 + r() * 0.963;
    const start: P = [u, y, z],
      end: P = [u + (r() - 0.5) * 0.221, y - drop, z + 0.055];
    b.tube(start, end, 0.018, 0.012, pine, 4);
    for (let j = 0; j < 11; j++) {
      const v = mix(start, end, j / 11),
        w = (0.072 + r() * 0.137) * (1 - j * 0.051);
      spray(b, v, w, j * 2.399, -w * 0.778, leaves[1 + Math.floor(4 * r())]);
      if (r() < 0.181) spray(b, v, w * 0.69, j * 2.399 + 0.317, w * 0.387, r() < 0.56 ? ivory : accent[p.kind]);
    }
  }
}

export function orchard(p: Port) {
  const r = seeded(1003);
  if (p.kind === "grove") {
    orchardTree(p, 0, 6.37, -25.94, 17.325, 9.189, -2.31, bloom, r, true);
    orchardTree(p, 12.251, 2.283, -22.714, 10.013, 4.746, 2.131, bloom, r);
    orchardTree(p, -12.267, 2.273, -19.627, 11.613, 4.032, -1.173, bloom, r);
    p.fx.petals(-6.13, 10.275, -9.247, 0xffc9cd);
    p.fx.petals(1.148, 9.693, -5.561, 0xffa0bc);
  }
  if (p.kind === "home") {
    orchardTree(p, -10.123, 5.641, -24.796, 10.134, 4.177, -2.051, copper, r);
    orchardTree(p, 10.143, 5.583, -24.131, 8.817, 3.476, 1.834, leaves, r);
    p.fx.petals(-6.673, 9.745, -7.331, 0xffbd59);
  }
  for (const s of [-1, 1]) {
    if (p.kind !== "kiln" || s === -1)
      orchardTree(
        p,
        s * 8.437,
        0.523,
        -10.433,
        5.411 + 1.61 * r(),
        2.327,
        s * 1.88,
        p.kind === "grove" ? bloom : leaves,
        r,
      );
    for (let i = 0; i < 3; i++) {
      const x = s * (15.2 + r() * 1.911),
        z = -15.146 - i * 5.783;
      crown(p, [x, 2.053 + r() * 1.287, z], 1.58, leaves, r);
    }
    for (let i = 0; i < 6; i++) {
      const x = s * (7.134 + i * 0.368),
        z = -7.461 - i * 0.167;
      crown(p, [x, 0.86 + r() * 0.314, z], 0.499, leaves, r);
    }
    p.joinery.board(s * 4.821, 1.799, -7.888, 3.68, 0.23, 0.34, cedar, F.Grain);
    p.joinery.board(s * 4.821, 1.871, -7.691, 3.772, 0.062, 0.056, rope, F.Grain);
    vines(p, s * 4.821, 1.891, -7.665, 3.376, r);
    vines(p, s * 2.522, 7.544, -12.77, 1.322, r);
    vines(p, s * 1.589, 5.929, -12.926, 0.832, r);
    for (const [x, y, z] of [
      [s * 1.983, 1.093, -7.977],
      [s * 6.623, 1.217, -7.51],
      [s * 1.916, 2.344, -9.803],
    ]) {
      p.detail.loft(
        x,
        y,
        z,
        [
          [-0.411, 0.143],
          [-0.162, 0.201],
          [0, 0.219],
          [0.028, 0.247],
        ],
        0x6b4534,
        12,
        F.Glaze,
      );
      for (let i = 0; i < 23; i++)
        spray(p.detail, [x, y, z], 0.16 + r() * 0.193, r() * TAU, 0.257 + r() * 0.317, leaves[(r() * 5) | 0]);
    }
  }
}
