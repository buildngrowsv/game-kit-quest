import * as T from "three";
import { ivory, brass, PI, TAU, sin, cos, seeded, type P, Finish } from "./atelier";
import { Sculpture, metal, skin, weave, straw, wet } from "./wardrobe";

export const profiles = {
  Pell: [0x335e60, 0xb87c5d, 0x211b1d, 0xb78037, 0],
  Luma: [0x74b6b8, 0xb87850, 0x2d1d29, 0xdb9538, 1],
  Mio: [0xa2355c, 0xd99b7b, 0x211823, 0xd18f49, 2],
  Sola: [0xb74427, 0x794430, 0x271b22, 0xf1a743, 3],
  Ira: [0xbd6221, 0xd69066, 0x57271a, 0x295560, 4],
  Nao: [0x285866, 0xb16a52, 0xcabbb2, 0xddaa57, 5],
};
export type Person = keyof typeof profiles;
// Pixel landmarks on the unlit face atlas, measured at the material's native
// resolution. These unwrap the forehead, mouth and chin independently.
const measures = {
  Pell: [266, 441, 330, 272, 184, 66],
  Luma: [772, 421, 329, 276, 188, 65],
  Mother: [1282, 422, 332, 276, 188, 64],
  Mio: [270, 950, 855, 799, 703, 66],
  Sola: [777, 951, 851, 792, 697, 71],
  Ira: [1290, 941, 850, 793, 699, 68],
  Nao: [1282, 422, 332, 276, 188, 64],
};
const skull = [
  [0, 0.004, 0.071, 0.068],
  [0.006, 0.023, 0.077, 0.041],
  [0.014, 0.036, 0.083, 0.021],
  [0.023, 0.043, 0.083, 0.001],
  [0.035, 0.054, 0.079, -0.027],
  [0.052, 0.062, 0.079, -0.047],
  [0.069, 0.066, 0.079, -0.064],
  [0.083, 0.07, 0.076, -0.078],
  [0.097, 0.074, 0.075, -0.091],
  [0.111, 0.075, 0.074, -0.101],
  [0.121, 0.074, 0.075, -0.107],
  [0.135, 0.073, 0.079, -0.111],
  [0.149, 0.074, 0.08, -0.11],
  [0.173, 0.075, 0.078, -0.106],
  [0.191, 0.07, 0.07, -0.095],
  [0.207, 0.059, 0.055, -0.079],
  [0.219, 0.043, 0.037, -0.063],
  [0.228, 0.028, 0.011, -0.041],
  [0.233, 0.003, -0.012, -0.018],
];
const bump = (x: number, s: number) => Math.exp(-(x * x) / (s * s));
function contour(y: number) {
  let i = 1;
  while (i < skull.length - 1 && skull[i][0] < y) i++;
  const a = skull[i - 1],
    b = skull[i],
    t = (y - a[0]) / (b[0] - a[0]);
  return [a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t, a[3] + (b[3] - a[3]) * t];
}
function sculpt(x: number, y: number, male: boolean) {
  const a = Math.abs(x);
  const bridge = (male ? .016 : .013) * bump(x, 0.010) * bump(y - 0.103, 0.033);
  const nose =
    0.023 * bump(x, 0.011) * bump(y - 0.082, 0.012) + 0.012 * bump(a - 0.012, 0.0068) * bump(y - 0.079, 0.007);
  const cheek = 0.0071 * bump(a - 0.043, 0.019) * bump(y - 0.095, 0.018);
  const upper = 0.0034 * bump(a - 0.006, 0.012) * bump(y - 0.052, 0.003);
  const lower = 0.0047 * bump(x, 0.016) * bump(y - 0.043, 0.004);
  const socket = -.0048 * bump(a - .031, .017) * bump(y - 0.116, 0.011);
  const temple = -0.003 * bump(a - 0.063, 0.011) * bump(y - 0.118, 0.016);
  const brow = (male ? 0.006 : 0.004) * bump(a - 0.031, 0.024) * bump(y - 0.133, 0.008);
  const globe = 0.0058 * bump(a - 0.032, 0.011) * bump(y - 0.119, 0.0054);
  const chin = 0.0031 * bump(x, 0.018) * bump(y - 0.015, 0.011);
  const alar = -.0023 * bump(a - .015, .003) * bump(y - .079, .007);
  const crease = -.0017 * bump(a - .018 - (.073 - y) * .31, .0037) * bump(y - .058, .018);
  const arch = .002 * bump(x, .018) * bump(y - .105, .009);
  const plane = (male ? .0042 : .0023) * bump(a - .056, .014) * bump(y - .058, .023);
  return bridge + nose + upper + lower + cheek + socket + temple + brow + globe + chin + alar + crease + arch + plane;
}
function frontZ(x: number, y: number, male: boolean) {
  const [w, z] = contour(y);
  const arc = Math.sqrt(Math.max(0, 1 - (x / w) ** 2));
  return z * Math.pow(arc, 0.612) + sculpt(x, y, male);
}

export function portrait(person: Person, older: boolean, material: T.Material) {
  const male = person === "Pell",
    aged = older || person === "Nao";
  const [cx, chin, lip, nose, eye, gap] = measures[older ? "Mother" : person];
  const positions: number[] = [],
    speaking: number[] = [],
    blink: number[] = [],
    smile: number[] = [],
    uv: number[] = [],
    indices: number[] = [];
  const rows = [
    0, 0.005, 0.01, 0.015, 0.02, 0.025, 0.03, 0.035, 0.039, 0.043, 0.046, 0.048, 0.048, 0.049, 0.051, 0.053, 0.056, 0.061,
    0.066, 0.071, 0.073, 0.076, 0.079, 0.081, 0.084, 0.088, 0.093, 0.099, 0.105, 0.11, 0.114, 0.117, 0.119, 0.121,
    0.124, 0.127, 0.132, 0.137, 0.142, 0.148, 0.155, 0.162, 0.171, 0.18, 0.189, 0.198, 0.207, 0.215, 0.222, 0.228,
    0.233,
  ];
  // Fine angular steps across nose and lips. The back of the skull is coarser.
  const angles: number[] = [];
  for (let i = -32; i <= 32; i++) {
    const a = Math.abs(i);
    angles.push(Math.sign(i) * (a <= 22 ? a * 0.047 : 1.034 + ((PI - 1.034) * (a - 22)) / 10));
  }
  const width = angles.length;
  for (let i = 0; i < rows.length; i++) {
    const y = rows[i],
      [w, front, back] = contour(y);
    const v =
      y < 0.048
        ? chin + ((lip - chin) * y) / 0.048
        : y < 0.079
          ? lip + ((nose - lip) * (y - 0.048)) / 0.031
          : y < 0.119
            ? nose + ((eye - nose) * (y - 0.079)) / 0.04
            : eye - ((y - 0.119) * gap) / 0.032;
    for (let j = 0; j < width; j++) {
      const theta = angles[j],
        arc = cos(theta);
      const x = sin(theta) * w;
      const z = arc > 0 ? front * Math.pow(arc, 0.612) + sculpt(x, y, male) : back * -arc;
      const f = Math.max(0, arc),
        k = positions.length / 3;
      const dx = x * (male ? 1 + 0.098 * bump(y - 0.05, 0.035) : person === "Nao" ? 1.078 : 1);
      positions.push(dx, y, z);
      const split = y === .048 && rows[i-1] === .048;
      const lowerLip = y < .048 || (y === .048 && !split);
      const jaw = .011 * bump(x,.026) * bump(y-.024,.032) * f * f * (lowerLip ? 1 : .11);
      const mouth = (lowerLip ? .71 : -.24) * .007 * bump(x,.02) * bump(y-.048,.008) * f;
      speaking.push(dx, y - jaw - mouth, z - jaw * 0.164);
      const socket = Math.abs(x) - 0.032;
      const lid =
        Math.max(0, Math.min(1, (0.02 - Math.abs(socket)) / 0.005)) *
        Math.max(0, Math.min(1, (0.016 - Math.abs(y - 0.119)) / 0.01)) *
        Math.min(1, f * 1.38);
      blink.push(dx, y + (0.118 - y) * lid * 0.947, z + 0.0013 * lid);
      const expression = f * f * bump(Math.abs(x) - .024, .013);
      const corner = expression * bump(y - .048, .011);
      const cheek = expression * bump(y - .091, .022);
      const brow = f * f * bump(Math.abs(x) - .026, .017) * bump(y - .137, .012);
      smile.push(dx + Math.sign(x) * corner * .0016, y + .0032 * corner + .0017 * cheek
        + (x > 0 ? .0026 : .0011) * brow, z + .0017 * cheek);
      const u = cx + (x / 0.032) * gap * (1 - 0.038 * Math.pow(Math.abs(sin(theta)), 3));
      const low = eye < 512 ? 4 : 516;
      uv.push(u / 1536, 1 - Math.max(low, v) / 1024);
      if (i*j && !(split && Math.abs(x)<.022 && f>.4)) indices.push(k - width - 1, k - width, k, k - width - 1, k, k - 1);
    }
  }
  const geometry = new T.BufferGeometry();
  geometry.setAttribute("position", new T.Float32BufferAttribute(positions, 3));
  geometry.setAttribute("uv", new T.Float32BufferAttribute(uv, 2));
  geometry.setIndex(indices);
  geometry.computeVertexNormals();
  geometry.morphAttributes.position = [
    new T.Float32BufferAttribute(speaking, 3),
    new T.Float32BufferAttribute(blink, 3),
    new T.Float32BufferAttribute(smile, 3),
  ];
  const face = new T.Mesh(geometry, material);
  face.name = aged ? "Weathered features" : "Sculpted features";
  face.castShadow = face.receiveShadow = true;
  face.userData.quayPortrait = true;
  return face;
}

/** Match the eyelids, brows, cheek hair and moustache to their skin anchors. */
export function attachFeatures(mesh: T.Mesh, face: T.Mesh) {
  const g = mesh.geometry, pts = g.getAttribute("position");
  const mouth = new Float32Array(pts.count * 3), lid = mouth.slice(), brow = mouth.slice();
  for (let i = 0; i < pts.count; i++) {
    const x = pts.getX(i), y = pts.getY(i), z = pts.getZ(i);
    if (z < .035 || Math.abs(x) > .068 || y > .151) continue;
    const f = T.MathUtils.smoothstep(z, .035, .071), a = Math.abs(x);
    mouth[3 * i + 1] = -.011 * bump(x, .029) * bump(y - .011, .032) * f;
    const close = (1 - T.MathUtils.smoothstep(Math.abs(a - .032), .015, .021)) *
      (1 - T.MathUtils.smoothstep(Math.abs(y - .119), .008, .014));
    lid[3 * i + 1] = (.118 - y) * close * .98;
    lid[3 * i + 2] = close * (y > .122 ? .0025 : -.0037);
    brow[3 * i + 1] = f * ((x > 0 ? .0026 : .0011) * bump(a - .026, .017) *
      bump(y - .137, .011) + .0029 * bump(a - .024, .013) * bump(y - .048, .011));
  }
  g.morphTargetsRelative = true;
  g.morphAttributes.position = [mouth, lid, brow].map(data => new T.BufferAttribute(data, 3));
  mesh.updateMorphTargets();
  mesh.morphTargetInfluences = face.morphTargetInfluences;
}

function headwear(b: Sculpture, person: Person) {
  const [coat, , , trim] = profiles[person];
  const col = person === "Pell" ? 0x285c69 : coat;
  // A woven underside and overlapping lacquered panels on a bent split-cane rim.
  const lift = (p: P, t: number) => {
    p[1] += 0.012 * cos(t) + 0.0044 * sin(t * 3) + 0.0085 * sin(t);
  };
  b.panel(
    [
      [0.151, 0.224, 0.201],
      [0.162, 0.229, 0.203],
      [0.182, 0.199, 0.173],
      [0.237, 0.104, 0.097],
      [0.288, 0.009, 0.008],
    ],
    0xc99a58,
    straw,
    44,
    0,
    lift,
  );
  b.panel(
    [
      [0.154, 0.231, 0.209],
      [0.173, 0.221, 0.201],
      [0.189, 0.198, 0.177],
      [0.239, 0.109, 0.1],
      [0.283, 0.019, 0.021],
    ],
    col,
    weave,
    48,
    0.0014,
    lift,
  );
  b.panel(
    [
      [0.15, 0.226, 0.205],
      [0.154, 0.233, 0.211],
      [0.16, 0.232, 0.21],
      [0.166, 0.222, 0.206],
    ],
    0x91602c,
    straw,
    48,
    0,
    lift,
  );
  for (let i = 0; i < 16; i++) {
    const t = (TAU * i) / 16,
      h = 0.012 * cos(t) + 0.0044 * sin(t * 3) + 0.0085 * sin(t);
    const rib: [number, number, number, number][] = [
      [.228 * sin(t), .164 + h, .209 * cos(t), .0021],
      [.195 * sin(t), .195 + h, .178 * cos(t), .0018],
      [.112 * sin(t), .24 + h, .103 * cos(t), .0017],
      [0.015 * sin(t), 0.289 + h, 0.016 * cos(t), 0.0016],
    ];
    b.sweep(rib, i%2 ? 0x937844 : 0xbe9957, straw, 5);
  }
  for (let i = 0; i < 57; i++) {
    const t = (TAU * i) / 57;
    const y = 0.153 + 0.012 * cos(t) + 0.0044 * sin(t * 3) + 0.0085 * sin(t);
    b.tube(
      [sin(t) * 0.231, y, cos(t) * 0.211],
      [sin(t + 0.013) * 0.234, y + 0.007, cos(t + 0.013) * 0.212],
      0.001,
      0.0012,
      0xb3864c,
      4,
      straw,
    );
  }
  b.loft(
    0.003,
    0.268,
    0.003,
    [
      [0, 0.032],
      [0.01, 0.029],
      [0.014, 0.019],
      [0.024, 0.011],
      [0.031, 0.005],
    ],
    brass,
    12,
    metal,
  );
  b.wire(
    [
      [-0.019, 0.29, 0],
      [-0.012, 0.305, 0],
      [0.008, 0.305, 0],
      [0.016, 0.294, 0],
    ],
    0.0024,
    trim,
    6,
    metal,
  );
}

/** The ears, lids, mouth cavity, individual curls and beard sit in their own
 * relief. The hairline and the back of the cranium continue below the brim. */
export function features(person: Person, older: boolean, b: Sculpture, eyes = b) {
  const [coat, tan, hairTone, trim, id] = profiles[person],
    male = person === "Pell";
  const hair = older ? 0x96918a : hairTone;
  const rand = seeded(143 + id * 89);
  b.panel(
    [
      [0.022, 0.058, 0.06, -0.044],
      [0.052, 0.076, 0.081, -0.039],
      [0.09, 0.083, 0.091, -0.032],
      [0.147, 0.088, 0.101, -0.021],
      [0.187, 0.084, 0.093, -0.018],
      [0.22, 0.07, 0.077, -0.018],
      [0.246, 0.033, 0.035, -0.018],
      [0.249, 0.002, 0.002, -0.018],
    ],
    hair,
    Finish.Satin,
    30,
    0.003,
    (p, t) => {
      p[1] += Math.max(0, cos(t)) ** 2 * Math.max(0, 0.194 - p[1]);
    },
  );
  for (const s of [-1, 1]) {
    b.oval([s * 0.074, 0.087, -0.001], 0.013, 0.029, 0.018, tan, 12, skin);
    b.oval([s * 0.08, 0.089, 0.008], 0.006, 0.017, 0.01, 0x7e3e29, 9, skin);
    b.sweep(
      [
        [s * 0.078, 0.071, 0.009, 0.002],
        [s * 0.084, 0.091, 0.016, 0.003],
        [s * 0.083, 0.11, 0.009, 0.003],
        [s * 0.075, 0.115, -0.001, 0.0026],
      ],
      tan,
      skin,
      6,
    );
    const loop: P[] = [];
    for (let j = 0; j <= 12; j++)
      loop.push([
        s * (0.081 + 0.009 * sin((j * TAU) / 12)),
        0.057 + 0.014 * cos((j * TAU) / 12),
        0.013 + 0.004 * sin((j * TAU) / 12),
      ]);
    b.wire(loop, 0.00184, brass, 5, metal);
    if (!male) b.oval([s * 0.081, 0.043, 0.014], 0.0038, 0.0063, 0.0042, trim, 7, metal);
    // Alar shadow, wet lower lid and tapered eyebrow in the socket relief.
    const nostril = s * .0104;
    b.oval([nostril, .0751, frontZ(nostril, .0751, male) + .0003], .0026, .0013, .0014, 0x4e2923, 7);
    const brow: [number, number, number, number][] = [];
    for (let i = 0; i <= 9; i++) {
      const a = i / 9, x = s * (.014 + .039 * a), y = .133 + .006 * sin(2.99 * a) - .001 * a;
      brow.push([x, y, frontZ(x, y, male) + .0003, (.0003 + .0023 * sin(PI * a)) * (male ? 1 : .64)]);
    }
    b.sweep(brow, older || person === "Nao" ? 0x795343 : hair, Finish.Satin, 6);
    const xx = s * 0.032;
    // The wet cornea fits inside an almond-shaped lid, with an iris fading
    // through an amber rim into a dark pupil. It shuts with the eyelid.
    for(let u=0;u<=18;u++) {
      const t=u/18, x=xx+s*(t-.5)*.029;
      for(let v=0;v<=6;v++){
        const y=.1185+.0013*t+sin(PI*t)*(.0051*(v/3-1));
        const r=Math.hypot(x-xx+.0005,y-.1196);
        const tone=r<.003?0x201410:r<.0051?0x614325:r<.0064?0x31251f:0xd1bca5;
        const z=frontZ(x,y,male)+.00042+.00076*sin(PI*t)*sin(PI*v/6);
        const k=eyes.vertex([x,y,z],tone,wet,x,y,.72+.28*sin(PI*t));
        if(u&&v)eyes.join(k-8,k-1,k,k-7);
      }
    }
    eyes.oval([xx-.0018, .121, frontZ(xx-.0018,.121,male)+.00162], .00137, .00127, .00086, ivory, 6, wet);
    for (const j of [-1, 1]) {
      const path: [number, number, number, number][] = [];
      for (let k = 0; k <= 8; k++) {
        const t = k / 8,
          x = xx + s * (t - 0.5) * 0.032,
          y = 0.118 + j * sin(t * PI) * 0.0051 + 0.0013 * t;
        path.push([x, y, frontZ(x, y, male) + 0.00015, 0.00048 + 0.00055 * sin(t * PI)]);
      }
      b.sweep(path, j === 1 ? 0x351c15 : 0x87452c, skin, 5);
    }
    if (person === "Nao") {
      const lens: P[] = [];
      for (let j = 0; j <= 18; j++) {
        const a = (j * TAU) / 18;
        lens.push([s * 0.033 + 0.024 * sin(a), 0.116 + 0.018 * cos(a), 0.093 - s * 0.005 * sin(a)]);
      }
      b.wire(lens, 0.00147, brass, 5, metal);
      b.wire(
        [
          [s * 0.057, 0.119, 0.088],
          [s * 0.079, 0.122, 0.042],
          [s * 0.083, 0.112, -0.008],
        ],
        0.0016,
        brass,
        5,
        metal,
      );
      b.tube([-0.01, 0.121, 0.096], [0.01, 0.121, 0.096], 0.0016, 0.0016, brass, 6, metal);
    }
  }
  // A recessed oral cavity, with the upper incisors and inner lower lip
  // behind the split in the facial surface. No marks are drawn on the face.
  for(let j=0;j<12;j++) {
    const point=(i:number,y:number,d:number):P=>{
      const x=(i-6)*.0041;
      return [x,y,frontZ(x,y,male)-d];
    };
    b.quad(point(j,.028,.008),point(j+1,.028,.008),point(j+1,.056,.004),
      point(j,.056,.004),0x381516,Finish.Satin);
    b.quad(point(j,.0467,.004),point(j+1,.0467,.004),point(j+1,.05,.003),
      point(j,.05,.003),0xc5a58a,skin);
  }
  const count = male ? 54 : 27;
  for (let i = 0; i < count; i++) {
    const t = 0.816 + ((TAU - 1.632) * i) / (count - 1),
      n = male ? .097 + .018 * rand() + .009 * sin(t * 5) : .084 + .018 * rand();
    const rise = 0.044 * rand(),
      side = sin(t),
      z = cos(t),
      c = rand() > 0.85 ? (older ? 0xd6c9b4 : 0x5a3a29) : hair;
    const edge = male ? -.009 : person === "Sola" ? 0.018 : 0.022;
    const h = edge + 0.033 * rand() + Math.max(0, z) * 0.071;
    const curl = (u: number, d: number): [number, number, number, number] => [
      side * n * d + (male ? .012 : .007) * sin(t * 5 + u * 16),
      h + (0.197 + rise - h) * u,
      -0.019 + z * n * 1.18 * d + (male ? .011 : .007) * cos(t * 5 + u * 13),
      0.00024 + (male ? .0094 : .0073) * sin(u * PI),
    ];
    b.sweep(
      Array.from({ length: 12 }, (_, j) =>
        curl(j / 11, 0.964 + 0.062 * sin(j * 0.695 + t * 7) - Math.max(0, j - 8) * 0.122),
      ),
      c,
      Finish.Satin,
      5,
    );
    if (male && Math.abs(side) > 0.68 && i%2) {
      const lock: [number, number, number, number][] = [];
      for (let j = 0; j < 10; j++) {
        const q = curl(0.066 + j * 0.071, 0.991);
        lock.push([
          q[0] + side * (0.002 + 0.004 * sin(j * 0.739 + i)),
          q[1],
          q[2] + 0.004 * cos(j * 0.782 + t * 5),
          0.00033 + 0.0014 * sin((j * PI) / 10),
        ]);
      }
      b.sweep(lock, i % 3 ? 0x301f1d : 0x181416, Finish.Satin, 4);
    }
  }
  if (male) {
    // Narrow, naturally split sideburns run down from either temple. The
    // lower locks fold back into the jaw and break the cheek silhouette.
    for (const s of [-1, 1]) {
      for (let k = 0; k < 12; k++) {
        const span = k / 11, x = .074 + rand() * .012, z = .016 + span * .035;
        const end = .019 + span * .035 + rand() * .016;
        const lock: [number, number, number, number][] = [];
        for (let j = 0; j <= 12; j++) {
          const u = j / 12, wave = .0087 * sin(u * 16 + 5 * span);
          lock.push([s * (x + wave - .021 * u ** 3), .163 + u * (end - .163),
            z - .009 * sin(7 * span - 11 * u) + .007 * u,
            .00031 + .004 * sin(PI * u)]);
        }
        b.sweep(lock, k % 5 === 1 ? 0x573931 : hair, Finish.Satin, 5);
      }
    }
    // Several layers of tapered moustache and jaw hair, leaving lips free.
    for (let i = 0; i < 43; i++) {
      const t = (i - 21) * 0.055,
        x = 0.051 * sin(t),
        y = 0.025 + 0.044 * (1 - cos(t)),
        z = frontZ(x, y, true),
        dy = 0.017 + rand() * 0.011;
      b.sweep(
        [
          [x, y, z + 0.002, 0.004],
          [x * .969, y - .007, z + .001, .0034],
          [x * .947 + .002 * sin(i), y - .014, z + .002, .0037],
          [x * .88 + .001 * cos(i), y - dy * .83, z, .002],
          [x * .804, y - dy, z - .006, .00023],
        ],
        i % 7 === 2 ? 0x46291e : hair,
        Finish.Satin,
        5,
      );
    }
    for (const s of [-1, 1]) {
      for (let i = 0; i < 6; i++) {
        const y = 0.063 - 0.0016 * i;
        b.sweep(
          [
            [s * 0.001, y, 0.084, 0.001],
            [s * 0.012, y - 0.001, 0.087, 0.0024],
            [s * 0.022, y - 0.006, 0.081, 0.003],
            [s * 0.031, y - 0.014, 0.072, 0.0008],
          ],
          hair,
          Finish.Satin,
          5,
        );
      }
    }
  }
  if (male || person === "Ira") {
    // A frayed double braid around the rim catches a narrow line of light.
    for (let j=0; j<2; j++) {
      const braid: [number,number,number,number][] = [];
      for (let i=0;i<=64;i++) {
        const a=i*TAU/64, h=.012*cos(a)+.0044*sin(a*3)+.0085*sin(a);
        braid.push([.231*sin(a), .155+h+.005*j+.002*cos(26*a+j*PI), .21*cos(a), .0029]);
      }
      b.sweep(braid,j ? 0xb78e52 : 0x765030,straw,5);
    }
    headwear(b, person);
  }
  else {
    b.oval([-0.017, 0.21, -0.089], 0.06, 0.063, 0.061, hair, 15);
    b.panel(
      [
        [0.163, 0.091, 0.105, -0.021],
        [0.176, 0.095, 0.109, -0.021],
        [0.196, 0.088, 0.103, -0.022],
        [0.206, 0.079, 0.097, -0.021],
      ],
      coat,
      weave,
      24,
      0.002,
      (p, t) => {
        p[1] += 0.018 * sin(t) - 0.015 * (1 - cos(t));
      },
    );
    if (person === "Mio" || person === "Luma")
      for (const s of [-1, 1]) {
        b.tube([-0.079, 0.177, -0.086], [0.082, 0.265 + s * 0.021, -0.083], 0.0017, 0.0021, brass, 6, metal);
        b.oval([0.082, 0.265 + s * 0.021, -0.083], 0.006, 0.006, 0.006, s === 1 ? trim : ivory, 7, metal);
      }
  }
}


// Turn the iris relief ahead of the skull, pinning the canthi and keeping the
// highlight slightly higher than the pupil. Relative displacements let a lid
// close over a moving eye without dragging the brow or hair along with it.
export function eyeMotion(eyes:Sculpture, person:Person, material:T.Material, parent:T.Group) {
  const mesh=eyes.mesh(material,"Corneas and irises"), g=mesh.geometry;
  const pts=g.getAttribute("position");
  const close=new Float32Array(pts.count*3),left=close.slice(),right=close.slice();
  for(let i=0;i<pts.count;i++){
    const x=pts.getX(i),y=pts.getY(i),dx=Math.abs(x)-.032;
    close[3*i+1]=(.118-y)*.997;
    close[3*i+2]=-.004;
    const reach=.00486*(1-T.MathUtils.smoothstep(Math.abs(dx),.004,.0145));
    for(const side of [-1,1]){
      const d=side*reach, shift=side>0?left:right;
      shift[3*i]=d;
      shift[3*i+2]=frontZ(x+d,y,person==="Pell")-frontZ(x,y,person==="Pell");
    }
  }
  g.morphTargetsRelative=true;
  g.morphAttributes.position=[close,left,right].map(a=>new T.BufferAttribute(a,3));
  mesh.updateMorphTargets();
  parent.add(mesh);
  return (yaw:number,lid:number)=>{
    const w=mesh.morphTargetInfluences!;
    w[0]=lid;
    w[1]=(1-lid)*T.MathUtils.clamp(yaw/.391,0,1);
    w[2]=(1-lid)*T.MathUtils.clamp(-yaw/.391,0,1);
  };
}
