import {
  Yard,
  Finish as F,
  type P,
  ink,
  ivory,
  brass,
  light,
  accent,
  dye,
  oak,
  cedar,
  tile,
  seeded,
  cos,
  sin,
  PI,
  TAU,
} from "./atelier";
import { Port, lantern, festoon, cable, silk } from "./port";
import { lookout } from "./lookout";
import { TideLight } from "./tide-light";

const mortar = {
  home: [0xd68751, 0xd9ae80, 0xe99467, 0xd7af83, 0xce7253, 0xa97460],
  grove: [0xe4ad77, 0xad6563, 0xb86354, 0xd18469, 0xea9c73, 0xa67163],
  kiln: [0xad4f32, 0xb16a55, 0xb35b45, 0x9e5e46, 0xbb6142, 0x8c4835],
  reef: [0xd6c5a2, 0x77b2b2, 0x95b6af, 0x96bab2, 0xc0beaa, 0x709a9d],
};
const eaves = {
  home: [0x185666, 0x357575, 0x335569, 0x17515d],
  grove: [0x68283e, 0x843953, 0x52273e, 0x8a3743],
  kiln: [0x303441, 0x4f3037, 0x2d434b, 0x483139],
  reef: [0x216376, 0x174a66, 0x116171, 0x235266],
};
function transom(b: Yard, x: number, y: number, z: number, w: number, h: number, hearth: number, detail: boolean) {
  const hh = h - w * 0.21;
  b.board(x, y + h * 0.484, z, w + 0.15, h + 0.13, 0.103, ink, F.Glaze);
  b.board(x, y + h * 0.489, z + 0.062, w - 0.061, h - 0.094, 0.045, hearth, hearth === ink ? F.Glaze : F.Light);
  b.board(x, y - 0.047, z + 0.137, w + 0.29, 0.156, 0.296, cedar);
  b.board(x, y + h + 0.032, z + 0.132, w + 0.21, 0.164, 0.213, oak);
  b.board(x, y + hh - 0.13, z + 0.11, w, 0.067, 0.065, ink);
  b.board(x, y + hh * 0.48, z + 0.112, w, 0.038, 0.072, cedar);
  for (const j of [-1, 1])
    b.beam([x + j * w * 0.19, y, z + 0.116], [x + j * w * 0.19, y + h, z + 0.116], 0.05, 0.046, ink);
  if (detail)
    for (const s of [-1, 1]) {
      const xx = x + s * w * 0.574;
      b.beam([xx, y - 0.04, z + 0.09], [xx, y + h + 0.019, z + 0.09], 0.076, 0.091, cedar);
      b.board(xx + s * 0.163, y + h * 0.48, z + 0.067, w * 0.396, h - 0.072, 0.057, tile);
      for (let i = 0; i < 7; i++)
        b.board(xx + s * 0.16, y + h * (0.09 + i * 0.13), z + 0.115, w * 0.349, 0.061, 0.059, 0x1a4552);
      b.beam([x, y + h * 0.52, z + 0.119], [x + s * w * 0.485, y + hh - 0.143, z + 0.119], 0.026, 0.027, brass);
      b.wire(
        [
          [xx, y - 0.146, z + 0.244],
          [xx, y - 0.425, z + 0.086],
        ],
        0.034,
        cedar,
      );
    }
}

// The visible face is on +Z. Ridge ends cant upward, tile courses overlap in
// depth and a colour break follows each gutter all the way round the corners.
function roof(b: Yard, w: number, d: number, y: number, pitch: number, color: number, fine: boolean, trim: boolean) {
  const h = w * 0.5 + 0.518,
    depth = d + 0.879;
  function curve(s: number, u: number, v: number, lift = 0): P {
    const wing = Math.pow(u, 3) * 0.348;
    return [
      s * h * u,
      y + pitch * (1 - u) + wing + 0.228 * Math.pow(Math.abs(v * 2 - 1), 4) + lift,
      0.512 - depth * v,
    ];
  }
  for (const s of [-1, 1]) {
    if (!trim) {
      for (let i = 0; i < 5; i++)
        for (let j = 0; j < 4; j++) {
          const a = i / 5,
            c = (i + 1) / 5,
            v = j / 4,
            t = (j + 1) / 4;
          b.quad(curve(s, a, v), curve(s, a, t), curve(s, c, t), curve(s, c, v), color, F.Glaze, 0.76, 1.163);
        }
      // Close both gables against the curved tile profile, including the soffits.
      for (const v of [0, 1]) {
        const depth = v === 0 ? 0.009 : -d - 0.009;
        for (let i = 0; i < 5; i++) {
          const a = curve(s, i / 5, v),
            c = curve(s, (i + 1) / 5, v);
          b.quad(
            [a[0], y + 0.124, depth],
            [c[0], y + 0.124, depth],
            [c[0], c[1] - 0.102, depth],
            [a[0], a[1] - 0.102, depth],
            0x713d35,
            F.Grain,
          );
        }
      }
      b.board(s * (w / 2 - 0.104), y + 0.361, -d * 0.5, 0.292, 1.012, d + 0.015, cedar);
      for (const v of [0, 1])
        for (let i = 0; i < 4; i++) {
          b.beam(curve(s, i * 0.25, v), curve(s, (i + 1) * 0.25, v), 0.161, 0.198, color);
        }
      for (let j = 0; j < 4; j++)
        b.beam(curve(s, 1, j * 0.25), curve(s, 1, (j + 1) * 0.25), 0.16, 0.139, brass, F.Glaze);
      b.beam([s * 0.162, y + pitch - 0.15, 0.141], [s * w * 0.458, y + 0.316, 0.141], 0.12, 0.14, oak);
      b.beam([s * w * 0.288, y + 0.247, 0.194], [s * w * 0.51, y - 0.585, 0.194], 0.127, 0.114, cedar);
    } else if (fine) {
      for (let j = 0; j < 17; j++) {
        const v = (j + 0.5) / 17;
        for (let i = 0; i < 3; i++) {
          const a = curve(s, i / 3, v, 0.021),
            c = curve(s, (i + 1) / 3, v, 0.021);
          b.tube(a, c, 0.044, 0.041, j % 2 === 0 ? color : 0x224955, 6, F.Glaze);
        }
        b.tube(curve(s, 1, v, 0.04), curve(s, 1.024, v, 0.041), 0.059, 0.053, brass, 6, F.Glaze);
      }
      for (let i = 0; i < 5; i++)
        for (const v of [0, 1]) {
          b.tube(curve(s, i * 0.2, v, 0.098), curve(s, (i + 1) * 0.2, v, 0.098), 0.039, 0.045, brass, 7, F.Glaze);
        }
    }
  }
  if (!trim) {
    for (let j = 0; j < 6; j++)
      b.tube(curve(1, 0, j / 6, 0.052), curve(1, 0, (j + 1) / 6, 0.052), 0.146, 0.146, color, 8, F.Glaze);
    b.loft(
      0,
      y + pitch,
      0.518,
      [
        [0.148, 0.104],
        [0.395, 0.137],
        [0.579, 0.017],
      ],
      brass,
      9,
      F.Glaze,
    );
    b.board(0, y + 0.215, 0, w + 0.362, 0.168, 0.439, cedar);
    b.beam([0, y + 0.204, 0.109], [0, y + pitch, 0.109], 0.117, 0.143, cedar);
  }
}

function house(
  p: Port,
  x: number,
  y: number,
  z: number,
  yaw: number,
  w: number,
  d: number,
  n: number,
  style: number,
  fine = false,
) {
  const b = p.skyline,
    a = p.joinery;
  const color = mortar[p.kind][style % 6],
    cap = eaves[p.kind][style % 4];
  const pitch = w * (0.314 + 0.083 * (style % 3)),
    h = 2.55 * n + 0.37;
  const random = seeded(style * 37),
    clay = p.kind === "kiln";
  b.place(x, y, z, yaw, () => {
    // Stretch the foundation below the contour rather than letting a corner hover.
    b.board(0, -0.618, -d / 2, w + 0.253, 1.742, d + 0.139, 0x554348, F.Cut);
    for (let i = 0; i < n; i++) {
      const yy = 0.265 + i * 2.55;
      b.board(0, yy + 1.237, -d / 2, w, 2.598, d, color, F.Plaster);
      b.board(0, yy, -d / 2, w + 0.215, 0.197, d + 0.191, cedar);
      b.board(0, yy + 0.134, -d / 2, w + 0.15, 0.071, d + 0.144, oak);
      const lamps = [0xffac4f, 0xff792b, 0xffcf70, 0xff9140];
      for (let j = 0; j < 2; j++) {
        const xx = w * (j - 0.5) * 0.46;
        b.board(xx, yy + 1.234, 0.081, w * 0.27, 1.307, 0.154, ink);
        b.board(xx, yy + 1.234, 0.16, w * 0.233, 1.174, 0.02, lamps[(j + style + i) % 4], F.Light);
        b.board(xx, yy + 1.231, 0.191, w * 0.267, 0.078, 0.074, cedar);
        b.beam([xx, yy + 0.627, 0.179], [xx, yy + 1.897, 0.179], 0.068, 0.063, ink);
      }
      for (const s of [-1, 1]) {
        b.beam([s * (w / 2 - 0.065), yy, 0.021], [s * (w / 2 - 0.065), yy + 2.563, 0.021], 0.173, 0.161, cedar);
        b.beam([s * (w / 2 - 0.065), yy, -d], [s * (w / 2 - 0.065), yy + 2.563, -d], 0.151, 0.147, cedar);
        b.place((s * w) / 2, yy, -d * 0.526, s * PI * 0.5, () => {
          const lamp = random() < 0.15 ? ink : lamps[(style + i) % 4];
          b.board(0, 1.121, 0.052, 0.967, 1.31, 0.115, ink);
          b.board(0, 1.121, 0.115, 0.811, 1.168, 0.036, lamp, lamp === ink ? F.Glaze : F.Light);
          b.beam([0, 0.527, 0.155], [0, 1.726, 0.155], 0.07, 0.061, ink);
        });
      }
    }
    roof(b, w, d, h, pitch, cap, fine, false);
    const xx = w * 0.21;
    b.board(xx, h + pitch - 0.151, -d * 0.711, 0.514, 1.691, 0.559, clay ? 0x8e4135 : 0x6f5a5c, F.Cut);
    b.board(xx, h + pitch + 0.687, -d * 0.711, 0.697, 0.193, 0.691, cap, F.Glaze);
    b.loft(
      xx,
      h + pitch + 0.713,
      -d * 0.711,
      [
        [0, 0.216],
        [0.279, 0.197],
        [0.341, 0.239],
      ],
      cedar,
      8,
      F.Cut,
    );
  });
  a.place(x, y, z, yaw, () => {
    for (let i = 0; i < n; i++) {
      const yy = 0.265 + i * 2.55;
      a.board(0, yy + 2.49, 0.085, w + 0.272, 0.196, 0.242, cedar);
      a.board(0, yy + 2.366, 0.079, w + 0.23, 0.058, 0.228, brass, F.Glaze);
      for (const j of [-1, 1]) {
        const xx = w * 0.23 * j;
        a.board(xx, yy + 0.552, 0.182, w * 0.339, 0.129, 0.334, cedar);
        a.board(xx, yy + 1.97, 0.129, w * 0.344, 0.104, 0.304, oak);
        a.board(xx, yy + 1.615, 0.213, w * 0.242, 0.048, 0.052, cedar);
        if (fine)
          for (const side of [-1, 1]) {
            a.board(xx + side * w * 0.163, yy + 1.227, 0.087, w * 0.071, 1.301, 0.107, cap);
            for (let k = 0; k < 7; k++)
              a.board(xx + side * w * 0.163, yy + 0.688 + 0.169 * k, 0.163, w * 0.069, 0.054, 0.071, tile);
          }
        a.beam([j * w * 0.345, yy + 2.506, 0.119], [j * w * 0.46, yy + 1.992, 0.119], 0.094, 0.093, cedar);
      }
      if (i && fine) {
        a.board(0, yy - 0.094, 0.351, w + 0.276, 0.17, 1.079, cedar);
        a.board(0, yy + 0.667, 0.877, w + 0.172, 0.085, 0.109, oak);
        for (let j = 0; j <= 17; j++) {
          const xx = w * (j / 17 - 0.5);
          a.beam([xx, yy - 0.091, 0.877], [xx, yy + 0.684, 0.877], 0.057, 0.05, j % 3 ? cedar : cap);
          if (j % 4 === 0) a.beam([xx, yy - 0.104, 0.698], [xx, yy - 0.894, 0.111], 0.097, 0.127, cedar);
        }
      }
    }
    roof(a, w, d, h, pitch, cap, fine, true);
    if (fine) {
      for (const s of [-1, 1]) {
        const xx = s * (w / 2 - 0.244);
        a.beam([xx, 0.217, 0.239], [xx, h + 0.141, 0.239], 0.083, 0.09, cap);
        for (let j = 0; j < n * 2; j++) a.board(xx, 0.472 + j * 1.267, 0.24, 0.123, 0.072, 0.16, brass);
      }
      for (let i = 0; i < 8; i++)
        a.board(((i - 3.5) * w) / 8, 0.011, 0.045, w * 0.124, 0.285, 0.223, i % 2 ? 0x825d59 : 0x675258, F.Cut);
    }
  });
  if (style % 3 === 1)
    p.fx.vent(
      x + w * 0.21 * cos(yaw) - d * 0.711 * sin(yaw),
      y + h + pitch + 1.043,
      z - w * 0.21 * sin(yaw) - d * 0.711 * cos(yaw),
    );
  if (fine) {
    for (let i = 0; i < n; i++)
      p.fx.glow(x + 0.433 * sin(yaw), y + 1.65 + i * 2.55, z + 0.433 * cos(yaw), 3.213, light);
  }
}

function arch(b: Yard, x: number, y: number, z: number, r: number, depth: number, color: number, segments = 18) {
  const point = (i: number, radius: number, d: number): P => [
    x + cos((i * PI) / segments) * radius,
    y + sin((i * PI) / segments) * radius,
    z + d,
  ];
  for (let i = 0; i < segments; i++) {
    const k = i + 0.97,
      w = r + (i === segments / 2 ? 0.404 : 0.297);
    b.quad(point(i, r, 0), point(k, r, 0), point(k, w, 0), point(i, w, 0), i % 2 ? color : 0x976757, F.Cut);
    b.quad(point(i, r, 0), point(k, r, 0), point(k, r, -depth), point(i, r, -depth), 0x61444b, F.Cut);
    b.quad(point(i, w, 0), point(k, w, 0), point(k, w, -depth), point(i, w, -depth), color, F.Cut);
  }
}
function gate(p: Port) {
  const b = p.skyline,
    a = p.joinery;
  const x = 0,
    y = 3.476,
    z = -13.071,
    w = 2.121;
  for (const s of [-1, 1]) b.board(s * 1.905, y + 2.419, z - 2.15, 1.58, 4.893, 3.57, mortar[p.kind][3], F.Plaster);
  b.board(x, y + 4.044, z - 2.15, 2.251, 1.663, 3.57, mortar[p.kind][3], F.Plaster);
  b.board(x, y + 1.67, z - 3.903, 2.397, 3.593, 0.263, ink);
  b.board(x, y - 0.088, z - 2.026, 2.328, 0.173, 4.12, 0x604335, F.Grain);
  for (let i = 0; i < 18; i++) {
    const arc = (j: number): P => [cos((j * PI) / 18) * 1.112, y + 2.15 + sin((j * PI) / 18) * 1.112, z - 0.242];
    const a = arc(i),
      c = arc(i + 1);
    b.quad(a, c, [c[0], y + 3.319, c[2]], [a[0], y + 3.319, a[2]], 0x9c6d53, F.Cut);
    b.quad(a, c, [c[0], c[1], z - 3.88], [a[0], a[1], z - 3.88], 0x704237, F.Cut);
  }
  arch(b, x, y + 2.15, z + 0.057, 1.133, 0.453, 0x9c7764);
  for (const s of [-1, 1]) {
    b.beam([s * 1.291, y, z - 0.15], [s * 1.291, y + 2.212, z - 0.15], 0.397, 0.415, 0x8c6659, F.Cut);
    for (let i = 0; i < 6; i++)
      a.board(s * 1.285, y + i * 0.362, z + 0.051, 0.406, 0.359, 0.133, i % 2 ? 0xad7b5f : 0x9a7058, F.Cut);
    transom(a, s * 2.048, y + 0.817, z - 0.297, 0.621, 1.846, light, false);
    lantern(a, s * 1.546, y + 2.332, z + 0.441, 0.906, accent[p.kind], true);
    a.beam([s * 1.546, y + 2.699, z - 0.451], [s * 1.546, y + 2.699, z + 0.613], 0.072, 0.098, cedar);
    p.fx.glow(s * 1.546, y + 2.332, z + 0.513, 2.77, light);
  }
  b.board(0, y + 3.877, z - 0.041, 5.855, 0.28, 0.863, cedar);
  b.board(0, y + 4.113, z - 0.041, 6.053, 0.237, 0.949, eaves[p.kind][2], F.Glaze);
  for (let j = 0; j < 12; j++)
    a.beam([(j - 5.5) * 0.457, y + 3.813, z + 0.201], [(j - 5.5) * 0.457, y + 3.488, z - 0.34], 0.133, 0.145, cedar);
  // The door frame and the revealed glow stay in depth behind both moving leaves.
  const door = new Yard();
  for (const s of [-1, 1]) {
    for (let j = 0; j < 7; j++) {
      const xx = s * (0.066 + j * 0.155),
        h = 2.093 + Math.sqrt(Math.max(0.01, 1.177 - xx * xx));
      door.beam([xx, 0.015, 0], [xx, h, 0], 0.118, 0.157, j % 2 ? tile : 0x1f5962);
    }
    for (const h of [0.25, 1.41, 2.251]) door.board(s * 0.558, h, 0.064, 1.031, 0.114, 0.089, brass, F.Glaze);
    door.oval([s * 0.153, 1.227, 0.123], 0.084, 0.091, 0.081, brass, 9, F.Glaze);
  }
  const shut = p.add(p.near, door, "Closed tide door");
  shut.position.set(x, y, z - 0.135);
  if (p.kind === "home") {
    const reveal = new Yard();
    // Real recess with opened leaves against the side walls, a suspended
    // lamp and a brass wheel at the far end of the vaulted passage.
    for (const side of [-1, 1]) {
      reveal.place(side * 1.029, 0, -0.621, side * Math.PI * 0.5, () => {
        for (let j = 0; j < 6; j++)
          reveal.beam([-0.431 + j * 0.17, 0.034, 0], [-0.431 + j * 0.17, 2.692, 0], 0.114, 0.163, tile);
        for (const h of [0.241, 1.41, 2.251]) reveal.board(0, h, -side * 0.066, 1.045, 0.087, 0.105, brass);
      });
      reveal.board(0.715 * side, 1.347, -3.458, 0.378, 2.42, 0.132, 0xff8f2e, F.Light);
      for (let i = 0; i < 8; i++) reveal.board(0.715 * side, 0.193 + i * 0.318, -3.369, 0.404, 0.049, 0.058, cedar);
    }
    for (let i = 0; i < 8; i++)
      reveal.board(0, 0.011, -0.235 - i * 0.443, 2.117, 0.024, 0.422, i % 2 ? 0x714536 : 0x92472d);
    reveal.tube([0, 3.202, -0.88], [0, 2.619, -0.88], 0.019, 0.021, brass);
    lantern(reveal, 0, 2.136, -0.88, 1.45, light, true);
    reveal.board(0, 0.451, -2.411, 1.876, 0.913, 0.831, cedar);
    reveal.board(0, 0.876, -2.411, 1.942, 0.117, 0.883, brass, F.Glaze);
    for (let i = 0; i < 10; i++) {
      const a = (i * TAU) / 10;
      reveal.tube([0, 1.067, -2.217], [sin(a) * 0.462, 1.067 + 0.462 * cos(a), -2.217], 0.035, 0.028, brass, 6);
    }
    const open = p.add(p.near, reveal, "Open tide door");
    open.position.set(x, y, z - 0.153);
    const lamps = new TideLight(p.palette.clock);
    lamps.glow(0, 2.14, -0.643, 4.531, light);
    lamps.hang(open);
    p.ticks.push((_, state) => {
      open.visible =
        !!state.key && !!(state.returned & 1) && (state.ending === "raised" || state.ending === "choir");
      shut.visible = !open.visible;
    });
  }
}

export function village(p: Port) {
  const v = p.kind;
  gate(p);
  lookout(p);
  // An uninterrupted ascent from the pier to the old customs house. The paired
  // façades pull back at different angles, keeping the landward view asymmetrical.
  house(p, -4.971, 0.856, -8.344, 0.087, 5.332, 4.363, v === "grove" ? 1 : 2, 1, true);
  house(p, 4.811, 0.856, -8.71, -0.112, 5.017, 4.081, v === "kiln" ? 2 : 1, 5, true);
  house(p, -9.623, 0.809, -11.724, 0.613, 4.614, 4.174, v === "reef" ? 1 : 2, 6, true);
  house(p, 9.724, 0.808, -12.247, -0.343, 4.811, 4.218, v === "kiln" ? 1 : 2, 2, true);
  house(p, -14.606, 0.791, -16.768, 0.813, 4.798, 4.231, 1, 12);
  house(p, 14.2, 0.788, -17.182, -0.756, 4.517, 4.48, 1, 8);
  house(p, -5.465, 3.479, -14.832, 0.155, 4.68, 3.618, v === "home" ? 2 : 1, 7);
  house(p, 5.791, 3.479, -14.468, -0.178, 4.631, 4.532, v === "reef" ? 2 : 1, 9);
  if (v === "home" || v === "grove") {
    house(p, -8.336, 7.01, -23.203, 0.793, 4.416, 4.27, 1, 10);
    house(p, 8.132, 7.01, -22.64, -0.651, 4.308, 4.196, 2, 4);
  }
  for (const s of [-1, 1]) {
    house(p, s * 15.134, 3.239, -27.952, s * PI * 0.57, 4.758, 4.521, 1, s + 16);
    house(p, s * 8.846, 3.38, -34.277, s * PI * 0.913, 5.231, 4.647, v === "home" ? 2 : 1, s + 19);
  }
  house(p, 0, 7.042, -34.451, PI, 6.13, 5.418, 2, 20);
  for (const s of [-1, 1]) {
    p.skyline.tube([s * 7.43, 0.843, -7.587], [s * 7.43, 6.597, -7.587], 0.091, 0.06, oak, 8);
    p.skyline.loft(
      s * 7.43,
      6.535,
      -7.587,
      [
        [0, 0.138],
        [0.117, 0.127],
        [0.219, 0.011],
      ],
      brass,
      9,
    );
    festoon(p, [s * 7.43, 6.359, -7.587], [s * 14.423, 5.152, -15.51], 1.153, accent[v], 11, v !== "kiln");
    cable(p.joinery, [s * 7.438, 6.267, -7.587], [s * 2.139, 7.77, -12.547], 1.144, 0.015, ink);
    if (v === "grove" || v === "home") {
      for (let j = 0; j < 4; j++) {
        const x = s * (5.92 - j * 0.748);
        silk(
          p.joinery,
          [x - 0.279, 3.903, -7.879],
          [x + 0.286, 3.903, -7.879],
          0.92 + 0.218 * sin(j * 2),
          j % 2 ? ivory : dye[v],
          0.86,
          0.59,
        );
      }
    }
  }
}
