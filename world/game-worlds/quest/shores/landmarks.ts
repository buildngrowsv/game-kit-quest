// The town clock has no bell, the needle points to a suspended glass armillary,
// the orchard carries a silk ray and Sola's flues breathe over a tide mill.
import {
  Yard,
  Finish as F,
  type P,
  TAU,
  PI,
  cos,
  sin,
  seeded,
  ink,
  ivory,
  brass,
  oak,
  cedar,
  tile,
  accent,
  light,
  rope,
} from "./atelier";
import { Port, cable, festoon, line, lantern, silk } from "./port";
import { TideLight } from "./tide-light";

function signal(port: Port, p: P, h: number) {
  const b = port.skyline,
    c = accent[port.kind];
  b.loft(
    ...p,
    [
      [-h * 0.54, h * 0.352],
      [-h * 0.47, h * 0.387],
      [-h * 0.421, h * 0.248],
    ],
    brass,
    14,
    F.Glaze,
  );
  b.loft(
    ...p,
    [
      [h * 0.351, h * 0.337],
      [h * 0.48, h * 0.419],
      [h * 0.571, h * 0.11],
    ],
    tile,
    14,
    F.Glaze,
  );
  const q = new Yard();
  for (let i = 0; i < 6; i++) {
    const a = (TAU * i) / 6;
    b.tube(
      [p[0] + 0.34 * h * sin(a), p[1] - 0.493 * h, p[2] + 0.34 * h * cos(a)],
      [p[0] + 0.34 * h * sin(a), p[1] + 0.404 * h, p[2] + 0.34 * h * cos(a)],
      0.034 * h,
      0.03 * h,
      cedar,
      7,
    );
  }
  b.loft(
    ...p,
    [
      [-0.422 * h, 0.193 * h],
      [-0.286 * h, 0.263 * h],
      [0.281 * h, 0.263 * h],
      [0.373 * h, 0.18 * h],
    ],
    ink,
    12,
    F.Glaze,
  );
  q.loft(
    0,
    0,
    0,
    [
      [-0.43 * h, 0.21 * h],
      [-0.293 * h, 0.288 * h],
      [0.272 * h, 0.291 * h],
      [0.387 * h, 0.205 * h],
    ],
    c,
    12,
    F.Spark,
  );
  const m = port.add(port.root, q, "Answering light");
  m.position.set(...p);
  const fx = new TideLight(port.palette.clock);
  fx.glow(0, 0, 0.276 * h, h * 4.94, c);
  fx.glow(0, 0, 0.285 * h, h * 1.916, ivory);
  fx.hang(m);
  port.ticks.push((t, state) => {
    m.visible = port.kind === "home" ? state.rescued : state.lit;
    m.scale.x = 1.017 + 0.036 * sin(t * 4.1);
  });
}
function ring(b: Yard, x: number, y: number, z: number, r: number, w: number, color: number, n = 36) {
  const path: P[] = [];
  for (let i = 0; i <= n; i++) path.push([x + sin((TAU * i) / n) * r, y + cos((TAU * i) / n) * r, z]);
  b.wire(path, w, color, 6, F.Glaze);
}
function campanile(p: Port) {
  const a = p.joinery,
    b = p.skyline,
    z = -22.3;
  b.loft(
    0,
    7,
    z,
    [
      [0, 3.779],
      [0.5, 3.462],
      [2.73, 3.287],
      [2.957, 3.21],
      [7.278, 3.021],
      [7.761, 3.233],
    ],
    0xb36a4b,
    8,
    F.Plaster,
  );
  for (let i = 0; i < 8; i++) {
    const angle = ((i + 0.5) * PI) / 4;
    b.place(2.96 * sin(angle), 10.1, z + 2.96 * cos(angle), angle, () => {
      b.board(0, 2.086, 0, 2.464, 4.683, 0.068, 0xdb9560, F.Plaster);
      b.board(0, 1.338, 0.109, 0.721, 2.315, 0.15, ink);
      b.board(0, 1.359, 0.194, 0.555, 2.096, 0.053, light, F.Light);
      b.beam([0, 0.261, 0.244], [0, 2.437, 0.244], 0.056, 0.069, ink);
      b.beam([1.181, 0, 0.124], [1.181, 4.428, 0.124], 0.146, 0.151, cedar);
    });
    const x = 2.536 * sin(angle),
      zz = z + 2.536 * cos(angle);
    b.loft(
      x,
      15.72,
      zz,
      [
        [0, 0.281],
        [0.482, 0.279],
        [0.621, 0.185],
        [3.077, 0.185],
        [3.144, 0.339],
        [3.609, 0.396],
      ],
      0xbe754c,
      9,
      F.Cut,
    );
    const X = 2.536 * sin(angle + PI / 4),
      Z = z + 2.536 * cos(angle + PI / 4);
    b.beam([x, 18.321, zz], [(x + X) * 0.5, 19.294, (zz + Z) * 0.5], 0.273, 0.28, cedar);
    b.beam([X, 18.321, Z], [(x + X) * 0.5, 19.294, (zz + Z) * 0.5], 0.273, 0.28, cedar);
  }
  for (const [y, w] of [
    [9.55, 3.962],
    [14.741, 3.798],
    [19.152, 3.663],
  ]) {
    b.loft(
      0,
      y,
      z,
      [
        [-0.227, w * 0.803],
        [0, w],
        [0.276, w * 1.021],
        [0.607, w * 0.777],
        [0.721, w * 0.748],
      ],
      tile,
      16,
      F.Glaze,
    );
    b.loft(
      0,
      y,
      z,
      [
        [0.061, w * 1.014],
        [0.125, w * 1.018],
      ],
      brass,
      16,
      F.Glaze,
    );
  }
  b.loft(
    0,
    19.465,
    z,
    [
      [0, 3.754],
      [0.512, 2.737],
      [1.138, 2.125],
      [2.087, 1.414],
      [3.356, 0.657],
      [4.131, 0.216],
    ],
    tile,
    16,
    F.Glaze,
  );
  for (let i = 0; i < 12; i++) {
    const t = (i * TAU) / 12;
    b.wire(
      [
        [3.77 * sin(t), 19.502, z + 3.77 * cos(t)],
        [2.138 * sin(t), 20.593, z + 2.138 * cos(t)],
        [0.635 * sin(t), 22.802, z + 0.635 * cos(t)],
        [0, 23.578, z],
      ],
      0.06,
      brass,
      6,
      F.Glaze,
    );
  }
  b.loft(
    0,
    23.428,
    z,
    [
      [0, 0.311],
      [0.248, 0.347],
      [0.59, 0.156],
      [1.329, 0.049],
    ],
    brass,
    10,
    F.Glaze,
  );
  b.oval([0, 24.117, z], 0.312, 0.323, 0.312, brass, 10, F.Glaze);
  b.tube([0, 24.653, z], [2.623, 24.653, z], 0.044, 0.039, brass);
  silk(b, [0.066, 24.659, z], [2.568, 24.659, z], 1.607, accent.home, 0.49, 1.334);
  b.oval([0, 12.539, z + 3.124], 1.63, 1.63, 0.283, ink, 22, F.Glaze);
  ring(b, 0, 12.539, z + 3.329, 1.531, 0.114, brass);
  for (let i = 0; i < 12; i++) {
    const t = (i * PI) / 6;
    b.tube(
      [sin(t) * 1.229, 12.539 + cos(t) * 1.229, z + 3.447],
      [sin(t) * 1.43, 12.539 + cos(t) * 1.43, z + 3.447],
      0.047,
      0.039,
      ivory,
      6,
      F.Light,
    );
  }
  b.tube([0, 12.539, z + 3.484], [0.913, 13.117, z + 3.484], 0.129, 0.028, ivory);
  b.tube([0, 12.539, z + 3.484], [-0.1, 11.388, z + 3.484], 0.079, 0.023, ivory);
  signal(p, [0, 17.48, z], 3.191);
  for (const s of [-1, 1]) {
    festoon(p, [0, 18.706, z], [s * 11.236, 9.631, -23.042], 2.435, accent.home, 9, true);
    a.tube([s * 11.236, 6.864, -23.042], [s * 11.236, 10.046, -23.042], 0.117, 0.067, oak);
  }
}

function reef(p: Port) {
  const b = p.skyline,
    a = p.joinery;
  const z = -22.456;
  // The nested rings turn on the tide glass even before the lantern is lit.
  for (const s of [-1, 1]) {
    b.loft(
      s * 4.4,
      6.952,
      z,
      [
        [0, 1.334],
        [1.417, 1.07],
        [3.058, 0.919],
        [7.679, 0.56],
        [8.106, 0.934],
        [9.146, 0.689],
      ],
      0xb8a889,
      11,
      F.Cut,
    );
    b.tube([s * 4.4, 15.412, z], [0, 15.412, z], 0.28, 0.318, brass, 10, F.Glaze);
    b.tube([s * 4.4, 11.649, z], [s * 2.317, 15.412, z], 0.138, 0.117, brass, 8, F.Glaze);
    b.loft(
      s * 4.4,
      16.087,
      z,
      [
        [0, 0.628],
        [1.258, 0.405],
        [2.597, 0.026],
      ],
      0x358d9c,
      8,
      F.Glaze,
    );
  }
  ring(b, 0, 15.417, z, 3.775, 0.18, brass, 48);
  ring(b, 0, 15.417, z, 3.429, 0.098, tile);
  for (let i = 0; i < 32; i++) {
    const t = (i * TAU) / 32,
      w = i % 4 ? 3.492 : 3.1;
    b.tube([sin(t) * w, 15.417 + cos(t) * w, z], [sin(t) * 3.94, 15.417 + cos(t) * 3.94, z], 0.053, 0.061, ivory, 6);
  }
  const rotor = new Yard();
  ring(rotor, 0, 0, 0, 3.155, 0.142, 0x7adbd9, 38);
  ring(rotor, 0, 0, 0, 2.552, 0.082, brass, 34);
  for (let i = 0; i < 16; i++) {
    const t = (i * PI) / 8,
      r = 2.856;
    rotor.oval([r * sin(t), r * cos(t), 0], 0.14, 0.165, 0.14, i % 2 ? brass : 0x49c1ce, 7, F.Glaze);
  }
  const frame = p.add(p.root, rotor, "Wind armillary");
  frame.position.set(0, 15.417, z);
  p.ticks.push((t) => {
    frame.rotation.set(0.216, 0.281 * t, 0.31);
  });
  signal(p, [0, 15.417, z], 3.744);
  for (const s of [-1, 1]) {
    const from: P = [s * 4.529, 15.286, z],
      to: P = s === 1 ? [16.211, 12.65, -20.316] : [-15.544, 16.818, -26.637];
    cable(b, from, to, 2.128, 0.096, cedar, 20);
    cable(b, [from[0], from[1] - 2.344, from[2]], [to[0], to[1] - 1.963, to[2]], 2.391, 0.067, oak, 20);
    for (let i = 0; i < 11; i++) {
      const v = line(from, to, 2.128, (i + 1) / 12);
      a.wire([v, [v[0], v[1] - 2.363, v[2]]], 0.026, brass);
      if (i % 2 === 0) lantern(a, v[0], v[1] - 0.438, v[2], 1.499, accent.reef);
    }
  }
  const r = seeded(712);
  for (const s of [-1, 1])
    for (let k = 0; k < 5; k++) {
      const x = s * (11.317 + r() * 5.968),
        z = -13.773 - r() * 8.325;
      const h = 3.533 + r() * 8.514;
      for (let j = 0; j < 4; j++) {
        const w = 0.378 + r() * 0.729,
          dh = h * (0.55 + r() * 0.45),
          dx = s * dh * (r() * 0.479 + 0.087);
        const c = [0x397782, 0x659ead, 0x3c95a1, 0x478394][j];
        b.loft(
          x + (r() - 0.5) * 3,
          1.038,
          z + j * 0.611,
          [
            [0, w],
            [dh * 0.769, w * 0.772, w * 0.691, 0, dx * 0.73],
            [dh, 0.054, 0.051, 0, dx],
          ],
          c,
          6,
          F.Glaze,
        );
      }
    }
  for (const x of [-9.036, 9.017]) {
    b.tube([x, 0.314, -7.805], [x, 5.821, -7.805], 0.148, 0.074, cedar);
    ring(b, x, 4.696, -7.789, 0.813, 0.05, brass, 20);
    b.loft(
      x,
      4.696,
      -7.789,
      [
        [-0.571, 0.033],
        [-0.117, 0.337],
        [0.348, 0.282],
        [0.571, 0.04],
      ],
      accent.reef,
      7,
      F.Glaze,
    );
  }
}

function grove(p: Port) {
  const b = p.skyline;
  // A silk ray with bowed split wings hangs from the pollarded crown.
  const kite = new Yard();
  for (const s of [-1, 1]) {
    const points: P[] = [
      [0, 2.167, 0],
      [s * 1.423, 1.181, 0.557],
      [s * 3.464, 0.572, 0.143],
      [s * 3.168, -0.456, -0.236],
      [s * 1.589, -0.63, 0.234],
      [0, -2.092, 0.411],
    ];
    for (let j = 0; j < 5; j++) {
      kite.fill(points[j], points[j + 1], [s * 0.638, 0.154, 0.623], j % 2 ? ivory : accent.grove, F.Silk);
      kite.tube(points[j], points[j + 1], 0.065, 0.059, 0x812339, 7);
      kite.tube(points[j], [s * 0.638, 0.154, 0.648], 0.038, 0.035, brass, 6);
    }
    kite.oval([s * 0.669, 0.372, 0.674], 0.199, 0.201, 0.093, ink, 10);
    silk(
      kite,
      [s * 1.076, -0.976, 0.287],
      [s * 1.397, -0.791, 0.254],
      3.722,
      s === 1 ? ivory : accent.grove,
      0.39,
      2.621,
    );
  }
  kite.tube([0, 2.167, 0], [0, -2.096, 0.414], 0.071, 0.064, cedar, 8);
  const ray = p.add(p.root, kite, "Silk ray");
  ray.position.set(-1.726, 17.136, -16.996);
  p.ticks.push((t) => {
    ray.rotation.set(-0.238 + 0.093 * sin(t), 0.234 + 0.17 * cos(t * 1.24), 0.113 * sin(t * 1.57));
  });
  for (const s of [-1, 1]) {
    b.tube([s * 6.251, 4.133, -17.668], [s * 6.251, 18.83, -17.668], 0.224, 0.102, cedar, 10);
    b.loft(
      s * 6.251,
      18.62,
      -17.668,
      [
        [0, 0.256],
        [0.393, 0.187],
        [0.651, 0.044],
      ],
      brass,
      10,
    );
    cable(b, [s * 6.251, 18.661, -17.668], [-1.726, 17.136, -16.996], 0.441, 0.037, rope);
    const a: P = [s * 6.251, 17.433, -17.668],
      z: P = [s * 13.264, 9.775, -16.09];
    b.tube([z[0], 3.16, z[2]], z, 0.165, 0.074, cedar);
    cable(b, a, z, 2.477, 0.052, rope);
    for (let j = 1; j < 10; j++) {
      silk(
        b,
        line(a, z, 2.477, j / 10 - 0.044),
        line(a, z, 2.477, j / 10 + 0.037),
        2.436 + cos(j * 1.627),
        [0xff7c93, ivory, 0xdb4362, 0xe87956][j % 4],
        0.813,
        1.369,
      );
    }
  }
  b.beam([6.251, 15.244, -17.668], [5.587, 15.244, -16.934], 0.147, 0.15, oak);
  signal(p, [5.587, 13.286, -16.934], 3.296);
}

function kiln(p: Port) {
  const a = p.joinery,
    b = p.skyline;
  const chimneys = [
    [-3.351, 7, -23.412, 3.419, 13.317],
    [4.114, 7, -22.911, 2.72, 16.195],
    [8.014, 6, -27.414, 2.531, 10.091],
    [-8.033, 6.425, -25.878, 2.928, 8.101],
  ];
  for (const [x, y, z, r, h] of chimneys) {
    const width = (t: number) => r * (0.314 + 0.736 * (1 - Math.pow(Math.min(1, t * 1.731), 0.881)));
    const rows = Array.from({ length: 13 }, (_, j) => [(j * h) / 12, width(j / 12)] as [number, number]);
    b.loft(x, y, z, rows, 0x994738, 16, F.Cut);
    for (let i = 0; i < 6; i++) {
      const h0 = (i * h) / 6,
        w = width(i / 6);
      b.loft(
        x,
        y + h0,
        z,
        [
          [0, w + 0.057],
          [0.137, w + 0.067],
        ],
        ink,
        16,
        F.Glaze,
      );
      a.loft(
        x,
        y + h0,
        z,
        [
          [0.133, w + 0.056],
          [0.176, w + 0.049],
        ],
        brass,
        16,
        F.Glaze,
      );
    }
    const top = r * 0.362;
    b.loft(
      x,
      y + h,
      z,
      [
        [-0.648, top],
        [-0.241, top],
        [0, top * 1.194],
        [0.427, top * 1.172],
      ],
      0x3a2730,
      16,
      F.Cut,
    );
    b.loft(
      x,
      y + h + 0.423,
      z,
      [
        [0, top],
        [0.075, top * 0.946],
      ],
      0xff4723,
      16,
      F.Spark,
    );
    for (let i = 0; i < 10; i++) {
      const t = (i * TAU) / 10;
      a.tube(
        [x + top * sin(t), y + h - 0.056, z + top * cos(t)],
        [x + 0.86 * top * sin(t), y + h + 0.819, z + 0.86 * top * cos(t)],
        0.059,
        0.044,
        brass,
        6,
      );
    }
    b.loft(
      x,
      y + h,
      z,
      [
        [0.771, top * 1.085],
        [0.943, top * 1.21],
        [1.398, top * 0.331],
      ],
      ink,
      12,
      F.Glaze,
    );
    p.fx.vent(x, y + h + 0.928, z, true);
    p.fx.glow(x, y + h + 0.5, z + top, 5.131, accent.kiln);
  }
  const X = -12.496,
    Z = -15.011;
  for (const s of [-1, 1]) {
    b.beam([X + s * 1.45, 0.75, Z], [X + s * 0.431, 13.612, Z], 0.441, 0.371, cedar);
    b.beam([X + s * 0.914, 7.879, Z], [X - s * 0.518, 12.901, Z], 0.202, 0.262, oak);
    b.beam([X - 3.517, 11.61 + s * 0.283, Z], [X + 6.744, 13.94 + s * 0.284, Z], 0.165, 0.193, cedar);
  }
  b.board(X - 2.696, 10.863, Z, 1.504, 1.414, 0.987, 0x424453, F.Cut);
  cable(b, [X, 13.612, Z], [X + 6.711, 14.143, Z], 0.217, 0.046, brass);
  cable(b, [X + 6.477, 14.064, Z], [X + 6.391, 9.44, Z], 0.13, 0.042, brass);
  b.board(X + 6.496, 9.514, Z, 1.915, 0.221, 0.36, oak);
  signal(p, [X + 6.535, 8.117, Z], 2.421);
  const q = new Yard();
  for (const s of [-1, 1]) {
    ring(q, 0, 0, s * 0.41, 2.012, 0.155, cedar, 28);
    ring(q, 0, 0, s * 0.419, 1.722, 0.121, brass, 28);
  }
  for (let i = 0; i < 18; i++) {
    const t = (i * TAU) / 18;
    const x = sin(t) * 2.044,
      y = cos(t) * 2.044;
    if (i % 2 === 0) q.beam([0, 0, 0], [x, y, 0], 0.221, 0.179, oak);
    q.beam([x * 0.923, y * 0.923, 0], [x * 1.142, y * 1.142, 0], 1.106, 0.118, oak);
  }
  q.tube([0, 0, -0.61], [0, 0, 0.741], 0.363, 0.293, brass, 12, F.Glaze);
  q.oval([0, 0, 0.774], 0.249, 0.241, 0.12, ink);
  const wheel = p.add(p.root, q, "The tide mill");
  wheel.position.set(9.32, 2.086, -7.956);
  p.ticks.push((t) => {
    wheel.rotation.z = -t * 0.36;
  });
  b.tube([9.32, 2.086, -8.533], [9.32, 2.086, -12.424], 0.235, 0.263, cedar);
  b.beam([8.433, 0, -8.813], [9.312, 2.411, -8.842], 0.243, 0.261, cedar);
  b.beam([10.402, 0, -8.813], [9.312, 2.411, -8.842], 0.243, 0.261, cedar);
}

export function landmark(port: Port) {
  ({ home: campanile, reef, grove, kiln })[port.kind](port);
}
