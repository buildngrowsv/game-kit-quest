import { clamp, cubic, curve, lerp, plus, sample, shade, tau, type Point } from "./loft";
import { gold, ink, sides, type SpiritBody } from "./anatomy";

export function ironCrab(g: SpiritBody) {
  const { hide, light } = g;
  const coral = 0xe07548, red = 0xac3328, rust = 0x84322b, armour = 0x422c32;
  // The iron shell is ribbed like a foundry bell, with two lifted outer spines.
  function shell(t: number, v: number): Point {
    const a = v * tau, lobe = Math.sin(t * Math.PI) ** .51;
    const rim = lobe * (1 + .133 * Math.sin(9 * a) ** 8 * Math.sin(t * Math.PI) ** 5) + .016*lobe*Math.sin(28*a+9*t);
    return [Math.cos(a) * rim * 1.219, lerp(-.521, .829, t) + .219 * Math.sin(3 * a) ** 4 * lobe + .026*Math.sin(a*19+t*13)*lobe,
      Math.sin(a) * rim * .913 - .092];
  }
  hide.surface(24, 72, shell, (t, v) => shade(armour, coral,
    .18 + .68 * t - .206 * Math.sin(v * tau * 9) ** 4 + .16 * Math.sin(17 * t + v * 6)), undefined, true);
  for (const h of [.284, .316, .767]) {
    (h === .316 ? light : hide).line(sample(78, t => shell(h, t)), h === .316 ? .022 : .04, h === .316 ? 0xffe3cc : gold);
  }
  // Growth plates bend around the gills. A radial lip carries scuffed spikes
  // with chipped shoulders and points which rake toward the rear.
  for (let i=0;i<18;i++) {
    const seed = (i+.39)/18, origin = shell(.675,seed);
    if (origin[2]>.43) continue;
    const tall = .24+.147*Math.sin(2.63*i)**2;
    const tip = plus(origin,[.214*origin[0],tall,-.129+.123*origin[2]]);
    hide.sweep([[...plus(origin,[-.142*origin[0],-.069,0]),.161,.133],[...origin,.119,.094],
      [...plus(origin,[.131*origin[0],.113,-.024]),.061,.07],[...tip,.002]],
      t => shade(0x511f20,0xf5c18f,t**1.9),8,3);
    hide.line(sample(11,t=>shell(.416+t*.369,seed+.041*t*t)),.016,0x8b412b,5);
  }
  for (const s of sides) {
    for (let j = 0; j < 4; j++) {
      const z = .375 - j * .39, out = 1.693 + .13 * Math.sin(j);
      const knee: Point = [s * out, .28 + j * .037, z * 1.42];
      const foot: Point = [s * (out + .429), -.483, z * 2.126];
      const shoulder = g.hinge("walking leg", [.692 * s, -.083, z], (bone, { time, shell, hurt }) => {
        bone.rotation.z = s * (.082 * Math.sin(time * 3.78 - j * 1.43 + s) - .206 * shell + .121 * hurt);
        bone.rotation.y = s * .11 * Math.cos(time * 3.78 - j * 1.43 + s);
      });
      const tibia = g.hinge("walking claw", knee, (bone, { time, surge }) => {
        bone.rotation.z = -.164 * s * Math.sin(time * 3.78 - j * 1.43 + s + .5) + .183 * s * surge;
      }, shoulder);
      g.weight(shoulder);
      hide.sweep([[.66 * s, -.091, z, .14], [1.121 * s, -.006, z, .191, .197], [...knee, .106]], armorEdge, 9, 3);
      hide.sweep([[s*(out-.212),.192,z*1.249,.125], [...knee,.164,.134],
        [s*(out+.141),.284,z*1.559,.104], [s*(out+.238),.307,z*1.629,.009]],
        (t,v) => shade(armour, rust,.382+t*.314+.186*Math.cos(v*17)),9,3);
      light.bead(plus(knee, [s * .132, 0, .041]), .057, .051, .058, 0xf5d1cc);
      g.weight(tibia);
      hide.sweep([[...knee, .129], [s * (out + .187), .148, z * 1.66, .151],
        [...foot, .077], [s * (out + .391), -.711, z * 2.166, .062],
        [s * (out + .183), -1.55, z * 2.36, .002]], t => t < .5 ? red : t < .623 ? gold : armour, 9, 3);
      g.runoff.push({bone:tibia,nozzle:foot});
      g.runoff.push({bone:tibia,nozzle:plus(foot,[0,-.217,.046])});
      for (let k=0;k<4;k++) {
        const base = plus(foot,[s*(-.068*k),.103+k*.126,-.067*k*z]);
        hide.sweep([[...base,.058],[...plus(base,[s*.13,.014,0]),.032],
          [...plus(base,[s*.195,.046,-.034]),.002]],k===2?0xc18156:rust,6);
      }
    }
    // The outer claw rolls across the face for Shell. The opposing finger closes independently.
    const arm = g.hinge("claw arm", [.759 * s, -.051, .652], (bone, { time, shell, flash, strike, surge }) => {
      bone.rotation.z = s * (.137 * Math.sin(time * 2.286 + s * .31) + .14 * flash - .206 * surge + .319 * shell);
      bone.rotation.y = s * (-.737 * shell - .29 * strike + .107 * surge);
      bone.rotation.x = -.245 * strike;
    });
    const fist = g.hinge("pincer wrist", [1.713 * s, .233, 1.159], (bone, { time, shell, strike }) => {
      bone.rotation.z = s * (.093 * Math.sin(time * 2.497 + s) + .937 * shell - .432 * strike);
      bone.rotation.x = .167 * Math.cos(time * 3.18) + .67 * strike;
      bone.rotation.y = -.418 * shell * s;
    }, arm);
    const finger = g.hinge("thumb", [s * 1.94, 1.004, 1.237], (bone, { time, shell, flash, strike }) => {
      bone.rotation.z = s * (.217 * Math.sin(time * 3.168) + .211 * flash - .274 * shell - .427 * strike);
    }, fist);
    g.weight(arm);
    hide.sweep([[.663 * s, -.171, .431, .173], [1.214 * s, -.211, .869, .254], [1.511 * s, .016, 1.064, .186],
      [1.826 * s, .332, 1.146, .211]], armorEdge, 13, 3);
    hide.bead([1.724 * s, .236, 1.157], .236, .225, .246, armour,12,7);
    light.ring([s * 1.731, .244, 1.265], .194, .204, .032, 0xffedc9);
    g.weight(fist);
    hide.sweep([[1.664 * s, .217, 1.176, .119], [1.99 * s, .556, 1.166, .417, .298],
      [2.182 * s, .934, 1.2, .483, .315], [2.334 * s, 1.28, 1.233, .332, .243],
      [2.409 * s, 1.56, 1.213, .199, .144], [2.439 * s, 1.892, 1.184, .111],
      [2.356 * s, 2.119, 1.168, .006]], (t, v) => t > .765 ? shade(gold, 0xffefbe, t)
        : shade(red, coral, .51 + .41 * Math.cos(v * 12) + .23 * t), 34, 6, [0, 0, 1],
      (t, a) => (.007 * Math.sin(17*a+13*t) + .019 * Math.sin(5*a-6*t)**4)*Math.sin(Math.PI*t));
    for(let j=0;j<11;j++) {
      const t=j/10, u=Math.sin(Math.PI*t);
      const base:Point=[s*(2.318+.208*t+.151*u),.527+1.081*t,1.219];
      const radius=.041+.055*u;
      hide.sweep([[...plus(base,[-.137*s,-.048,0]),radius*.81],
        [...base,radius],[...plus(base,[s*radius,.079,.026]),radius*.554],
        [...plus(base,[s*radius*1.53,.153+.076*u,.038]),.003]],
        v=>shade(red,0xeabc85,.118+.773*v),8,2);
    }
    light.line([[1.818 * s, .521, 1.434], [2.159 * s, .761, 1.512],
      [2.368 * s, 1.096, 1.484], [2.44 * s, 1.391, 1.427], [2.41 * s, 1.612, 1.362]], .033, 0xffebdc, 7, 3);
    for (let j = 0; j < 5; j++) hide.bead([s * (2.097 + .044 * j), 1.194 + j * .129, 1.216],
      .099 - .012 * j, .087, .078, gold);
    g.weight(finger);
    hide.sweep([[1.978 * s, .798, 1.239, .107], [1.899 * s, 1.121, 1.317, .216, .186],
      [1.782 * s, 1.456, 1.301, .141], [1.788 * s, 1.781, 1.276, .083],
      [1.896 * s, 1.934, 1.221, .003]], t => t > .58 ? gold : coral, 14, 4);
    for(let j=0;j<5;j++){
      const x=(2.041-j*.049)*s, y=1.123+j*.126;
      hide.sweep([[x-.063*s,y,1.287,.067],[x,y+.016,1.27,.042],
        [x+.068*s,y+.061,1.273,.004]],0xd5ae87,7);
    }
    g.weight(0);
    hide.sweep([[.52 * s, .43, .089, .234], [.712 * s, .786, -.172, .139], [.814 * s, 1.198, -.297, .006]], gold);
    hide.sweep([[.284 * s, .127, .546, .173], [.419 * s, .516, .793, .13], [.457 * s, .76, .881, .125]], rust);
    g.eye([s * .466, .758, .922], .174, s, true);
    for(let i=0;i<5;i++){
      const x=s*(.094+.051*i);
      hide.sweep([[x,.336,.756,.049],[x*1.05,.136,.893,.043],
        [x*.827,.047,.961,.027],[x*.44,-.075,.993,.009]],0xcd7449,6);
    }
    hide.sweep([[s * .454, -.055, .642, .137], [s * .21, -.241, .87, .126], [s * .081, -.143, .947, .012]], 0xecd3a4);
    g.lure([s * .135, .02, .852], [s * .954, .556, 1.389], [s * .231, -.06, .055], .031, 0xca753e);
  }
  for (let i = 0; i < 4; i++) {
    const w = .72 - .107 * i;
    hide.line(curve([-w, -.061 - .105 * i, .496], [w, -.061 - .105 * i, .496], [0, -.106, .193]), .076, 0x933039);
  }
  return .736;
}

function armorEdge(t: number, v: number) {
  return t < .158 || t > .88 ? ink : t > .78 ? gold : shade(0xa42e32, 0xf46e48, .44 + .376 * Math.cos(5 * v));
}

export function bellWhale(g: SpiritBody) {
  const { hide, light } = g;
  const blue = 0x34548f, chalk = 0xa1dece;
  // Paired nostrils open before the spray breaks. Pressure leaves the
  // throat pleats over the same half-second and slowly builds up again.
  const throat = g.hinge("throat pleats", [0,0,1.231], (bone, { surge, strike }) => {
    const expansion = 1 - clamp(g.breath*2.74) + clamp((g.breath-1.313)*.292);
    bone.scale.y = .951 + .136*expansion + .127*surge;
    bone.scale.x = .988 + .031*expansion;
    bone.rotation.x = .131*strike + .047*surge;
  });
  const peduncle = g.hinge("peduncle", [0, 0, -1.517], (bone, { time, strike, surge }) => {
    bone.rotation.x = .384 * Math.cos(time * 1.708) + .281 * strike + .234 * surge;
    bone.rotation.y = .238 * Math.sin(time * 1.47);
  });
  const fluke = g.hinge("flukes", [0, .451, -3.766], (bone, { time }) => {
    bone.rotation.x = .54 * Math.cos(time * 1.708 - .94);
    bone.rotation.z = .22 * Math.sin(time * 2.147);
  }, peduncle);
  g.weight((_, __, p) => {
    if (p[2]<-3.2) return [peduncle, fluke, (-p[2] - 3.2) * 1.447];
    if (p[2]<-.64) return [0, peduncle, (-p[2] - 1.166) * .651];
    return [0,throat,clamp((-p[1]+.029)*1.736)*clamp((p[2]+.64)*.77)];
  });
  // The blunt rostrum grows from the same longitudinal stations as the throat pleats.
  const spine = [
    [-4.067, .686, .287, .15], [-3.461, .404, .347, .28], [-2.76, .13, .517, .45], [-1.94, .048, .739, .758],
    [-1.089, .032, 1.031, 1.06], [-.147, .041, 1.386, 1.238], [.86, .087, 1.528, 1.391],
    [1.89, .176, 1.492, 1.369], [2.824, .228, 1.244, 1.116], [3.514, .209, .701, .63], [3.72, .167, .007, .014],
  ];
  function body(t: number, s: number, lift = 0): Point {
    const a = s * tau;
    const belly = Math.max(0,-Math.sin(a));
    const groove = .029*belly**2*Math.sin(45*a+3.2*t)*Math.sin(t*Math.PI);
    const muscle = .017*Math.cos(a*7+12*t)*Math.sin(t*Math.PI);
    const flare = 1+.168*Math.exp(-((t-.909)**2)*94);
    return [Math.cos(a) * (cubic(spine, t, 2)*flare + lift + groove + muscle),
      cubic(spine, t, 1) + Math.sin(a) * (cubic(spine, t, 3) + lift + groove), cubic(spine, t, 0)];
  }
  hide.surface(66, 90, (t, v) => body(t, v), (t, v) => {
    const a = Math.sin(v * tau);
    if (a < -.23 + .073 * Math.cos(t * 14)) return shade(0x458799, chalk, -a * .91);
    return shade(0x192e46, 0x4b7790, .232 + .491 * a + .14 * Math.sin(t * 39 + v * 21)
      + .16 * Math.sin(v * 133.3) * Math.cos(t * 81.53 + v * 51.33));
  }, undefined, true);
  for (let i = 0; i < 19; i++) {
    const v = .552 + .396 * i / 18;
    hide.line(sample(24, u => body(.541 + u * .446, v, .011)), .012, 0x386885);
  }
  for (const s of sides) {
    const flip = (v: number) => s === 1 ? v : .5 - v;
    const nose = body(.61,flip(.232),.038);
    const original = hide.skin;
    const spiracle = g.hinge("blowhole",nose,bone => {
      const open = clamp(Math.min(15*g.breath,12*(.494-g.breath)));
      bone.scale.x = .391+.609*open;
      bone.scale.y = .637+.363*open;
    });
    g.vents.push(nose);
    g.weight(spiracle);
    const vent = (t:number,v:number) => body(.61+.02*t*Math.cos(tau*v),
      flip(.232+.008*t*Math.sin(tau*v)+.003*t*Math.cos(tau*v)), .021+.044*Math.sin(t*2.79));
    hide.surface(11,23,vent,(t,v)=>t<.486 ? 0x111d2e :
      shade(0x283b4c,0x52738b,.61+.218*Math.sin(26*v)),undefined,true);
    hide.line(sample(22,v=>vent(.463,v)),.012,0x172639,5);
    g.weight(original);
    hide.line(sample(32, t => body(.619 + t * .381, flip(-.056 + .083 * Math.sin(Math.PI * t)), .02)), .037, ink);
    hide.line(sample(32, t => body(.62 + t * .38, flip(-.065 + .083 * Math.sin(Math.PI * t)), .024)), .026, 0x456a7b);
    // Offshore barnacles colonize the tubercles and trail around the jaw.
    for(let k=0;k<27;k++){
      const u=.735+.215*((k*.6214)%1), v=flip(.087+.101*((k*.23917)%1));
      const crown=body(u,v,.023);
      const r=.031+.03*Math.cos(k*31.57)**2;
      hide.sweep([[...body(u,v,-.017),r*1.41],[...crown,r],[...body(u,v,.061),r*.671]],
        (t,a)=>shade(0x344352,0xdecbac,.49+.166*Math.cos(38*a)+.37*t),8,1);
      hide.bead(body(u,v,.059),r*.51,r*.42,r*.47,0x1d2a2e,6,4);
    }
    light.line(sample(33, t => body(.229 + t * .723, flip(.092 + .036 * Math.sin(t * tau * 2)), .017)), .023, 0xb3d9fc);
    for (let k = 0; k < 16; k++) {
      const t = .307 + .037 * k;
      const r = .047 + .039 * Math.sin(3.521 * k);
      light.bead(body(t, flip(.163 + .033 * Math.sin(t * tau * 3)), .021), r, r, r, 0xe3fbff, 7, 5);
    }
    for (let j = 0; j < 23; j++) {
      const u = .664 + .284 * ((j * .61831) % 1), v = flip(.033 + .157 * ((j * .37192) % 1));
      const d = .029 + .036 * Math.sin(7 * j) ** 2;
      hide.bead(body(u, v, -.003), d, d * .734, d, j % 3 === 1 ? 0x485d71 : 0x273e58, 7, 5);
    }
  }
  g.weight(fluke);
  for (const s of sides) {
    function fin(u: number, v: number, h = 0): Point {
      const sweep = Math.sin(Math.PI * u);
      return [s * (.015 + u * 2.332), .594 + .3 * sweep + u * .236 + h,
        -3.69 - .31 * u - .917 * u * u - v * (1.31 * sweep + .65 * (1 - u))];
    }
    for (const h of sides) hide.surface(25, 8, (u, v) => fin(u, v, h * Math.sin(v * Math.PI) * .166 * (1 - u)),
      h === 1 ? blue : chalk);
    light.line(sample(24, u => fin(u, .071, .047 * (1 - u))), .022, 0xc7fcff);
    for (let i = 0; i < 5; i++) g.runoff.push({ bone: fluke, nozzle: fin(.296 + .165 * i, .873) });
  }
  g.weight(0);
  hide.sweep([[0, .603, -2.003, .153], [0, 1.105, -1.562, .161, .514],
    [0, 1.462, -1.715, .128, .217], [0, 1.732, -2.09, .008]], 0x1a3969, 13, 4, [0, 0, 1]);
  for (const s of sides) {
    const fin = g.hinge("pectoral", [1.123 * s, -.291, .869], (bone, { time, shell, surge, strike }) => {
      bone.rotation.z = s * (.381 * Math.sin(time * 1.834 + .03 * s) + .93 * shell - .13 * surge - .36 * strike);
      bone.rotation.y = s * (.374 * surge - .772 * shell - .237 * strike);
    });
    g.weight(fin);
    for (let i = 0; i < 7; i++) g.runoff.push({ bone: fin, nozzle:
      [s * (2.197 + i * .3), -.539 + .0241 * i * i, .43 - .291 * i] });
    hide.sweep([[1.126 * s, -.223, .976, .422, .163], [1.886 * s, -.432, .717, .714, .287],
      [2.678 * s, -.371, .281, .602, .211], [3.477 * s, -.196, -.486, .397, .146],
      [3.996 * s, .236, -1.097, .221, .093], [4.224 * s, .627, -1.665, .007]],
      (_, v) => Math.sin(v * tau) < -.19 ? chalk : 0x3e6dab, 17, 5, [0, 1, 0]);
    g.lure([1.173 * s, -.297, 1.459], [3.968 * s, .31, -.819], [.14 * s, -.116, .412], .038, gold);
    g.weight(0);
    g.eye([s * 1.306, .53, 2.831], .172, s, true);
    hide.line(curve([.442 * s, 1.554, 2.25], [1.339 * s, .802, 2.521], [s * .181, .171, -.026]), .069, gold);
    // Branching crown with an upturned outer point and an ivory inner tine.
    hide.sweep([[.463 * s, 1.177, 1.971, .241], [.869 * s, 1.607, 1.86, .191],
      [1.064 * s, 2.01, 1.607, .153], [1.186 * s, 2.461, 1.66, .093], [1.144 * s, 2.812, 1.981, 0]],
      (t, v) => shade(0x9f5329, 0xffde83, .2 + .683 * t + .21 * Math.cos(v * 18)
        + .133*Math.sin(t*117+v*tau)), 15, 11, undefined,
      (t,a)=>.009*(1-t)*Math.cos(t*117+a)+.007*Math.cos(a*7+t*4)*Math.sin(t*Math.PI));
    hide.sweep([[1.039 * s, 1.903, 1.712, .119], [1.493 * s, 2.016, 1.431, .091],
      [1.851 * s, 2.536, 1.614, .001]], gold);
    g.lure([.71 * s, 1.365, 2.036], [.613 * s, 2.102, 2.277], [s * .176, .093, .051], .067, gold);
    // When the bell dips under in a surge, the sensory line above each
    // eye still carries the answering colour along the crown of the head.
    const brow = (u:number,offset:number) => body(.734+u*.177,.25-s*(.071+.082*u-.034*Math.sin(u*Math.PI)),offset);
    hide.line(sample(23,u=>brow(u,.017)),.029,0x17283e,6);
    light.line(sample(23,u=>brow(u,.041)),.014,0xffece1,6);
    for(let i=0;i<12;i++){
      const t=(i+.5)/12, k=.017+.02*Math.sin(t*Math.PI);
      light.bead(body(.764+.141*t,.25-s*(.027+.081*t*t),.022),k,k*.781,k,0xb0dbdc,7,4);
    }
    hide.line(curve([1.296 * s, -.368, 2.461], [.078 * s, -.683, 3.168], [s * .092, -.199, .207]), .045, gold);
    for (let k = 0; k < 4; k++) {
      hide.bead([s * (.152 + .162 * k), .833 - k * .071, 3.232], .052, .047, .064, 0x748fcf);
    }
  }
  const yoke = g.hinge("bell", [0, -.813, 2.744], (bone, { time, strike, shell }) => {
    bone.position.set(0,-.561,3.168);
    bone.rotation.z = .262 * Math.sin(time * 2.86) + .473 * strike;
    bone.rotation.x = -.486 + .126 * Math.cos(time * 2.256) - .361 * shell;
  });
  g.weight(yoke);
  hide.ring([0, -.98, 2.744], .181, .184, .047, gold);
  hide.sweep([[0, -1.115, 2.744, .077], [0, -1.171, 2.744, .184],
    [0, -1.411, 2.744, .231], [0, -1.597, 2.744, .343], [0, -1.69, 2.744, .421]],
    (t, v) => shade(0x9e4920, 0xffdc75, .324 + .427 * Math.sin(v * tau) + .284 * t), 24, 4);
  light.ring([0, -1.647, 2.744], .392, .393, .029, 0xfff5ca, "xz");
  hide.ring([0, -1.689, 2.744], .421, .421, .033, gold, "xz");
  for (const [r,y] of [[.217,-1.343],[.271,-1.491],[.338,-1.572]]) {
    hide.ring([0,y,2.744],r,r,.014,0x89582a,"xz",26);
  }
  for(let i=0;i<21;i++){
    const a=tau*i/21;
    hide.sweep([[.219*Math.sin(a),-1.357,2.744+.219*Math.cos(a),.003],
      [.246*Math.sin(a),-1.434,2.744+.246*Math.cos(a),.024],
      [.27*Math.sin(a),-1.481,2.744+.27*Math.cos(a),.004]],0xd69341,5,2);
  }
  const clapper = g.hinge("bronze tongue",[0,-1.288,2.744],(bone,{time,strike,hurt})=>{
    bone.rotation.z = -.421*Math.sin(time*2.86-.718)-.174*strike;
    bone.rotation.x = .272*Math.cos(time*2.256-.514)+.334*hurt;
  },yoke);
  g.weight(clapper);
  hide.line([[0,-1.288,2.744],[0,-1.73,2.744]],.039,0x372727,9);
  light.bead([0, -1.741, 2.744], .134, .167, .134, 0xffe896);
  return .545;
}
