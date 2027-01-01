// Six cuts through an extinguished volcano. The tide leaves a dark wet band,
// then a line of shells, cracked horizontal bedding and a thin roof of sod.
import { Yard, Finish as F, type P, type Shore, TAU, PI, cos, sin, seeded, cedar, brass } from "./atelier";
import { Port } from "./port";

const soils = {
  home: [0x3a4150, 0x504754, 0x68535b, 0x72615b, 0x925f46, 0x556750],
  reef: [0x24434e, 0x366073, 0x61838a, 0x719291, 0x8a9587, 0x588687],
  grove: [0x383441, 0x554049, 0x684f58, 0x87534f, 0x804d46, 0x436e4f],
  kiln: [0x242333, 0x42303a, 0x5d3b3e, 0x72453f, 0x894537, 0x944732],
};
type Rim = [y: number, distance: number, dx: number, dz: number];
function ledge(
  b: Yard,
  kind: Shore,
  x: number,
  z: number,
  w: number,
  d: number,
  rows: Rim[],
  count: number,
  seed: number,
) {
  const rand = seeded(seed);
  let last: P[] = [];
  const colours = soils[kind],
    top = rows.length - 1;
  const tooth = Array.from({ length: count }, () => rand() - 0.5);
  for (let i = 0; i <= top; i++) {
    const [h, k, dx, dz] = rows[i],
      rim: P[] = [];
    for (let j = 0; j < count; j++) {
      const a = (j * TAU) / count;
      const radius = k * (0.98 + 0.145 * tooth[j] + 0.053 * sin(5 * a + seed) + 0.053 * rand());
      rim.push([
        x + dx + radius * w * sin(a),
        h + (i === top ? 0 : (rand() - 0.5) * Math.min(0.24, w * 0.15)),
        z + dz + radius * d * cos(a),
      ]);
    }
    for (let j = 0; j < count; j++) {
      const a = (j + 1) % count;
      const tint = colours[Math.min(4, Math.max(0, Math.floor(1.9 + rand() * 2 + tooth[j] * 2)))];
      if (i > 0) {
        const cut = i === top ? colours[5] : h < 0.15 ? 0x142c39 : h < 0.5 ? colours[1] : tint;
        b.quad(last[j], last[a], rim[a], rim[j], cut, F.Cut, i === 1 ? 0.38 : 0.63, i === top - 1 ? 1.26 : 0.97);
      }
      if (i === top) b.fill(rim[j], rim[a], [x + dx, h, z + dz], colours[5], F.Cut);
    }
    last = rim;
  }
}

function randomSpire(p: Port, x: number, z: number, s: number, h: number, dx: number, r: () => number) {
  const q = s * (0.68 + r() * 0.45),
    l = 0.11 * s;
  ledge(
    p.skyline,
    p.kind,
    x,
    z,
    s,
    q,
    [
      [-1.2, 0.91, 0, 0],
      [0.128, 1.03, 0.057, 0],
      [0.331, 0.979, 0.11, 0],
      [h * 0.49, 0.837, dx * 0.531, -l],
      [h * 0.741, 0.773, dx * 0.82, -l],
      [h * 0.915, 0.44, dx, -l],
      [h, 0.32, dx + 0.1, -l],
    ],
    8 + Math.floor(r() * 3),
    Math.floor(r() * 4500),
  );
}

// Local stone is laid with the short dark side down. The tide stairs cut through
// both of the quay's retaining walls, ending flush with the bronze gate.
function steps(p: Port) {
  const q = p.skyline,
    b = p.joinery,
    r = seeded(121);
  q.board(0, 0.677, -10.146, 16.127, 0.315, 5.241, 0x75625a, F.Cut);
  for (let i = 0; i < 10; i++)
    for (let j = -7; j < 8; j++) {
      b.board(
        j * 1.036 + ((i % 2) - 0.5) * 0.36,
        0.817,
        -7.921 - 0.489 * i,
        1.013,
        0.067,
        0.477,
        [0x846863, 0x745953, 0x7e6159, 0x765451][(r() * 4) | 0],
        F.Cut,
      );
    }
  for (let i = 0; i < 15; i++) {
    const z = -8.07 - i * 0.318,
      h = 0.852 + (i + 1) * 0.176;
    q.board(0, h - 0.163, z, 3.731, 0.326, 0.366, i % 2 ? 0xab805b : 0x93654f, F.Cut);
    b.board(0, h - 0.027, z + 0.085, 3.696, 0.052, 0.247, 0xbe9873, F.Cut);
    for (const s of [-1, 1]) {
      q.board(s * 1.911, h - 0.236, z, 0.335, 0.812, 0.337, 0x48353c, F.Cut);
      if (i % 4 === 0) {
        b.loft(
          s * 1.89,
          h,
          z,
          [
            [0.09, 0.106],
            [0.158, 0.127],
            [0.293, 0.089],
            [0.881, 0.076],
            [0.952, 0.124],
            [1.035, 0.048],
          ],
          cedar,
          8,
          F.Grain,
        );
        b.loft(
          s * 1.89,
          h,
          z,
          [
            [0.905, 0.139],
            [0.961, 0.136],
          ],
          brass,
          8,
          F.Glaze,
        );
      }
    }
  }
  for (const s of [-1, 1]) {
    q.beam([s * 1.897, 1.897, -7.872], [s * 1.897, 4.696, -12.949], 0.123, 0.13, cedar);
    q.board(s * 2.644, 1.848, -10.774, 1.63, 2.166, 4.333, 0x56424a, F.Cut);
    q.beam([s * 1.978, 0.813, -8.08], [s * 1.978, 3.466, -12.824], 0.352, 0.211, 0x84706a, F.Cut);
  }
  q.board(0, 2.077, -12.82, 8.106, 2.803, 1.322, 0x72575b, F.Cut);
}

export function cliffs(p: Port) {
  const kind = p.kind;
  const r = seeded({ home: 218, reef: 811, grove: 784, kiln: 524 }[kind]),
    b = p.skyline;
  ledge(
    b,
    kind,
    0,
    -23.501,
    19.88,
    15.674,
    [
      [-1.71, 0.982, 0, 0],
      [0.107, 1, 0, 0],
      [0.289, 0.986, 0, 0],
      [0.699, 0.995, 0, 0],
      [0.828, 0.964, 0, 0],
    ],
    54,
    62,
  );
  ledge(
    b,
    kind,
    0,
    -25.347,
    16.301,
    12.618,
    [
      [0.336, 1.013, 0, 0],
      [1.637, 1.003, 0, 0],
      [2.139, 0.966, 0, 0],
      [3.187, 0.976, 0, 0],
      [3.479, 0.944, 0, 0],
    ],
    39,
    936,
  );
  ledge(
    b,
    kind,
    0,
    -27.635,
    11.977,
    9.927,
    [
      [2.926, 1.06, 0, 0],
      [4.641, 0.992, 0, 0],
      [5.572, 0.979, 0, 0],
      [6.769, 0.952, 0, 0],
      [7.103, 0.93, 0, 0],
    ],
    31,
    1085,
  );
  steps(p);
  for (let i = 0; i < 56; i++) {
    const a = 0.44 + ((TAU - 0.88) * (i + r() * 0.35)) / 56;
    const x = sin(a) * 18.866,
      z = -23.745 + 15.366 * cos(a);
    const scale = 1.004 + r() * 1.357;
    let h = 1.04 + r() * 2.91;
    if (kind === "reef" && x > 13) h *= 1.54;
    if (kind === "kiln") h *= 1.163;
    if (i % 3 === 0) h *= 1.37;
    randomSpire(p, x, z, scale, h, 0.655 * sin(a), r);
    if (i % 3 !== 0) {
      const foot: P = [x + sin(a) * scale * 0.821, 0.17, z + cos(a) * scale * 0.8];
      for (let j = 0; j < 5; j++) {
        const s = 0.117 + r() * 0.316;
        const u = foot[0] + (r() - 0.5) * 1.46,
          v = foot[2] + (r() - 0.5) * 1.38;
        p.joinery.loft(
          u,
          0,
          v,
          [
            [-0.224, s],
            [0.127, s * 0.876],
            [s + 0.141, s * 0.512],
          ],
          soils[kind][j % 3],
          7,
          F.Cut,
        );
      }
    }
  }
  if (kind === "reef") {
    // Broken basalt buttresses prop up the watchman's gallery and taper
    // towards the tide line. Leave a notch for the rising wooden stairs.
    const weathered = seeded(758);
    for (const [x,z,w,h,tilt] of [
      [-14.493,-27.26,3.964,17.503,-1.248],[-17.524,-27.69,1.354,19.721,-.867],
      [-16.371,-28.83,1.316,15.996,-1.91],[-18.073,-25.16,1.62,13.94,-.63],
      [-18.457,-24.283,1.273,10.091,-.51],[-19.406,-26.468,1.167,8.914,-.924],
      [-15.262,-22.87,2.337,13.177,.418],[-12.51,-21.573,2.959,10.334,-.367],
      [-17.17,-21.554,1.951,8.63,-1.399],[-16.62,-19.114,1.28,6.793,-.387],
      [-18.956,-29.571,1.375,7.266,-.594],[16.235,-28.624,1.871,5.28,.858],
      [17.775,-26.897,1.917,4.703,.996],[18.783,-23.687,1.09,3.843,.348],
    ]) randomSpire(p,x,z,w,h,tilt,weathered);
    // A serrated foreshore outside the sailing radius. Watery gaps separate
    // the last two teeth from the main ridge in the opening three-quarter view.
    for (const [x,z,w,h,tilt] of [
      [-18.86,-27.247,2.58,12.843,-.471],[-20.994,-28.319,2.936,8.492,-.392],
      [-22.717,-27.872,2.034,5.874,-.962],[-24.18,-29.048,2.126,6.156,-.369],
      [-25.853,-29.472,1.691,4.91,.735],[-27.064,-30.611,1.905,3.53,.306],
      [-29.418,-30.436,1.877,1.837,-.856],[-31.927,-30.822,1.544,1.196,.615],
      [-34.773,-33.284,1.124,.743,.472],[-37.688,-34.861,.853,.649,-.227],
      [20.14,-19.299,2.556,3.77,-.473],[22.58,-18.04,1.69,2.485,-.304],
      [23.337,-19.363,1.482,2.993,.277],[26.181,-17.417,1.511,1.327,-.316],
      [28.734,-16.429,1.14,.967,.216],
    ]) {
      randomSpire(p,x,z,w,h,tilt,weathered);
      for(let j=0;j<3;j++) {
        const scale=.319+.474*weathered();
        randomSpire(p,x+w*(weathered()-.4)*1.916,z+w*(.596+.672*weathered()),w*scale,
          Math.max(.791,h*scale*.723),tilt*.65,weathered);
      }
    }
    for (const side of [-1,1]) {
      for (let j=0;j<17;j++) {
        const a=.543+.113*j, r=19.86+weathered()*1.307;
        const x=side*r*sin(a),z=-24+r*cos(a);
        const w=.514+1.033*weathered(),h=.357+1.493*weathered();
        ledge(b,kind,x,z,w,w*.681,[[-.954,1.06,0,0],[.065,1,0,0],
          [h*.646,.713,-side*.188,.126],[h,.198,-side*.351,.14]],7,810+j*23+side);
      }
    }
  }
  // Slanted exposed basalt pipes distinguish the sunset and eastern profiles.
  const cliffs =
    kind === "reef"
      ? [
          [13.34, -20.067, 3.57, 13.18, 2.94],
          [-12.44, -26.31, 3.843, 17.628, -3.163],
          [6.63, -29.15, 3.43, 16.52, 2.299],
        ]
      : kind === "kiln"
        ? [
            [11.268, -23.339, 5.431, 12.558, 2.367],
            [-13.426, -24.774, 4.473, 10.327, -1.86],
            [2.72, -31.244, 4.511, 12.088, 2.427],
          ]
        : kind === "grove"
          ? [
              [13.08, -23.554, 4.253, 6.888, 1.473],
              [-10.52, -31.468, 4.616, 8.731, -1.07],
            ]
          : [
              [10.981, -26.255, 4.332, 9.646, 1.492],
              [-10.677, -28.468, 4.771, 9.848, -1.606],
            ];
  for (const [x, z, s, h, dx] of cliffs) {
    randomSpire(p, x, z, s, h, dx, r);
    for (let j = 0; j < 8; j++) {
      const a = (j * TAU) / 8,
        t = 0.421 + r() * 0.551;
      randomSpire(
        p,
        x + 0.84 * s * sin(a),
        z + 0.762 * s * cos(a),
        0.912 + r() * 0.99,
        h * t,
        dx * (0.579 + r() * 0.723),
        r,
      );
    }
  }
}
