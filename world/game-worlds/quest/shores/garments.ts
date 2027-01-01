import { type P, PI, TAU, cos, sin, ivory, brass } from "./atelier";
import { type Person, profiles } from "./portrait";
import { Sculpture, type Panel, metal, leather, weave, skin } from "./wardrobe";

const lining = 0x342426,
  hide = 0x542e20,
  iron = 0x2e2025,
  gilded = 0xe9ab4e;

export function trousers(b: Sculpture, person: Person, s: number) {
  const trim = profiles[person][3];
  const seated = person === "Luma";
  const step = person === "Pell" ? -1 : 1;
  const knee: P = seated ? [s * 0.103, 0.469, 0.336] : [s * 0.12, 0.509, step * s * 0.021];
  const foot: P = seated ? [s * 0.106, 0, 0.401] : [s * .138, 0, s * (step < 0 ? -.043 : .046)];
  const dye = person === "Sola" ? 0x332e2d : person === "Mio" ? 0x322237 : 0x40312e;
  if (seated) {
    b.tube([s * 0.09, 0.569, -0.034], knee, 0.095, 0.084, dye, 15, weave);
    b.oval(knee, 0.082, 0.085, 0.083, dye, 13, weave);
    b.tube(knee, [foot[0], 0.198, foot[2]], 0.082, 0.056, dye, 15, weave);
  } else {
    const x = knee[0],
      z = knee[2];
    b.panel(
      [
        [0.293, 0.069, 0.069, foot[2], foot[0]],
        [0.336, 0.062, 0.068, z * 0.19 + foot[2] * 0.81, foot[0]],
        [0.351, 0.062, 0.072, z * 0.33 + foot[2] * 0.67, (x + foot[0]) * 0.5],
        [0.373, 0.062, 0.073, z - 0.006, x],
        [0.397, 0.082, 0.095, z, x],
        [0.408, 0.069, 0.081, z, x],
        [0.423, 0.082, 0.091, z, x],
        [0.438, 0.076, 0.082, z - 0.003, x],
        [0.456, 0.085, 0.093, z + 0.008, x],
        [0.493, 0.077, 0.089, z + 0.007, x],
        [0.528, 0.083, 0.09, z + 0.004, x],
        [0.573, 0.079, 0.091, z - 0.004, x],
        [0.606, 0.092, 0.1, z, x],
        [0.692, 0.087, 0.103, 0.01, x * 0.871],
        [0.805, 0.093, 0.106, -0.001, x * 0.781],
        [0.976, 0.082, 0.116, -0.005, x * 0.662],
      ],
      dye,
      weave,
      17,
      0.005,
      (p, t, u, j) => {
        if (j > 0 && j < 10) p[1] += 0.017 * sin(t * 2 + j * 0.698) + 0.008 * s * sin(t * 3 - j);
      },
    );
    b.sweep(
      [
        [x + s * 0.073, 0.438, z, 0.002],
        [x + s * 0.078, 0.503, z, 0.003],
        [x + s * 0.085, 0.598, z, 0.002],
        [x + s * 0.088, 0.712, z, 0.002],
      ],
      lining,
      weave,
      5,
    );
  }
  b.place(foot[0], 0, foot[2], s * (seated ? .139 : step < 0 ? s > 0 ? .47 : .132 : .284), () => {
    b.loft(
      0,
      0,
      0,
      [
        [0.001, 0.064, 0.142, 0.047],
        [0.018, 0.068, 0.151, 0.048],
        [0.026, 0.068, 0.149, 0.048],
        [0.032, 0.066, 0.145, 0.048],
      ],
      0x1e1618,
      19,
      leather,
    );
    b.panel(
      [
        [0.026, 0.064, 0.144, 0.048],
        [0.039, 0.065, 0.147, 0.049],
        [0.061, 0.063, 0.143, 0.047],
        [0.079, 0.062, 0.119, 0.029],
        [0.091, 0.061, 0.089, 0.006],
        [0.121, 0.057, 0.083],
        [0.14, 0.068, 0.078, -0.006],
        [0.153, 0.061, 0.071],
        [0.166, 0.064, 0.079, 0.004],
        [0.191, 0.056, 0.074],
        [0.224, 0.063, 0.074, -0.006],
        [0.278, 0.069, 0.08, -0.003],
        [0.295, 0.064, 0.079],
        [0.313, 0.068, 0.081],
        [0.337, 0.075, 0.079],
        [0.351, 0.076, 0.081],
      ],
      0x48291f,
      leather,
      20,
      0.0029,
      (v, t, u, j) => {
        if (j > 4 && j < 14) v[1] += 0.008 * cos(j * 1.62 + t * 2);
        if (j > 10) v[0] += (knee[0] - foot[0]) * 0.56;
      },
    );
    const dx = (knee[0] - foot[0]) * 0.56;
    b.panel(
      [
        [0.329, 0.082, 0.089, 0, dx],
        [0.351, 0.083, 0.089, 0, dx],
        [0.364, 0.079, 0.087, 0, dx],
      ],
      trim,
      leather,
      17,
      0.0021,
    );
    b.panel(
      [
        [0.321, 0.083, 0.087, 0, dx],
        [0.329, 0.083, 0.089, 0, dx],
      ],
      hide,
      leather,
      17,
      0.0016,
    );
    b.panel(
      [
        [0.107, 0.063, 0.082, 0.001],
        [0.126, 0.062, 0.084, 0.005],
      ],
      0x673c26,
      leather,
      16,
      0,
      (p, t) => {
        p[1] -= 0.019 * cos(t);
      },
    );
    if (step < 0) {
      // Double welt, salt-stained heel and a closely laced throat.
      for (let i = 0; i < 2; i++) {
        b.panel([[.023 + .007 * i, .069, .151, .048], [.026 + .007 * i, .069, .151, .048]],
          i ? 0x976542 : 0x402519, leather, 24);
      }
      for (let i = 0; i < 4; i++) {
        const y = .136 + i * .028;
        for (const side of [-1, 1]) {
          b.sweep([[side * .028, y, .068, .0023], [0, y + .009, .082, .0029],
            [-side * .028, y + .022, .07, .0023]], 0x37201d, leather, 5);
          b.oval([side * .028, y, .07], .004, .0043, .003, brass, 6, metal);
        }
      }
    }
    b.board(s * 0.059, 0.111, 0.026, 0.016, 0.022, 0.036, brass, metal);
    b.sweep(
      [
        [-0.058, 0.057, 0.092, 0.002],
        [-0.046, 0.071, 0.114, 0.002],
        [0, 0.074, 0.124, 0.002],
        [0.046, 0.071, 0.114, 0.002],
        [0.058, 0.057, 0.092, 0.002],
      ],
      0x382122,
      leather,
      5,
    );
  });
}

function hipPurse(b: Sculpture) {
  b.place(0.162, 0.044, 0.161, 0.66, () => {
    b.panel(
      [
        [-0.147, 0.045, 0.022],
        [-0.138, 0.063, 0.033],
        [-0.124, 0.071, 0.039],
        [-0.044, 0.068, 0.04],
        [0.01, 0.066, 0.033],
        [0.023, 0.054, 0.022],
      ],
      hide,
      leather,
      18,
      0.0018,
    );
    for (const s of [-1, 1]) {
      b.beam([s * 0.048, -0.028, 0], [s * 0.048, 0.098, -0.051], 0.019, 0.023, hide, leather);
      b.tube([s * 0.048, 0.085, -0.031], [s * 0.048, 0.096, -0.033], 0.014, 0.016, brass, 9, metal);
    }
    b.panel(
      [
        [-0.071, 0.066, 0.041],
        [-0.032, 0.073, 0.046],
        [0.011, 0.073, 0.045],
        [0.024, 0.067, 0.029],
      ],
      0x714327,
      leather,
      16,
      0.001,
      (p, t) => {
        p[1] += 0.016 * (1 - cos(t));
      },
      -1.31,
      1.31,
    );
    b.oval([0, -0.047, 0.048], 0.009, 0.009, 0.004, brass, 9, metal);
    const seam: P[] = [];
    for (let j = 0; j <= 14; j++) {
      const t = -1.3 + j * 0.186;
      seam.push([0.069 * sin(t), -0.069 + 0.016 * (1 - cos(t)), 0.044 * cos(t)]);
    }
    b.wire(seam, 0.0017, 0xb27747, 4);
  });
}

export function layers(b: Sculpture, name: Person) {
  const [coat, tan, , trim] = profiles[name],
    sitting = name === "Luma";
  const slim = name === "Mio" || sitting,
    male = name === "Pell";
  // Local origin is the hip, 94 cm above the sole for a standing adult.
  b.panel(
    [
      [0.477, 0.107, 0.083, -0.022],
      [0.521, 0.087, 0.079, -0.018],
      [0.566, 0.073, 0.063, -0.012],
      [0.582, 0.066, 0.069, -0.009],
      [0.641, 0.061, 0.064],
      [0.691, 0.055, 0.059],
    ],
    tan,
    skin,
    16,
  );
  b.panel(
    [
      [sitting ? -0.044 : -0.219, 0.165, 0.108],
      [0.04, 0.157, 0.116],
      [0.17, 0.134, 0.105],
      [0.391, 0.153, 0.112],
      [0.509, 0.14, 0.108],
      [0.537, 0.089, 0.083],
    ],
    lining,
    weave,
    22,
    0.003,
  );
  const bottom = sitting ? -0.027 : name === "Ira" ? -0.234 : male ? -0.314 : -0.358;
  const chest = male ? 0.214 : slim ? 0.172 : 0.196;
  const waist = slim ? 0.139 : 0.164;
  // Two independent fronts open over the kilt. Their yellow tape is cut from
  // the same pattern so it follows the darts and bias of each half.
  const cut: Panel[] = [
    [bottom, sitting ? 0.21 : 0.286, 0.201],
    [bottom + 0.04, sitting ? 0.206 : 0.274, 0.197],
    [bottom + 0.046, sitting ? 0.206 : 0.272, 0.196],
    [bottom + 0.141, sitting ? 0.19 : 0.251, 0.193],
    [0.026, 0.218, 0.18],
    [0.08, waist + 0.023, 0.141],
    [0.102, waist + 0.01, 0.118],
    [0.152, waist, 0.118],
    [0.17, waist + 0.018, 0.133],
    [0.193, waist + 0.027, 0.143],
    [0.207, waist + 0.022, 0.14],
    [0.256, waist + 0.021, 0.147],
    [0.341, chest - 0.012, male ? 0.146 : 0.155],
    [0.403, chest, male ? 0.14 : 0.16],
    [.444, chest + (male ? .023 : .004), .127],
    [.466, chest + (male ? .003 : -.002), .117],
    [.493, chest - (male ? .022 : .013), .099],
    [.518, chest * .716, .083],
    [0.543, 0.084, 0.078],
  ];
  if (sitting) cut.splice(3, 1);
  const dress = (p: P, t: number, u: number, j: number, s: number) => {
    const y = p[1];
    const open = Math.max(0, 0.132 - y) * 0.13;
    const cross = y > 0.147 ? sin((y - 0.147) * 7.98) * 0.068 : 0;
    p[0] += (s * open + cross) * Math.exp(-Math.abs(t) * 1.43);
    p[1] += Math.max(0, 0.132 - y) * (0.049 * sin(3 * t + 0.64) + 0.029 * cos(t * 5));
    if (y > 0.16 && y < 0.468) {
      p[1] += 0.011 * sin(t * 3 + y * 11);
      const fold = (0.007 * sin(t * 18 + y * 23) + 0.004 * sin(t * 31 - y * 43)) * Math.min(1, (y - 0.16) * 34);
      p[2] += cos(t) * fold;
      p[0] += sin(t) * fold;
    }
    // Ease for the forward thigh. Carry the sewn tape round the same bias.
    if (male && y < 0.08) {
      const ease = Math.min(1, (0.08 - y) * 6.3);
      p[0] += (0.025 + 0.015 * sin(t)) * ease;
      p[2] += 0.024 * ease * sin(t) * cos(t);
    }
    if (y < 0.086) p[2] += 0.015 * sin(6 * t + 0.53) * Math.abs(0.142 - y) * 1.7;
    if (s < 0) p[2] += 0.004 * cos(t);
  };
  for (const s of [-1, 1]) {
    const side = s < 0 ? -PI : 0,
      end = s < 0 ? 0 : PI;
    const tailor = (p: P, t: number, u: number, j: number) => dress(p, t, u, j, s);
    b.panel(cut, coat, weave, 32, 0.0071, tailor, side, end);
    b.panel(
      cut.slice(0, 2).map(([y, w, d]) => [y, w + 0.004, d + 0.004]),
      trim,
      weave,
      32,
      0.0094,
      tailor,
      side,
      end,
    );
    const edge: Panel[] = cut.map(([y, w, d]) => [y, w + 0.002, d + 0.006]);
    b.panel(edge, trim, weave, 3, 0.003, tailor, s < 0 ? -0.116 : 0, s < 0 ? 0 : 0.103);
    // Parallel topstitching follows both fronts.
    const seam: P[] = [];
    for (let j = 0; j < cut.length; j++) {
      const [y, w, d] = cut[j],
        t = s * 0.109;
      const p: P = [(w + 0.006) * sin(t), y, (d + 0.01) * cos(t)];
      tailor(p, t, 0, j);
      seam.push(p);
    }
    b.wire(seam, 0.0017, 0xe7c37b, 4);
  }
  if (male) {
    // Oilskin storm flap with brass stops and a gusseted outside pocket.
    const flap: Panel[] = [
      [.182, .218, .159], [.195, .22, .161], [.239, .214, .163],
      [.288, .217, .164], [.341, .222, .159], [.403, .226, .157],
      [.45, .214, .127], [.486, .185, .111],
    ];
    const tailor = (p: P, t: number, u: number, j: number) => {
      const a = Math.max(0, p[1] - .18);
      p[0] += .027 * sin(a * 14) - .024 + .097 * a;
      p[1] += .008 * sin(t * 4 + .8 * j);
      p[2] += .009 * sin(t * 8 + .4 * j);
    };
    b.panel(flap, coat, weave, 15, .0042, tailor, -.94, -.015);
    b.panel(flap.map(([y,w,d])=>[y, w+.002, d+.003]), 0x224141, weave, 3, .0038, tailor, -.094, -.063);
    for (let i = 0; i < 3; i++) {
      const y = .227 + i * .074;
      b.oval([-.077 + .012 * i, y, .158], .0067, .0067, .0044, brass, 8, metal);
    }
    const pocket: Panel[] = [[-.167, .262, .204], [-.14, .267, .211],
      [-.03, .241, .202], [-.016, .239, .2], [.032, .223, .193]];
    b.panel(pocket, 0x284d51, weave, 12, .0041, (p,t) => {p[1] += .014 * sin(t * 3);}, -1.15, -.43);
    b.panel([[.001,.25,.209],[.018,.246,.207],[.032,.243,.205]],
      0x386263, weave, 12, .0031, (p,t) => {p[1] += .014 * sin(t * 3);}, -1.18, -.404);
  }
  // A gathered inner collar sits behind the cowl as the wearer nods.
  b.panel([[.421,.128,.128,.009],[.462,.141,.13,.006],[.487,.131,.123,.009],
    [.516,.102,.101,.009],[.536,.091,.088,.008],[.551,.064,.068,.002]],
    male ? 0x8c4e23 : trim,weave,24,.0042,(p,t,u,j)=>{
      p[1]+=.021*sin(t+.34*j)-.009*cos(t+.43);
    });
  // A single continuous folded cowl, gathered on the left shoulder.
  const scarf: Panel[] = [
    [0.456, 0.143, 0.147, 0.015],
    [0.465, 0.172, 0.162, 0.011],
    [0.479, 0.176, 0.155, 0.011],
    [0.484, 0.158, 0.146, 0.009],
    [0.49, 0.171, 0.152, 0.009],
    [0.505, 0.167, 0.139, 0.011],
    [0.514, 0.143, 0.121, 0.009],
    [0.521, 0.156, 0.134, 0.008],
    [0.531, 0.147, 0.125, 0.01],
    [0.538, 0.145, 0.115, 0.011],
    [0.547, 0.149, 0.117, 0.014],
    [0.556, 0.143, 0.111, 0.009],
    [0.569, 0.123, 0.091, 0.008],
    [0.576, 0.093, 0.087, 0.006],
    [0.573, 0.057, 0.052, 0.007],
  ];
  b.panel(scarf, name === "Mio" ? 0xac385c : sitting ? 0x478c93 : trim, weave, 38, 0.0037, (p, t, u, j) => {
    p[0] *= male ? .934 : .91;
    if (male) p[2]*=.944;
    if (male) {
      p[1] += .023 * sin(t - .31) * (1 - j / 17) - .003 * cos(t);
      p[2] += .008 * cos(t * 3 + j * .319);
    }
    p[2] += 0.024 * (1 - u) * cos(t);
    p[1] += 0.008 * (1 - u);
    p[1] += 0.019 * Math.abs(sin(t)) * (1-u);
    p[1] += 0.014 * sin(t * 2 + j * 0.313) - 0.021 * cos(2 * t + 0.613) - 0.015 * cos(t);
    p[0] += 0.009 * sin(p[1] * 27 + t);
    p[2] += 0.007 * cos(t * 4 + j * 0.184);
  });
  if (name !== "Mio" && !sitting)
    for (let i = 0; i < 2; i++) {
      b.sweep(
        [
          [-0.092, 0.474 + i * 0.013, 0.116, 0.002],
          [-0.093, 0.456 + i * 0.014, 0.156, 0.007],
          [-0.043, 0.443 + i * 0.011, 0.171, 0.006],
          [0.052, 0.435 + i * 0.011, 0.164, 0.005],
          [0.131, 0.468 + i * 0.008, 0.113, 0.004],
        ],
        i === 1 ? 0xbc772d : trim,
        weave,
        6,
      );
    }
  b.panel(
    [
      [0.081, waist + 0.041, 0.159],
      [0.093, waist + 0.037, 0.154],
      [0.149, waist + 0.028, 0.151],
      [0.155, waist + 0.03, 0.151],
    ],
    hide,
    leather,
    31,
    0.0018,
    (p, t) => {
      p[1] += 0.012 * sin(t - 0.5);
    },
  );
  b.panel(
    [
      [0.093, waist + 0.038, 0.156],
      [0.099, waist + 0.039, 0.157],
    ],
    0x9c683d,
    leather,
    31,
    0.002,
    (p, t) => {
      p[1] += 0.012 * sin(t - 0.5);
    },
  );
  for (const s of [-1, 1]) {
    b.board(0.013, 0.117 + s * 0.032, 0.16, 0.078, 0.009, 0.014, gilded, metal);
    b.beam([0.013 + s * 0.039, 0.081, 0.16], [0.013 + s * 0.039, 0.152, 0.16], 0.014, 0.009, gilded, metal);
  }
  b.tube([-0.021, 0.118, 0.168], [0.021, 0.118, 0.168], 0.0037, 0.0035, gilded, 6, metal);
  for (let j = 0; j < 3; j++)
    b.oval([-0.056 - j * 0.019, 0.112, 0.143 - j * 0.006], 0.0028, 0.0028, 0.0017, iron, 6);
  if (!sitting && name !== "Sola" && name !== "Nao") hipPurse(b);
  if (name === "Mio" || sitting) {
    const shawl = sitting ? 0x267481 : 0x782949;
    b.panel(
      [
        [0.331, 0.264, 0.183],
        [0.36, 0.27, 0.176],
        [0.407, 0.272, 0.171],
        [0.46, 0.269, 0.155],
        [0.487, 0.245, 0.127],
        [0.524, 0.174, 0.11],
      ],
      shawl,
      weave,
      36,
      0.0042,
      (p, t) => {
        p[1] += 0.051 * sin(t) - 0.029 * cos(t * 2);
        p[2] += 0.007 * cos(3 * t);
      },
    );
    b.panel(
      [
        [0.331, 0.271, 0.189],
        [0.34, 0.273, 0.188],
      ],
      trim,
      weave,
      34,
      0.003,
      (p, t) => {
        p[1] += 0.051 * sin(t) - 0.029 * cos(t * 2);
        p[2] += 0.007 * cos(3 * t);
      },
    );
    for (let i = 0; i < 13; i++) {
      const t = i * 0.166 - 0.89;
      const x = 0.273 * sin(t),
        y = 0.358 + 0.051 * sin(t) - 0.029 * cos(t * 2),
        z = 0.188 * cos(t) + 0.008 * cos(3 * t);
      b.oval([x, y, z], 0.0046, 0.0071, 0.0034, i % 2 ? trim : ivory, 6, metal);
    }
  }
  if (male || name === "Ira") {
    b.wire(
      [
        [-0.113, 0.493, 0.125],
        [-0.092, 0.424, 0.154],
        [-0.058, 0.331, 0.174],
        [0.013, 0.395, 0.165],
        [0.109, 0.486, 0.117],
      ],
      0.0024,
      gilded,
      5,
      metal,
    );
    const loop: P[] = [];
    for (let j = 0; j <= 16; j++)
      loop.push([-0.058 + 0.024 * sin((j * TAU) / 16), 0.305 + 0.024 * cos((j * TAU) / 16), 0.174]);
    b.wire(loop, 0.0038, gilded, 6, metal);
  } else if (name === "Sola" || name === "Nao") {
    const apron = name === "Sola" ? 0x613727 : 0x995932;
    b.panel(
      [
        [-0.395, 0.347, 0.229],
        [-0.33, 0.354, 0.227],
        [-0.135, 0.314, 0.213],
        [-0.021, 0.291, 0.209],
        [0.033, 0.258, 0.196],
        [0.092, 0.207, 0.157],
      ],
      apron,
      leather,
      19,
      0.0038,
      (p, t) => {
        p[1] += 0.018 * (1 - cos(t * 2));
      },
      -1.135,
      1.135,
    );
    b.panel(
      [
        [0.152, 0.182, 0.164],
        [0.246, 0.196, 0.171],
        [0.357, 0.208, 0.186],
        [0.368, 0.19, 0.19],
      ],
      apron,
      leather,
      17,
      0.002,
      undefined,
      -0.611,
      0.611,
    );
    for (const s of [-1, 1]) {
      b.sweep(
        [
          [s * 0.092, 0.351, 0.163, 0.011],
          [s * 0.119, 0.426, 0.135, 0.012],
          [s * 0.151, 0.485, 0.084, 0.011],
          [s * 0.172, 0.51, 0.019, 0.011],
        ],
        apron,
        leather,
        6,
      );
      b.oval([s * 0.089, 0.348, 0.17], 0.008, 0.008, 0.005, gilded, 7, metal);
    }
    b.panel(
      [
        [-0.399, 0.353, 0.236],
        [-0.384, 0.353, 0.236],
      ],
      0xaf6c39,
      leather,
      18,
      0,
      (p, t) => {
        p[1] += 0.018 * (1 - cos(t * 2));
      },
      -1.135,
      1.135,
    );
    for (let j = 0; j < 3; j++)
      b.beam(
        [-0.05 + j * 0.05, -0.194, 0.227],
        [-0.071 + j * 0.063, -0.036, 0.227],
        0.013,
        0.019,
        j ? hide : brass,
        metal,
      );
    b.board(0, -0.145, 0.24, 0.192, 0.107, 0.012, 0x70412d, leather);
  } else {
    for (let j = 0; j < 3; j++) b.oval([0.073, 0.228 + j * 0.052, 0.164], 0.008, 0.008, 0.004, brass, 8, metal);
  }
}

function sleeveFold(p: P, t: number, u: number, j: number) {
  if (j > 0) {
    const drape = p[1] > 0.005 ? 0.24 : 1;
    p[1] += drape * (0.008 * sin(2 * t + j * 1.753) + 0.004 * cos(3 * t - j));
  }
}

export function shoulder(b: Sculpture, name: Person, s: number) {
  const [coat, , , trim] = profiles[name];
  b.panel(
    [
      // One tube from the leather cuff to the shoulder. Rings bunch
      // around the crook so the cut stays intact even in a full greeting.
      [-0.581, 0.046, 0.043],
      [-0.566, 0.052, 0.054],
      [-0.514, 0.054, 0.055],
      [-0.487, 0.058, 0.058],
      [-0.446, 0.058, 0.061],
      [-0.413, 0.069, 0.066],
      [-0.399, 0.064, 0.065],
      [-0.382, 0.067, 0.066],
      [-0.361, 0.063, 0.063],
      [-0.346, 0.064, 0.065],
      [-0.332, 0.071, 0.069],
      [-0.318, 0.066, 0.066],
      [-0.302, 0.068, 0.068],
      [-0.288, 0.071, 0.069],
      [-0.277, 0.064, 0.064],
      [-0.262, 0.072, 0.071],
      [-0.247, 0.065, 0.067],
      [-0.228, 0.069, 0.071],
      [-0.209, 0.066, 0.068],
      [-0.194, 0.071, 0.075],
      [-0.17, 0.068, 0.073],
      [-0.116, 0.072, 0.076],
      [-0.051, 0.084, 0.083],
      [0.002, 0.081, 0.077],
      [.029, .072, .069],
      [.046, .059, .052],
      [.059, .04, .039],
      [.065, .02, .016],
      [.066, .002, .002],
    ],
    coat,
    weave,
    19,
    .0043,
    (p,t,u,j)=>{
      sleeveFold(p,t,u,j);
      const shoulder=Math.max(0,(p[1]+.016)/.082);
      const crook=Math.max(0,1-Math.abs(p[1]+.302)/.123);
      p[0]-=s*.032*shoulder;
      p[1]-=s*.022*shoulder*sin(t);
      p[1]+=crook*.009*sin(3*t+1.491*j);
      const fold=.0051*crook*sin(4*t+1.872*j);
      p[0]+=fold*sin(t);
      p[2]+=fold*cos(t);
    },
  );

  b.sweep(
    [
      [s * 0.074, -0.114, 0.009, 0.001],
      [s * 0.08, -0.051, 0.006, 0.001],
      [s * 0.078, 0.012, 0.004, 0.001],
      [s*.037,.047,.004,.001],
      [-s*.025,.064,.004,.001],
    ],
    coat,
    weave,
    5,
  );
  if (name === "Pell") {
    // Sleeve stays follow the same bent mesh as the upper and lower arm.
    for (const turn of [-1, 1]) {
      const side = turn * s;
      b.sweep([[.042 * side, -.558, .027, .0018], [.054 * side, -.479, .028, .0021],
        [.062 * side, -.411, .029, .0024], [.063 * side, -.357, .029, .0022],
        [.065 * side, -.302, .028, .0025], [.065 * side, -.247, .028, .0021],
        [.068 * side, -.177, .027, .002], [.071 * side, -.093, .025, .0018]],
        0x507776, weave, 5);
    }

  }
  if (name === "Sola" || name === "Nao")
    b.panel(
      [
        [-0.163, 0.08, 0.081],
        [-0.123, 0.081, 0.08],
      ],
      trim,
      weave,
      14,
      0.003,
      sleeveFold,
    );
}

export function forearm(b: Sculpture, name: Person, s: number) {
  const [, tan, , trim] = profiles[name];
  if (name === "Pell") {
    const shift = (p: P, t: number) => { p[1] += .012 * cos(t + .29) + .0047 * sin(t * 3 + .61); };
    b.panel([[-.278,.033,.026],[-.279,.047,.039],[-.276,.055,.051],
      [-.273,.059,.054],[-.267,.058,.054],[-.258,.059,.056],[-.223,.064,.059],
      [-.215,.066,.061],[-.207,.061,.057]], trim, weave, 23, .0021, shift);
    b.panel([[-.264,.06,.056],[-.261,.061,.057]], 0xeabc73, weave, 21, .0018, shift);
    b.panel([[-.221,.066,.061],[-.216,.067,.063]], 0x7b4726, leather, 21, .0013, shift);
    for (let i = 0; i < 7; i++) {
      const t = .4 * i - 1.2;
      b.sweep([[.064 * sin(t), -.237 + .012 * cos(t), .061 * cos(t), .0016],
        [.064 * sin(t + .067), -.233 + .012 * cos(t), .061 * cos(t + .067), .0013]], gilded, weave, 5);
    }
  }
  if (name !== "Pell") {
    b.panel(
      [
        [-0.278, 0.052, 0.051],
        [-0.273, 0.062, 0.059],
        [-0.258, 0.06, 0.058],
        [-0.214, 0.063, 0.061],
        [-0.208, 0.058, 0.056],
      ],
      trim,
      weave,
      21,
      0.002,
      (p, t) => {
        p[1] += 0.008 * cos(t);
      },
    );
    b.panel(
      [
        [-0.223, 0.065, 0.062],
        [-0.219, 0.065, 0.062],
      ],
      0x78512b,
      leather,
      19,
      0.0016,
      (p, t) => {
        p[1] += 0.008 * cos(t);
      },
    );
    b.panel(
      [
        [-0.28, 0.061, 0.059],
        [-0.276, 0.062, 0.061],
      ],
      0xe7ba6c,
      weave,
      17,
      0.0013,
      (p, t) => {
        p[1] += 0.008 * cos(t);
      },
    );
  }
  b.oval([s * (name === "Pell" ? .063 : .058), -0.239, 0.007], 0.008, 0.008, 0.008, brass, 8, metal);
  b.loft(
    0,
    0,
    0,
    [
      [-0.312, 0.032, 0.024],
      [-0.278, 0.034, 0.028],
      [-0.208, 0.038, 0.032],
    ],
    tan,
    12,
    skin,
  );
}

export function fingers(b: Sculpture, name: Person, s: number) {
  const tan = profiles[name][1],
    open = (s === 1 || name === "Nao") && name !== "Luma";
  b.panel(
    [
      [-0.103, 0.024, 0.009, 0, s * 0.003],
      [-0.092, 0.036, 0.013, 0, s * 0.001],
      [-0.078, 0.041, 0.018],
      [-0.052, 0.042, 0.023, 0.002],
      [-0.029, 0.036, 0.023, 0.002],
      [0, 0.029, 0.021],
      [0.016, 0.031, 0.023],
    ],
    tan,
    skin,
    16,
    0.0009,
  );
  // Each finger has a metacarpal pad, proximal and distal shafts, a crease,
  // a rounded terminal phalanx and its own set of curl and spread angles.
  for (let i = 0; i < 4; i++) {
    const dx = (1.5 - i) * 0.0186 * s;
    const length = [0.081, 0.089, 0.082, 0.065][i];
    const base = -0.08 + (i === 3 ? 0.009 : 0);
    const spread = (1.5 - i) * (open ? .0161 : .0057) * s;
    const z = open ? [.008, .013, .019, .024][i] : 0.04 + 0.01 * i;
    const r = [.0098, .0102, .0097, .0085][i];
    const dy = length * (open ? 1 - i * 0.049 : 0.779 - i * 0.042);
    b.sweep(
      [
        [dx, base + 0.017, 0, r * 0.65],
        [dx, base + 0.002, 0, r * 1.04],
        [dx + spread * 0.33, base - dy * 0.334, z * 0.143, r * 0.94],
        [dx + spread * 0.419, base - dy * 0.44, z * 0.21, r * 1.023],
        [dx + spread * 0.77, base - dy * 0.73, z * 0.501, r * 0.823],
        [dx + spread * 0.88, base - dy * 0.861, z * 0.739, r * 0.878],
        [dx + spread, base - dy, z, r * .789],
        [dx + spread, base - dy - .0034, z + .0012, r * .612],
        [dx + spread, base - dy - .0052, z + .0017, r * .236],
        [dx + spread, base - dy - .0056, z + .0018, r * .021],
      ],
      tan,
      skin,
      7,
    );
    const pad = open ? 0xca8869 : 0xaa694c;
    b.sweep([[dx + spread * .852,base - dy * .821,z * .673 - r*.737, .0012],
      [dx + spread * .935,base - dy * .894,z * .799 - r*.785, .0038],
      [dx + spread * .998,base - dy * .996,z - r*.746, .0031],
      [dx + spread,base - dy - .002,z - r*.58, .0019]],pad,skin,6);
    b.sweep([[dx + spread * .71 - .0055, base - dy * .698, z * .512 + r * .709, .0004],
      [dx + spread * .66, base - dy * .718, z * .495 + r * .82, .0005],
      [dx + spread * .7 + .004, base - dy * .695, z * .454 + r * .731, .0003]],0x86442b,skin,4);
    b.oval([dx, base + 0.009, 0.0061], 0.0101, 0.019, 0.0092, tan, 7, skin);
    if (open)
      b.tube(
        [dx + spread * .42 - .0055, base - dy * .431, z * .203 + r*.91],
        [dx + spread * .42 + .0055, base - dy * .431, z * .203 + r*.91],
        0.00081,
        0.00071,
        0x995946,
        4,
        skin,
      );
  }
  const t = s * (open ? .079 : .046);
  for (let j=0;j<2;j++) {
    const y = -.057 + j * .017;
    b.sweep([[s * -.032,y-.01,.011,.0004],[s * -.014,y-.008,.021,.00068],
      [s*.002,y,.0245,.00074],[s*.023,y-.002,.0221,.00041]],0x8b503a,skin,5);
  }
  b.oval([s * 0.029, -0.041, 0.011], 0.018, 0.029, 0.017, tan, 10, skin);
  b.sweep(
    [
      [s * 0.027, -0.024, 0.009, 0.013],
      [s * 0.039, -0.042, 0.016, 0.015],
      [s * 0.049, -0.058, 0.02, 0.013],
      [t * 0.911, -0.069, 0.031, 0.011],
      [t, -0.092, 0.036, 0.009],
      [t, -0.097, 0.037, 0.004],
    ],
    tan,
    skin,
    9,
  );
  b.sweep(
    [
      [s * 0.033, -0.034, 0.024, 0.00076],
      [s * 0.017, -0.047, 0.025, 0.00084],
      [s * 0.008, -0.064, 0.022, 0.00081],
    ],
    0xa56b53,
    skin,
    4,
  );
}
