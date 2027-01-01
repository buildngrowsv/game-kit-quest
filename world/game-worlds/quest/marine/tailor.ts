import { clamp, cubic, curve, Loft, mix, plus, sample, shade, tau, type Point } from "./loft";

const red = 0xb14b45, crimson = 0x542625, umber = 0x744031, flax = 0xd8b988, bronze = 0xc08e53;
const sides = [-1, 1];
const dusk = 0x2b2021, walnut = 0x462a22;
type Measure = [...Point, number, number];
type Cut = (u: number, v: number, allowance?: number) => Point;

/** An oval section measured at each tailor's station, with the seam down the back. */
function pattern(rows: Measure[], pleat?: (s: number, a: number) => number): Cut {
  return (s, v, allowance = 0) => {
    const a = v * tau, f = allowance + (pleat?.(s, a) ?? 0);
    return [cubic(rows, s, 0) + Math.sin(a) * (cubic(rows, s, 3) + f),
      cubic(rows, s, 1), cubic(rows, s, 2) + Math.cos(a) * (cubic(rows, s, 4) + f)];
  };
}

function backstitch(g: Loft, path: (s: number) => Point, n: number, width = .00148, color = flax) {
  for (let j = 0; j < n; j++) g.line([path(j / n), path((j + .601) / n)], width, color, 4);
}

function buckle(g: Loft, [x, y, z]: Point, w: number, h: number, slope: number, tint = bronze) {
  const at = (u: number, v: number): Point => [x + Math.cos(slope) * u - Math.sin(slope) * v,
    y + Math.sin(slope) * u + Math.cos(slope) * v, z];
  g.line([at(-w, h * .831), at(-w * .876, h), at(w * .843, h), at(w, h * .842),
    at(w, -h * .854), at(w * .824, -h), at(-w * .849, -h), at(-w, -h * .85), at(-w, h * .831)], .0034, tint);
  g.line([at(-w, 0), at(w, 0)], .0027, tint);
  g.line([at(.001, 0), at(.001, h + .002)], .0022, tint);
}

export function coat(cloth: Loft, hide: Loft, metal: Loft, spine: number, hem: number) {
  const draft: Measure[] = [
    [-.451, .558, 1.429, .222, .186], [-.448, .639, 1.438, .233, .179],
    [-.443, .746, 1.418, .227, .168], [-.434, .819, 1.388, .192, .153],
    [-.43, .884, 1.367, .165, .126], [-.422, .944, 1.355, .161, .129],
    [-.414, 1.05, 1.317, .184, .147], [-.403, 1.157, 1.288, .211, .148],
    [-.397, 1.202, 1.276, .179, .128], [-.397, 1.235, 1.271, .097, .087],
  ];
  // The coat flares below the belt. Above it, compression produces transverse
  // wrinkles that slope into the two vertical lines of tension in the back.
  const pleat = (u: number, a: number) => {
    const weight = clamp((.487 - u) * 8);
    const fall = .017 * Math.cos(a * 10 + u * 2.3) + .008 * Math.sin(a * 19 - u * 5.33) - .013 * Math.cos(a * 7);
    const pinch = .009 * Math.sin(73 * u + 3 * Math.sin(3 * a)) * Math.exp(-((u - .561) ** 2) * 46);
    const crease = Math.sin(12 * a + 3.17 * Math.sin(6 * u + a * 2));
    return weight * fall + pinch + .005 * crease + .004 * Math.sin(19 * a - 18 * u);
  };
  const body = pattern(draft, pleat);
  const panel: Cut = (u, v, allowance) => {
    const p = body(u, v, allowance);
    p[1] += (.019 * Math.cos(8 * tau * v) - .052 * Math.cos(tau * v)) * clamp(1 - u * 5);
    return p;
  };
  cloth.skin = metal.skin = (_, __, p) => [spine, hem, (.839 - p[1]) * 3.81];
  cloth.surface(39, 72, (u, v) => panel(u, v),
    (u, v) => shade(crimson, red, .734 + pleat(u, v * tau) * 18 - .263 * Math.cos(13.12 * u + v * 8)),
    (u, v) => [v * 1.25, u * .82], true);
  for (const v of [0, .158, .842, .494, .512]) {
    cloth.line(sample(28, s => panel(s * .916, v, .002)), .0037, crimson, 5);
    backstitch(metal, s => panel(.012 + s * .846, v + .005, .003), 19, .00114, 0xba7652);
  }
  cloth.line(sample(56, s => panel(.021, s, .003)), .006, 0x63201e);
  // Sewn storm flap and two inverted box pleats on the back of the coat.
  for (const side of sides) {
    const v = .113 * side;
    const slash = (u: number, s: number) => panel(.027 + .285 * u, v + side * .031 * s * (1 - u), .009 + .017 * (1 - u) * Math.sin(s*Math.PI));
    cloth.surface(13, 5, slash, (u, s) => shade(0x561c24, 0xbd4234, .33 + .462*s + .164*Math.cos(11*u)));
    cloth.line(sample(11, u => slash(u, 1)), .004, 0xf87955);
    backstitch(metal, u => slash(u, .883), 11, .0013, 0xdeae72);
  }
  cloth.skin = metal.skin = spine;
  for (let j = 0; j < 6; j++) metal.bead(panel(.5 + j * .065, .502, .007), .007, .007, .005, bronze, 7, 4);

  // Belt and harness are cut to clear the outermost folds, not cylinders.
  const belt = (u: number, v: number, a = 0): Point => {
    const phi = v * tau;
    return [-.433 + (.193 + a) * Math.sin(phi), .861 + u * .049 + .01 * Math.sin(phi - 1.08),
      1.373 + (.156 + a) * Math.cos(phi)];
  };
  hide.surface(6, 44, (u, v) => belt(u, v), (u) => u === 0 || u === 1 ? 0xd59b65 : umber, (u, v) => [v * 2, u * .131], true);
  for (const e of [.077, .932]) backstitch(metal, t => belt(e, t, .001), 58, .0012, 0xc29b72);
  for (let j = 0; j < 12; j++) metal.bead(belt(.5, j / 12, .002), .005, .005, .004, bronze, 7, 4);
  buckle(metal, belt(.491, .518, .006), .034, .028, .049);
  for (let j = 0; j < 5; j++) {
    const v = .096 + j / 5;
    hide.surface(5, 2, (u, w) => belt(-.181 + u * 1.419, v + w * .023, .004 + .003 * Math.sin(u * Math.PI)), 0x865538);
  }
  const strap: Measure[] = [
    [-.632, .728, 1.529, .033, .006], [-.587, .817, 1.553, .034, .006],
    [-.508, .925, 1.528, .031, .004], [-.422, 1.025, 1.498, .029, .004],
    [-.364, 1.116, 1.457, .029, .004], [-.303, 1.197, 1.411, .031, .005],
    [-.259, 1.228, 1.327, .031, .007], [-.262, 1.205, 1.207, .031, .003],
    [-.345, 1.111, 1.129, .031, .003], [-.454, .966, 1.195, .031, .003],
    [-.559, .869, 1.251, .031, .003], [-.613, .822, 1.376, .021, .004],
  ];
  function band(t: number, v: number): Point {
    const w = (v * 2 - 1) * cubic(strap, t, 3);
    return [cubic(strap, t, 0) + w, cubic(strap, t, 1) - .562 * w,
      cubic(strap, t, 2) + Math.sin(v * Math.PI) * cubic(strap, t, 4)];
  }
  hide.surface(53, 6, band, 0xb7866a, (u, v) => [u * 2.3, v * .134]);
  for (const side of [.045, .955]) {
    hide.line(sample(45, t => band(t, side)), .0036, umber, 5);
    backstitch(metal, t => band(t, .01 + .974 * side), 67, .00149, 0xb88b56);
  }
  buckle(metal, [-.415, 1.037, 1.505], .041, .029, -.597, 0xe7ba7a);
  metal.bead([-.412, 1.038, 1.514], .007, .007, .005, 0xe7ba7a, 7);
  // The sealed letter pouch at the port hip has its own gusset, facing and clasp.
  const bag = pattern([[-.64, .596, 1.527, .047, .024], [-.639, .621, 1.538, .079, .052],
    [-.621, .727, 1.552, .084, .049], [-.611, .791, 1.546, .067, .044], [-.611, .81, 1.54, .043, .024]]);
  hide.surface(13, 22, (t, v) => bag(t, v), 0x935f43);
  hide.surface(9, 12, (t, v) => bag(.463 + t * .413 - .095 * Math.sin(v * Math.PI), (v - .5) * .46, .006), 0xbe7c54);
  hide.line(sample(17, v => bag(.463 - .095 * Math.sin(v * Math.PI), (v - .5) * .46, .007)), .003, walnut);
  hide.sweep([[-.636, .65, 1.599, .011, .003], [-.622, .736, 1.611, .015, .004],
    [-.614, .792, 1.589, .015, .003]], 0x784734, 7, 3, [0, 0, 1]);
  buckle(metal, [-.628, .687, 1.615], .017, .02, -.138);
  metal.bead([-.637, .659, 1.605], .005, .005, .003, bronze);
  for (const s of sides) {
    hide.line(sample(12, t => bag(t * .831, .182 * s, .003)), .005, 0x573722, 5);
    const x = -.441 + s * .137;
    hide.sweep([[x, .765, 1.588, .005], [x, .823, 1.544, .012, .005], [x, .914, 1.469, .012, .004]], 0x834c36, 7);
    metal.ring([x, .805, 1.558], .013, .021, .0033, bronze, "xy", 12);
  }
}

/** Hood drawn down behind the neck. Four cloth layers gather at the collar,
 * a bias-cut facing turns out at the edge, and the heavy back hangs free. */
export function droppedHood(cloth: Loft, metal: Loft) {
  function drape(u: number, v: number, lift = 0): Point {
    const a = (v - .5) * tau;
    const back = .5 + .5 * Math.cos(a);
    const wide = Math.sin(a) * (.114 + .091 * u + .012 * Math.sin(17 * u + Math.cos(a) * 3));
    const hem = Math.pow(Math.max(0, Math.cos(a)), 2);
    const radius = .106 + (.043 + .134 * back) * u + .008 * Math.cos(8 * a + 8 * u);
    const dip = .052 * Math.sin(u * Math.PI) + .018 * Math.sin(a * 3 + u * 7);
    return [-.404 + wide, 1.292 - u * (.075 + .103 * hem) + .034 * Math.cos(a) - dip + lift,
      1.26 + Math.cos(a) * (radius + .016 * Math.sin(14 * u + 2 * a)) + .069 * u * back];
  }
  cloth.surface(23, 51, (u, v) => drape(u, v), (u, v) => shade(0x631a1c, 0xd44333,
    .69 + .31 * Math.cos(u * 14 + 4.3 * Math.cos(v * tau))), (u, v) => [u * .57, v], true);
  for (const q of [.038, .697, .963]) {
    cloth.line(sample(48, t => drape(q, t)), q === .038 ? .013 : .006, q > .9 ? 0x792523 : 0xd64c39, 5);
  }
  backstitch(metal, v => drape(.916, v, .004), 55, .00176, 0xd59360);
  // A narrow woven lining can be seen just inside the turned edge.
  cloth.surface(5, 43, (u, v) => drape(.021 + u * .106, v, .005), 0xcf7d49);
}

export function boots(cloth: Loft, hide: Loft, metal: Loft) {
  for (const s of sides) {
    const x = -.388 + .111 * s, knee = x + .045 * s;
    cloth.sweep([[x, .699, 1.489, .078], [x, .715, 1.36, .111, .116], [x, .698, 1.186, .102, .099],
      [knee, .665, 1.072, .096, .102], [knee, .598, 1.035, .088], [knee, .495, 1.032, .063]], 0x3c454b, 13, 3);
    hide.sweep([[knee, .554, 1.034, .074], [knee, .528, 1.026, .081], [knee, .489, 1.032, .066],
      [knee, .436, 1.057, .064], [knee, .413, 1.063, .067], [knee, .367, 1.033, .078],
      [knee + .01 * s, .36, .926, .082, .053], [knee + .021 * s, .357, .853, .071, .047],
      [knee + .025 * s, .353, .803, 0]], 0x644439, 13, 3);
    // Turned welt and heel sit flush on the cambered floorboards. Give each
    // toe a distinct inside edge so the paired boots plant in a wide stance.
    const sole = (u: number, v: number): Point => {
      const a = tau * v;
      const front = .5 + .5 * Math.cos(a);
      const x = knee + .02 * s * front + Math.sin(a) * (.068 + .03*front - .014*Math.sin(front*tau));
      const z = .954 - .144*Math.cos(a) + .01 * s * Math.sin(2*a);
      return [x, .303 - .025*(x/.932)**2 + .038*u, z];
    };
    hide.surface(4, 26, sole, (u, v) => shade(dusk, 0x956143, .36*u + .144*Math.cos(tau*11*v)), undefined, true);
    hide.line(sample(26, v => sole(.89, v)), .005, 0xb37c4e);
    for (let i=0;i<4;i++) {
      const y=.396 + .026*i;
      hide.line(curve([knee-.044, y, .991], [knee+.04, y+.019, .996], [0,.002,-.026], 6), .004, 0xad906a, 4);
    }
    hide.ring([knee, .522, 1.031], .079, .084, .011, 0x996137, "xz", 15);
    metal.bead([knee + .081 * s, .527, 1.032], .008, .014, .017, bronze);
  }
}

// Bind-space anatomy shared by the glove model and both elbow constraints.
export const reach: Point = [.101, 1.067, 1.146];
export const brace: Point = [-.725, .85, 1.076];
export const crook: Point = [-.735, 1.023, 1.34];
export const hinge: Point = [.014, 1.027, 1.297];

export function sleeves(cloth: Loft, hide: Loft, metal: Loft, joints: number[]) {
  const [body, elbow, other, tiller] = joints;
  for (const s of sides) {
    const working = s > 0;
    const shoulder: Point = working ? [-.244, 1.166, 1.291] : [-.564, 1.161, 1.278];
    const elbowAt = working ? hinge : crook;
    const hand = working ? reach : brace;
    const anchor = working ? elbow : other, palm = working ? tiller : 0;
    const fold = working ? 0 : .97;
    // Rings of compressed material at an angled joint, with a distinct ribbed storm cuff.
    const silhouette = (u: number) => .092 - .039 * u ** 2 + .009 * Math.sin(8.2 * u + fold);
    const tension = (u: number, a: number) => {
      const bunch = Math.exp(-((u - .584) ** 2) * 12);
      return (.0067 + .004 * bunch) * Math.sin(39 * u + fold + 2.85 * Math.sin(a + 7 * u)) +
        .0051 * Math.cos(56 * u - fold + 3.14 * Math.cos(2 * a + 6 * u)) * bunch +
        .004 * Math.sin(5 * a + 9 * u);
    };
    const start = plus(shoulder, [s * -.025, -.002, .035]);
    const centres = sample(24, t => {
      const p = t < .5 ? mix(start, elbowAt, t * 2) : mix(elbowAt, hand, 2 * t - 1);
      return plus(p, [s * .012 * Math.sin(t * tau), .025 * Math.sin(t * tau), .026 * Math.sin(t * Math.PI)]);
    });
    cloth.skin = u => u < .5 ? [body, anchor, u * 2] : [anchor, palm, 2 * u - 1];
    cloth.sweep(centres.map((p, i) => [...p, silhouette(i / 24), silhouette(i / 24) * 1.026]),
      (u, v) => shade(crimson, red, .814 + 16 * tension(u, v * tau) + .138 * Math.cos(v * 35 + 6 * u)),
      24, 2, undefined, tension);
    // Match the cuff's weights to the forearm. A rigid wrist cuff used to
    // slide inside the red sleeve when the elbow straightened to starboard.
    cloth.skin = u => [anchor, palm, (8 + u*4) / 12];
    cloth.sweep([[...centres[20], .082], [...centres[21], .084], [...centres[22], .079],
      [...centres[23], .067], [...hand, .061]],
      (u, v) => shade(0x141921, 0x4d5662, .41 + .26 * Math.sin(v * 97) + .182 * u), 25, 2,
      undefined, (t,a)=> .0028*Math.sin(26*tau*t) + .0024*Math.cos(15*a));
    hide.skin = u => [anchor, palm, (7.7 + u*.81)/12];
    hide.line([mix(centres[19], centres[20], .7), mix(centres[20], centres[21], .51)], .085, 0x975943, 18);
    metal.skin = () => [anchor,palm,.702];
    metal.bead(plus(centres[20], [.016 * s, .048, .068]), .009, .009, .007, bronze);
    hide.skin = metal.skin = cloth.skin = palm;
    if (working) {
      hide.sweep([[.092, 1.067, 1.168, .047], [.126, 1.061, 1.134, .045],
        [.155, 1.046, 1.109, .036], [.165, 1.036, 1.094, .012]], 0x4c3541, 11, 3);
      for (let j = 0; j < 4; j++) {
        const z = 1.085 + .022 * j;
        const x = .164 - .004 * Math.abs(1.5 - j);
        metal.sweep([[x - .023, 1.079, z, .012], [x + .007, 1.067, z, .012],
          [x + .013, 1.041, z, .011], [x + .002, 1.015, z, .009], [x - .016, 1.007, z, .002]], 0xd39770, 7, 2);
      }
      metal.sweep([[.11, 1.052, 1.127, .015], [.092, 1.04, 1.103, .015], [.098, 1.022, 1.081, .012], [.113, 1.014, 1.075, .003]], 0xae6846);
    } else {
      hide.sweep([[...brace,.047], [-.745,.829,1.055,.045], [-.765,.8,1.04,.039]], 0x61372f, 10);
      for (let j = 0; j < 4; j++) {
        const z = 1.013 + j * .022;
        metal.sweep([[-.754,.818,z,.011], [-.787,.801,z,.012], [-.797,.778,z,.011],
          [-.791,.752+.003*j,z,.008],[-.777,.745,z,.002]], 0xb67754, 7, 2);
      }
      metal.line(curve([-.741,.816,1.038], [-.712,.759,1.004], [.018,0,-.026],6), .012, 0xc38465);
    }
  }
}
