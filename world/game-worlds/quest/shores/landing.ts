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
  rope,
  seeded,
  cos,
  sin,
  PI,
  TAU,
} from "./atelier";
import { Port, lantern, festoon, cable, line, silk } from "./port";
import { TideLight } from "./tide-light";
import { canopy, dryingRack, pendant, seine } from "./market";
import { afloat, knotEnds, handrail } from "./moored";
import { boardRain } from "./rain";
import { cast } from "./folk";

function chair(p: Port) {
  const b = p.detail;
  b.place(-0.77, 0.853, -1.55, 0.21, () => {
    for (const s of [-1, 1]) {
      for (const t of [-1, 1]) {
        b.loft(
          s * 0.279,
          0,
          t * 0.228,
          [
            [0, 0.042],
            [0.03, 0.06],
            [0.076, 0.033],
            [0.115, 0.044],
            [0.16, 0.033],
            [0.31, 0.026],
            [0.375, 0.051],
            [0.44, 0.047],
          ],
          oak,
          10,
          F.Grain,
        );
        b.loft(
          s * 0.279,
          0,
          t * 0.228,
          [
            [0, 0.052],
            [0.025, 0.055],
          ],
          brass,
          10,
          F.Glaze,
        );
      }
      b.beam([s * 0.28, 0.193, -0.22], [s * 0.28, 0.193, 0.22], 0.033, 0.047, cedar);
      b.tube([s * 0.287, 0.407, -0.23], [s * 0.317, 1.29, -0.354], 0.04, 0.046, cedar, 10, F.Grain);
      b.oval([s * 0.317, 1.303, -0.354], 0.057, 0.072, 0.057, brass, 10, F.Glaze);
      b.tube([s * 0.297, 0.411, 0.197], [s * 0.325, 0.686, 0.198], 0.027, 0.04, cedar);
      b.beam([s * 0.31, 0.7, -0.31], [s * 0.329, 0.687, 0.234], 0.082, 0.052, oak);
    }
    for (let j = 0; j < 7; j++) {
      const x = (j - 3) * 0.079;
      b.beam([x, 0.415, -0.221], [x * 1.133, 1.164, -0.34], 0.042, 0.027, j % 2 ? oak : cedar);
    }
    b.board(0, 0.418, 0, 0.676, 0.065, 0.594, cedar);
    b.board(0, 1.111, -0.341, 0.65, 0.087, 0.078, oak);
    b.board(0, 1.168, -0.352, 0.653, 0.018, 0.069, brass);
    b.loft(
      0,
      0.446,
      0,
      [
        [0, 0.3, 0.259],
        [0.032, 0.319, 0.278],
        [0.068, 0.282, 0.245],
        [0.076, 0.177, 0.159],
      ],
      0xaf3540,
      24,
      F.Silk,
    );
    b.loft(
      0,
      0.471,
      0,
      [
        [0, 0.316, 0.276],
        [0.009, 0.319, 0.278],
      ],
      ivory,
      24,
    );
    // A blue knitted shawl left on the backrest.
    b.quad(
      [-0.239, 0.729, -0.237],
      [0.061, 0.744, -0.24],
      [0.058, 1.199, -0.302],
      [-0.249, 1.19, -0.302],
      0x48b7ba,
      F.Silk,
    );
    b.quad(
      [-0.249, 1.19, -0.302],
      [0.058, 1.199, -0.302],
      [0.071, 1.189, -0.411],
      [-0.262, 1.19, -0.42],
      0x82d7c9,
      F.Silk,
    );
    b.quad(
      [-0.257, 0.613, -0.398],
      [0.062, 0.621, -0.397],
      [0.071, 1.189, -0.411],
      [-0.262, 1.19, -0.42],
      0x32959f,
      F.Silk,
    );
    for (let i = 0; i < 9; i++)
      b.tube([-0.231 + i * 0.035, 0.759, -0.226], [-0.24 + i * 0.035, 0.661, -0.207], 0.006, 0.004, ivory, 5);
    for (let i = 0; i < 2; i++) b.board(-0.088, 0.788 + i * 0.031, -0.235, 0.302, 0.014, 0.014, ivory);
  });
  for (const x of [-0.279, 0.279])
    for (const z of [-0.228, 0.228]) {
      p.quayFx.pool(
        -0.77 + x * cos(0.21) + z * sin(0.21),
        0.858,
        -1.55 - x * sin(0.21) + z * cos(0.21),
        0.121,
        0.139,
        0.91,
      );
    }
  p.quayFx.pool(-0.77, 0.864, -1.55, 0.69, 0.45, 0.8);
}

function cask(b: Yard, x: number, y: number, z: number, s: number, cover: boolean) {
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
          [0, 0.318],
          [0.155, 0.352],
          [0.43, 0.377],
          [0.711, 0.36],
          [0.881, 0.31],
        ],
        oak,
        16,
        F.Grain,
      );
      for (let i = 0; i < 14; i++) {
        const a = (TAU * i) / 14;
        b.wire(
          [
            [sin(a) * 0.316, 0, cos(a) * 0.316],
            [sin(a) * 0.375, 0.4, cos(a) * 0.375],
            [sin(a) * 0.317, 0.871, cos(a) * 0.317],
          ],
          0.009,
          cedar,
          4,
        );
      }
      for (const [h, r] of [
        [0.033, 0.352],
        [0.211, 0.375],
        [0.624, 0.381],
        [0.796, 0.347],
      ]) {
        b.loft(
          0,
          h,
          0,
          [
            [0, r],
            [0.05, r],
          ],
          ink,
          16,
          F.Glaze,
        );
      }
      b.loft(
        0,
        0.879,
        0,
        [
          [0, 0.274],
          [0.009, 0.272],
        ],
        cover ? cedar : ink,
        16,
      );
      if (cover)
        for (let j = -2; j < 3; j++)
          b.board(
            0,
            0.887,
            j * 0.103,
            Math.sqrt(0.293 ** 2 - (j * 0.108) ** 2) * 2,
            0.018,
            0.1,
            j % 2 ? oak : 0x7e4232,
          );
    },
    s,
  );
}

function pottery(b: Yard, x: number, y: number, z: number, s: number, color: number) {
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
          [0, 0.104],
          [0.052, 0.141],
          [0.205, 0.194],
          [0.285, 0.179],
          [0.37, 0.088],
          [0.453, 0.079],
          [0.476, 0.112],
          [0.504, 0.103],
          [0.51, 0.077],
        ],
        color,
        15,
        F.Glaze,
      );
      b.loft(
        0,
        0.291,
        0,
        [
          [0, 0.18],
          [0.018, 0.164],
        ],
        ivory,
        15,
        F.Glaze,
      );
      for (const [yy, r] of [
        [0.097, 0.163],
        [0.113, 0.17],
        [0.276, 0.188],
        [0.476, 0.113],
      ])
        b.loft(
          0,
          yy,
          0,
          [
            [0, r],
            [0.008, r + 0.001],
          ],
          brass,
          16,
          F.Glaze,
        );
      // Hand-painted leaf sprays with a different offset on each pot.
      for(let j=0;j<7;j++){
        const a=j*TAU/7+x*.69, y=.168+.024*sin(3*a);
        const at=(u:number,h:number):P=>{
          const r=.196-.161*Math.abs(h-.205);
          return [r*sin(a+u),h,r*cos(a+u)];
        };
        const glaze=color===ivory?0x315975:j%2?0xb99766:0xccbc87;
        b.quad(at(0,y),at(.035,y+.047),at(.18,y+.073),at(.148,y+.026),glaze,F.Glaze);
        b.quad(at(.002,y-.003),at(-.088,y+.009),at(-.128,y+.061),at(-.024,y+.039),glaze,F.Glaze);
        b.oval(at(.021,y-.012),.009,.008,.009,brass,5,F.Glaze);
      }
      b.loft(
        0,
        0.51,
        0,
        [
          [0, 0.077],
          [0.003, 0.069],
        ],
        ink,
        15,
      );
      b.wire(
        [
          [0.072, 0.431, 0],
          [0.19, 0.407, 0],
          [0.209, 0.333, 0],
          [0.165, 0.273, 0],
        ],
        0.017,
        color,
        7,
        F.Glaze,
      );
    },
    s,
  );
}

function mooring(p: Port) {
  const b = p.skyline,
    a = p.detail,
    r = seeded(991);
  const boards = [0xa87556, 0xab7451, 0x905b44, 0xbf865e, 0x86503e, 0xbd8664];
  b.board(0, 0.635, -3.47, 3.61, 0.18, 6.83, cedar);
  b.board(0, 0.633, -6.36, 15.7, 0.19, 3.41, cedar);
  for (let i = 0; i < 16; i++) {
    const z = -0.145 - i * 0.285;
    b.board(
      (r() - 0.5) * 0.053,
      0.787,
      z,
      3.71 + r() * 0.088,
      0.126,
      0.274,
      boards[Math.floor(r() * boards.length)],
    );
    for (const x of [-1.49, -0.73, 0.73, 1.49]) {
      a.loft(
        x,
        0.849,
        z + 0.058,
        [
          [0, 0.017],
          [0.007, 0.014],
        ],
        ink,
        7,
      );
      if (r() > 0.67) {
        a.fill(
          [x, 0.851, z - 0.055],
          [x + 0.012, 0.851, z - 0.048],
          [x + r() * 0.54 - 0.25, 0.851, z - 0.002],
          cedar,
        );
      }
    }
    if (i < 8)
      for (let j = 0; j < 5; j++) {
        const x = (r() - 0.5) * 3.4,
          v = z + (r() - 0.5) * 0.21;
        a.fill(
          [x, 0.852, v],
          [x - 0.15, 0.852, v + 0.007],
          [x + 0.25, 0.852, v + 0.014],
          j % 2 ? 0x784733 : 0xcc9466,
        );
      }
  }
  for (let j = 0; j < 12; j++)
    for (let i = 0; i < 4; i++) {
      b.board(
        (i - 1.5) * 3.934,
        0.786,
        -4.708 - j * 0.287,
        3.919,
        0.128,
        0.275,
        boards[Math.floor(r() * boards.length)],
      );
    }
  for (const s of [-1, 1]) {
    for (const x of [s * 0.98, s * 1.674]) {
      b.beam([x, 0.514, -0.044], [x, 0.514, -6.32], 0.122, 0.26, cedar);
    }
    b.beam([s * 1.586, -0.14, -0.285], [s * 0.78, 0.459, -0.285], 0.151, 0.153, oak);
    for (let i = 0; i < 4; i++) {
      const z = -0.272 - 1.431 * i,
        x = 1.741 * s;
      pylon(x, z, i === 0 ? 1.173 : 1.388);
      if (i > 0) {
        handrail(a,[x,1.267,z],[x,i===1?1.107:1.267,z+1.431],.174,.022);
        if (i === 3) handrail(a,[x,1.094,z],[x,1.094,z+1.431],.159,.017);
      }
    }
    for (const x of [2.014, 4.627, 7.544]) {
      pylon(s * x, -4.793, 1.243);
      b.beam([s * x, 0.28, -4.873], [s * (x - 1.11), 0.65, -4.873], 0.15, 0.18, cedar);
    }
  }
  function pylon(x: number, z: number, h: number) {
    b.loft(
      x,
      0,
      z,
      [
        [-1, 0.161],
        [0.048, 0.153],
        [0.27, 0.136],
        [h - 0.032, 0.128],
        [h, 0.118],
      ],
      cedar,
      11,
      F.Grain,
    );
    b.loft(
      x,
      0,
      z,
      [
        [-0.41, 0.165],
        [0.06, 0.164],
        [0.22, 0.14],
      ],
      0x244141,
      10,
      F.Cut,
    );
    b.loft(
      x,
      h,
      z,
      [
        [-0.103, 0.139],
        [-0.056, 0.139],
      ],
      brass,
      12,
      F.Glaze,
    );
    a.loft(
      x,
      h,
      z,
      [
        [0, 0.12],
        [0.002, 0.073],
      ],
      rope,
      11,
      F.Grain,
    );
    a.loft(
      x,
      0.664,
      z,
      [
        [0, 0.144],
        [0.063, 0.144],
      ],
      ink,
      11,
      F.Glaze,
    );
    if (Math.abs(x)>1.8) for (let i = 0; i < 3; i++)
      a.loft(
        x,
        h,
        z,
        [
          [-0.215 + i * 0.035, 0.142],
          [-0.196 + i * 0.035, 0.15],
          [-0.176 + i * 0.035, 0.137],
        ],
        rope,
        12,
      );
    p.quayFx.pool(x - Math.sign(x) * 0.088, 0.864, z - 0.037, 0.231, 0.263, 0.72);
    if (Math.abs(x)<1.8) {
      const age=seeded(Math.floor(2113+37*x+591*z));
      // Exposed sapwood and green streaks below the knots. The thin, torn
      // fibres are on the outside of the post, not painted onto the deck.
      for(let i=0;i<24;i++){
        const angle=i*TAU/24;
        const lo=.73+.109*age(),hi=.952+(h-1.085)*age();
        const side=(q:number,yy:number):P=>{
          const rr=.14-.009*(yy-.75)+.003*sin(8*q);
          return [x+sin(q)*rr,yy,z+cos(q)*rr];
        };
        a.quad(side(angle,lo),side(angle+.13,lo),side(angle+.109,hi-.022),side(angle+.041,hi),
          [0x888247,0x52633e,0x765834,0xb18858][i%4],F.Satin,.53,.87);
      }
      for(let j=0;j<6;j++){
        const q=age()*TAU;
        const radius=.009+.015*age(),xx=x+.138*sin(q),zz=z+.138*cos(q),yy=.873+age()*.096;
        a.tube([xx,yy,zz],[xx+.015*sin(q),yy+.004,zz+.015*cos(q)],radius,radius*.538,
          j%2?0xaa9d87:0xd5c39d,6,F.Cut);
      }
      for(let j=0;j<3;j++){
        const t=j*TAU/3+.2;
        a.oval([x+sin(t)*.139,h-.079,z+cos(t)*.139],.009,.009,.008,brass,6,F.Glaze);
      }
    }
  }
  // The crew have left the spare line looped over the port rail.
  const coil: P[] = [];
  for (let i = 0; i <= 84; i++) {
    const a = (i * TAU) / 14,
      r = 0.142 + 0.00263 * i;
    coil.push([-1.223 + cos(a)*r + .023*sin(a*.61), .895+.017*sin(a*1.3)+.047*(1-i/84),
      -3.945 + sin(a)*r*.76 + .014*cos(a*1.03)]);
  }
  a.wire(coil,.023,0xd1ac76,6,F.Silk);
  p.quayFx.pool(-1.223,.856,-3.945,.482,.324,.86);
  cable(a, coil[84], [-1.71, 1.135, -3.14], 0.09, 0.022);
  seine(a,dye[p.kind]);
  cask(a, 1.306, .854, -4.215, .821, true);
  cask(a, -3.862, 0.853, -6.978, 0.937, false);
  cask(a, -3.264, 0.853, -7.196, 0.637, true);
  cask(a, 5.524, 0.854, -5.979, 0.703, true);
  const stack: P[] = [];
  for (let j = 0; j < 62; j++)
    stack.push([5.546 + 0.19 * cos(0.437 * j), 1.484 + 0.0025 * j, -5.967 + 0.184 * sin(0.437 * j)]);
  a.wire(stack, 0.019, rope, 5);
  cask(a, 6.318, 0.854, -5.262, 0.941, false);
  cask(a, -6.829, 0.854, -5.141, 1.197, true);
  for (const [x, z] of [
    [1.306, -4.215],
    [6.318, -5.262],
    [-6.829, -5.141],
  ])
    p.quayFx.pool(x, 0.862, z, 0.693, 0.52, 0.8);
  p.quayFx.pool(1.36, 1.594, -4.215, 0.178, 0.161, 0.892);
  pottery(a, 1.36, 1.591, -4.215, .62, p.kind === "reef" ? 0x6b9d9b : accent[p.kind]);
}

function skiff(p: Port) {
  const b = new Yard();
  // The sweep of the strakes follows the keel right through both stems.
  const points: P[][] = [];
  for (const s of [-1, 1]) {
    const rows = [
      [-0.19, 0.057],
      [0.025, 0.317],
      [0.19, 0.491],
      [0.335, 0.548],
      [0.47, 0.552],
      [0.533, 0.579],
      [0.565, 0.539],
      [0.452, 0.498],
      [0.187, 0.407],
      [0.064, 0.291],
    ];
    for (let i = 0; i <= 18; i++) {
      const t = (i - 9) / 9;
      const width = (1 - Math.abs(t) ** 2.15) * (0.991 - 0.121 * t) + 0.021;
      points[i] = rows.map(([h, w]) => [w * width * s, h + t ** 4 * (0.16 + 0.061 * t), t * (1.795 + h * 0.142)]);
      if (i)
        for (let j = 1; j < rows.length; j++) {
          b.quad(
            points[i - 1][j - 1],
            points[i][j - 1],
            points[i][j],
            points[i - 1][j],
            [0, ink, tile, accent[p.kind], dye[p.kind], ivory, brass, cedar, oak, cedar][j],
            F.Grain,
          );
        }
    }
    for (const j of [3, 5, 6])
      b.wire(
        points.map((row) => row[j]),
        0.018,
        j === 3 ? cedar : brass,
        5,
      );
    for (const i of [4, 7, 11, 14]) b.wire([points[i][9], points[i][8], points[i][7]], 0.031, cedar);
  }
  // Closed bailers and a raised, cambered sole. The floor continues right
  // into the stems so a wavelet cannot shine through a gap in the strakes.
  for (let i = -12; i < 12; i++) {
    const at = (u: number, side: number): P => [
      side * (.432 * (1 - Math.abs(u) ** 2.15) * (.991 - .121 * u) + .016),
      .178 + .055 * u * u + .076 * u ** 4,
      1.813 * u,
    ];
    b.quad(at(i/12,-1), at(i/12,1), at((i+1)/12,1), at((i+1)/12,-1), i%3 ? cedar : oak, F.Grain);
    if (i % 3 === 0) b.wire([at(i/12,-1), [0,.177+.13*(i/12)**4,i*1.813/12], at(i/12,1)], .014, oak, 6, F.Grain);
  }
  for (const z of [-0.855, 0, 0.91]) {
    const span = .974 - .21 * Math.abs(z);
    b.board(0, .388, z, span, .044, .196, oak);
    for (const side of [-1,1]) {
      b.beam([side * span * .34,.372,z],[side * span * .461,.207,z],.046,.063,cedar);
      for (const sign of [-1,1]) b.oval([side * span * .437,.411,z+sign*.064],.011,.005,.011,brass,7,F.Glaze);
    }
  }
  for (const z of [-1, 1]) b.tube([0, -0.116, z * 1.706], [0, 0.942, z * 1.898], 0.066, 0.043, oak);
  b.tube([-0.29, 0.447, -1.157], [0.311, 0.48, 1.35], 0.026, 0.028, rope, 8);
  b.beam([0.218, 0.456, 1.007], [0.321, 0.47, 1.534], 0.124, 0.03, oak);
  b.tube([0, .195, -.836], [0, 1.643, -.836], .044, .034, oak, 9,F.Grain);
  b.beam([-.197, 1.569, -.836], [.35, 1.569, -.836], .048, .05, cedar);
  b.tube([.313, 1.569, -.836], [.313, 1.286, -.836], .012, .012, ink);
  lantern(b, .313, 1.159, -.836, .47, light, true);
  for (let i=0;i<5;i++) b.loft(0,1.46+i*.025,-.836,[[0,.049],[.019,.052]],rope,9,F.Grain);
  // Reed basket held down by the loose end of a net over the port thwart.
  for(let i=0;i<16;i++){
    const a=TAU*i/16;
    b.wire([[-.136+.146*sin(a),.41,.91+.149*cos(a)],[-.136+.178*sin(a),.55,.91+.18*cos(a)],
      [-.136+.152*sin(a),.693,.91+.156*cos(a)]],.01,cedar,5);
  }
  for(let j=0;j<13;j++){
    const path:P[]=[];
    for(let i=0;i<=32;i++){
      const a=TAU*i/32;
      const r=.15+.03*sin(j*PI/12)+.009*cos(8*a+j*PI);
      path.push([-.136+r*sin(a),.418+.022*j,.91+r*cos(a)]);
    }
    b.wire(path,j===12?.014:.01,j%3?0xa57955:0xd4af77,4,F.Grain);
  }
  // Hemp cast net gathered over the gunwale. The inner folds collapse
  // into the bottom of the boat, the outer edge hangs in wet scallops.
  const fold:P[]=[[-.108,.192,0],[-.247,.224,.015],[-.368,.311,.021],[-.423,.462,.011],
    [-.491,.589,-.008],[-.573,.538,.018],[-.579,.384,.038],[-.548,.237,.044]];
  function net(i:number,j:number):P {
    const [x,y,z]=fold[j],f=(i+.5*(j%2))/9,t=-.357+.817*f+z;
    return [x*(1-.244*t*t)+.016*cos(f*17+j*.6),
      y+.016*sin(f*8.6+j*.83)+(j>5?.049*cos(11*f):0),t];
  }
  for(let j=1;j<fold.length;j++)for(let i=0;i<10-j%2;i++){
    const pt=net(i,j);
    for(let n=0;n<2;n++){
      const k=i+j%2-n;
      if(k>=0&&k<9+j%2)b.tube(pt,net(k,j-1),.006,.005,0xbba374,4,F.Silk);
    }
    if(i&&j===7)b.tube(net(i-1,j),pt,.011,.011,0xab884d,5,F.Silk);
    if(i%3===1&&j===7)b.oval(pt,.024,.031,.021,0x69644e,6,F.Glaze);
  }
  knotEnds(b);
  afloat(p, p.add(p.near, b, "Staved fishing skiff"));
}

function keepsake(b: Yard, id: number, key: boolean) {
  if (id === 1) {
    const loop: P[] = [];
    for (let j = 0; j <= 24; j++) loop.push([sin((j * TAU) / 24) * 0.162, 0.35 + cos((j * TAU) / 24) * 0.162, 0]);
    b.wire(loop, 0.026, brass, 7, F.Glaze);
    if (key) {
      b.wire(
        [
          [0, 0.21, 0],
          [0, -0.143, 0],
          [0.133, -0.143, 0],
          [0.133, -0.068, 0],
          [0.072, -0.068, 0],
        ],
        0.028,
        ivory,
        8,
        F.Glaze,
      );
      b.oval([0, 0.351, 0], 0.056, 0.056, 0.036, accent.reef, 10, F.Light);
    } else {
      b.oval([0, 0.351, 0], 0.159, 0.159, 0.051, tile, 18, F.Glaze);
      b.fill([-0.013, 0.511, 0.052], [-0.042, 0.351, 0.065], [0.037, 0.351, 0.062], ivory, F.Light);
      b.fill([0.026, 0.195, 0.05], [-0.042, 0.351, 0.065], [0.037, 0.351, 0.062], dye.kiln);
      b.oval([0, 0.351, 0.072], 0.022, 0.022, 0.021, brass, 8, F.Glaze);
    }
  } else if (id === 2) {
    const corners: P[] = [
      [0, 0.58, 0],
      [0.235, 0.36, 0],
      [0, 0.026, 0],
      [-0.235, 0.36, 0],
    ];
    for (let i = 0; i < 4; i++) {
      b.fill(corners[i], corners[(i + 1) % 4], [0, 0.369, 0.055], i % 2 ? ivory : accent.grove, F.Silk);
      b.tube(corners[i], [0, 0.369, 0.058], 0.008, 0.009, brass, 5);
    }
    b.wire(
      [
        [0, 0.026, 0],
        [0.047, -0.028, 0],
        [0, -0.148, 0],
      ],
      0.015,
      accent.grove,
    );
  } else {
    b.loft(
      0,
      0.136,
      0,
      [
        [0, 0.119],
        [0.058, 0.105],
        [0.111, 0.127],
        [0.237, 0.169],
        [0.27, 0.189],
      ],
      dye.kiln,
      16,
      F.Glaze,
    );
    b.loft(
      0,
      0.391,
      0,
      [
        [0, 0.191],
        [0.022, 0.188],
      ],
      brass,
      16,
      F.Glaze,
    );
    b.wire(
      [
        [0.16, 0.35, 0],
        [0.209, 0.395, 0],
        [0.25, 0.333, 0],
        [0.21, 0.259, 0],
        [0.131, 0.228, 0],
      ],
      0.018,
      ivory,
      8,
    );
  }
}

function market(p: Port) {
  const a = p.detail,
    b = p.skyline;
  const tint = dye[p.kind];
  const home = p.kind === "home";
  // A cabinet beneath a hanging scalloped canvas canopy. The left stall belongs
  // to the broker. The turquoise cupboards at right belong to the ferry guild.
  const x = home ? -3.82 : -4.26;
  b.board(x, 1.268, -5.281, 3.194, 0.773, 0.524, cedar);
  b.board(x, 1.694, -5.281, 3.352, 0.079, 0.623, oak);
  b.board(x, 1.58, -4.969, 3.27, 0.049, 0.061, brass, F.Glaze);
  for (let j = -5; j <= 5; j++) a.board(x + j * 0.276, 1.224, -4.996, 0.257, 0.626, 0.034, j % 2 ? tint : tile);
  for (const s of [-1, 1]) {
    for (const z of [-5.141, -7.357]) {
      const h = z === -5.141 ? 3.754 : 4.587;
      // A bracket from behind the smith carries the front corner without a
      // post across her face when looking up from the end of the gangway.
      const cantilever = home && s === 1 && z === -5.141;
      const foot = cantilever ? -6.534 : z;
      b.tube([x + s * 1.833, .851, foot], [x + s * 1.833, h, foot], .083, .059, cedar, 9, F.Grain);
      if (cantilever) {
        b.beam([x+1.833,3.443,foot],[x+1.833,3.443,z],.123,.135,oak);
        b.beam([x+1.833,2.415,foot],[x+1.833,3.44,z],.086,.11,oak);
        b.tube([x+1.833,3.402,z],[x+1.833,h,z],.066,.058,cedar,9,F.Grain);
      }
      b.loft(
        x + s * 1.833,
        h,
        z,
        [
          [-0.249, 0.086],
          [-0.181, 0.094],
          [0, 0.077],
          [0.105, 0.019],
        ],
        brass,
        9,
        F.Glaze,
      );
    }
    a.beam([x + s * 1.833, 2.776, -5.141], [x + s * 1.149, 3.371, -5.141], 0.087, 0.069, oak);
  }
  b.board(x, 3.439, -5.141, 4.129, 0.086, 0.074, cedar);
  canopy(p,x);
  for (const s of [-1, 1]) {
    const lx = x + s * 1.593;
    pendant(p, lx, 3.403, -4.876, 2.891, .727);
  }
  p.quayFx.pool(x, 0.861, -5.38, 2.121, 1.094, 0.69);
  const colors = [ivory, tile, accent[p.kind], 0xc6432f, 0x4ca3aa];
  for (let i = 0; i < 4; i++) {
    p.quayFx.pool(x - 1.451 + i * 0.261, 1.74, -5.251 + (i % 2) * 0.158, 0.209, 0.154, 0.88);
    pottery(a, x - 1.451 + i * 0.261, 1.738, -5.251 + (i % 2) * 0.158, 0.582 + 0.227 * (i % 2), colors[i]);
  }
  if (!home && p.kind !== "kiln") {
    for (const [offset, scale, color] of [[-.196,.516,tile],[.219,.898,ivory],[.679,.625,0xc49561],
      [1.117,.732,accent[p.kind]],[1.423,.438,tile]]) {
      const z = -5.34 + .17 * sin(7 * offset);
      p.quayFx.pool(x+offset,1.739,z,.228,.16,.93);
      pottery(a,x+offset,1.735,z,scale,color);
    }
  }
  if (home) {
    // Bought keepsakes hang from brass hooks. Returned ones put up a family pennant.
    for (const bit of [1, 2, 4]) {
      const j = Math.log2(bit),
        xx = x - 0.806 + j * 0.828;
      const family = (["reef", "grove", "kiln"] as const)[j];
      a.wire(
        [
          [xx, 3.414, -5.138],
          [xx, 3.052, -5.071],
          [xx + 0.074, 3.08, -5.057],
        ],
        0.016,
        brass,
      );
      for (const key of bit === 1 ? [false, true] : [false]) {
        const display = new Yard();
        keepsake(display, bit, key);
        const token = p.add(p.near, display, "Broker's stock");
        token.position.set(xx, 2.439, -5.071);
        p.ticks.push((t, state) => {
          token.visible = (state.sold & bit) !== 0 && (bit !== 1 || key === !!state.key);
          token.rotation.y = 0.165 + 0.14 * sin(t * 2 + j);
        });
      }
      const banner = new Yard();
      silk(banner, [xx - 0.298, 3.093, -5.089], [xx + 0.298, 3.093, -5.089], 0.975, accent[family], 0.61, 0.35);
      const flag = p.add(p.near, banner, "Family colours");
      p.ticks.push((_, state) => {
        flag.visible = (state.returned & bit) !== 0;
      });
    }
    // The empty sword cradle collects payment and a roll of fine whetstones.
    const ledger = new Yard();
    for (let j=0;j<3;j++) {
      const xx = -3.014 + .104*j;
      for (let i=0;i<3+j;i++) ledger.loft(xx,1.74 + .013*i,-5.344,
        [[0,.042],[.005,.043],[.012,.041]],brass,12,F.Glaze);
    }
    ledger.board(-3.376,1.764,-5.321,.31,.049,.17,0xb38055,F.Silk);
    for (let i=0;i<3;i++) ledger.board(-3.471+i*.091,1.814,-5.308,.074,.045,.169,
      i%2 ? 0x67636a : 0x87878d,F.Cut);
    const payment=p.add(p.near,ledger,"Whetstones and payment");
    p.ticks.push((_,state)=>{payment.visible=!!state.blade;});
    const bell = new Yard();
    bell.board(0, 0, 0, 1.777, 0.121, 0.092, cedar);
    for (let i = -2; i <= 2; i++)
      lantern(bell, i * 0.348, -0.251 - 0.121 * cos(i), 0, 0.549, i % 2 ? accent.home : ivory);
    const choir = p.add(p.near, bell, "Choir lamps");
    choir.position.set(3.572, 3.297, -5.706);
    p.ticks.push((_, state) => {
      choir.visible = state.ending === "choir";
    });
  } else {
    const goods = new Yard();
    for (let i = 0; i < 3; i++) {
      const xx = x - 0.877 + i * 0.86;
      if (p.kind === "grove") {
        silk(
          goods,
          [xx - 0.301, 3.369, -5.093],
          [xx + 0.301, 3.369, -5.093],
          0.97 + 0.284 * cos(i),
          i % 2 ? 0xd34d52 : accent.grove,
          0.912,
          0.31,
        );
      } else if (p.kind === "kiln") {
        pottery(goods, xx + 0.381, 1.738, -5.26, 1.056 + 0.36 * sin(i * 2), i % 2 ? tile : 0xffb45e);
      } else {
        goods.tube([xx, 3.42, -5.164], [xx, 2.897, -5.126], 0.012, 0.012, brass, 6);
        goods.loft(
          xx,
          2.577,
          -5.126,
          [
            [-0.238, 0.018],
            [0.051, 0.146],
            [0.254, 0.086],
            [0.343, 0.031],
          ],
          i % 2 ? ivory : accent.reef,
          7,
          F.Glaze,
        );
      }
    }
    p.add(p.near, goods, "Workshop");
  }
  // A stand of racks and nets, below the east stairs.
  for (const s of [-1, 1]) {
    b.tube([3.57 + s * 1.28, 0.89, -5.711], [3.57 + s * 1.28, 3.553, -5.711], 0.082, 0.062, cedar, 9);
    a.beam([3.57 + s * 1.28, 2.845, -5.711], [3.57 + s * 1.743, 3.324, -5.711], 0.076, 0.073, oak);
  }
  b.board(3.57, 3.324, -5.711, 3.663, 0.117, 0.103, cedar);
  if (p.kind === "grove") {
    for (let j = 0; j < 4; j++)
      silk(
        b,
        [2.413 + j * 0.603, 3.322, -5.689],
        [2.993 + j * 0.603, 3.322, -5.689],
        1.81 - 0.3 * cos(j * 2),
        j % 2 ? ivory : dye.grove,
        1,
        0.87,
      );
  } else {
    dryingRack(p);
  }
}

function lampLine(p: Port) {
  const b = p.skyline;
  for (const s of [-1, 1]) {
    const x = s * 1.893,
      z = -1.566;
    // The starboard light is on a forward knee. Leave a gap between the
    // trader's raised palm and its support all the way round the landing.
    const forward=s>0 && p.kind!=="home";
    const foot:P=forward?[1.805,1.278,-1.322]:[s*1.741,1.278,-1.71];
    const top=forward?-1.201:z;
    b.tube(foot,[x,4.218,top],.068,.044,oak,10,F.Grain);
    if(forward){
      b.beam([1.741,1.342,-1.709],foot,.132,.138,cedar);
      b.beam([1.753,.898,-1.683],foot,.085,.092,oak);
      b.beam([x,3.787,top],[x,3.787,z-.067],.094,.109,cedar);
      b.beam([x,4.081,top],[x,4.081,z],.069,.072,cedar);
      b.loft(foot[0],foot[1],foot[2],[[0,.091],[.064,.089],[.076,.072]],brass,9,F.Glaze);
      b.loft(foot[0]+.014,1.666,foot[2]+.017,[[0,.075],[.037,.076]],ink,9,F.Glaze);
    }
    b.loft(
      x,
      4.111,
      top,
      [
        [-0.075, 0.096],
        [0.021, 0.093],
        [0.154, 0.061],
        [0.219, 0.009],
      ],
      brass,
      12,
      F.Glaze,
    );
    b.beam([x-s*.044, 3.26, top-.045], [x + s * 0.448, 3.792, z], 0.069, 0.072, cedar);
    b.board(x + s * 0.21, 3.788, z, 0.768, 0.058, 0.064, ink);
    pendant(p, x + s*.49, 3.783, z, 3.177, .824);
    p.quayFx.pool(x * 0.91, 0.871, z, 0.68, 0.721, 0.23, light);
    if (s === 1 || p.kind === "grove") {
      b.beam([x,3.652,z],[x-s*.405,3.652,z-.152],.047,.051,brass);
      b.shade=.32;
      silk(b,[x-s*.379,3.651,z-.147],[x-s*.131,3.651,z-.049],.822,dye[p.kind],.736,.187);
      b.shade=1;
    }
  }
  const from: P = [-1.891, 4.081, -1.566],
    to: P = [1.891, 4.081, -1.566];
  cable(b, from, to, 0.188, 0.017, rope);
  if (p.kind === "home") {
    for (let i = 0; i < 8; i++) {
      const t = (i + 1) / 9;
      silk(
        p.detail,
        line(from, to, 0.188, t - 0.042),
        line(from, to, 0.188, t + 0.042),
        0.316 + 0.084 * cos(i),
        i % 2 ? dye.home : tile,
        0.089,
        0.37,
      );
    }
  } else {
    for (let i = 0; i < 3; i++) {
      const [x, y, z] = line(from, to, 0.188, (i + 1) * 0.25);
      b.tube([x, y, z], [x, y - 0.209, z], 0.017, 0.014, brass, 7);
      for (const on of [true, false]) {
        const q = new Yard();
        lantern(q, 0, 0, 0, 0.874, on ? accent[p.kind] : 0x121b34, true);
        const m = p.add(p.near, q, "Signal " + (i + 1));
        if (on) {
          const fx = new TideLight(p.palette.clock);
          fx.glow(0, 0, 0.124, 2.103, accent[p.kind]);
          fx.hang(m);
        }
        m.position.set(x, y - .447, z);
        p.ticks.push((t, state) => {
          m.visible = on === !!((state.lamps ?? (state.lit ? 7 : 0)) & (1 << i));
          m.rotation.z = state.reduced ? 0 : .034 * sin(t * 1.67 + i*.28);
          m.position.x = x + .253 * sin(m.rotation.z);
        });
      }
    }
  }
  festoon(p, [-7.548, 5.181, -7.32], [7.149, 6.198, -7.673], 1.633, accent[p.kind], 14, true);
}

export function landing(port: Port) {
  mooring(port);
  boardRain(port);
  skiff(port);
  lampLine(port);
  market(port);
  if (port.kind === "home") chair(port);
  cast({
    kind: port.kind,
    costume: port.costume,
    parent: port.near,
    material: port.material,
    light: port.quayFx,
    ticks: port.ticks,
  });
}
