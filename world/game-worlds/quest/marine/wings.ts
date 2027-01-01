import { cubic, curve, lerp, plus, sample, shade, tau, type Point } from "./loft";
import { gold, ink, sides, type SpiritBody } from "./anatomy";

export function glassRay(g: SpiritBody) {
  const { hide, light } = g;
  const back = 0x265b6d, rim = 0x619798;
  const spine = [
    [-1.56,.046,.025,.028],[-1.172,-.038,.267,.144],[-.684,0,.743,.262],[.22,.021,1.052,.379],
    [.753,.044,.972,.327],[1.129,.022,.823,.232],[1.289,.012,.507,.098],[1.317,-.009,.019,.011],
  ];
  function crown(u:number,v:number,lift=0):Point {
    const a = v*tau, dorsal=Math.sin(a);
    const fold = Math.pow(Math.max(dorsal,0),3)*Math.sin(u*Math.PI);
    const muscle = (.019*Math.sin(17*a+13*u)+.02*Math.cos(6*a-u*2))*fold;
    return [Math.cos(a)*(cubic(spine,u,2)+lift), cubic(spine,u,1) + dorsal*(cubic(spine,u,3)+lift) + muscle,
      cubic(spine,u,0)];
  }
  hide.surface(49,48, (u,v)=>crown(u,v), (t, v, p) => p[1] < -.032 ? shade(0x597f82, 0xcae2d8, -p[1] * 4.5) :
    shade(ink, back, .724 + .242 * Math.sin(v * 62 + .914 * Math.cos(t * 21))), undefined, true);
  hide.sweep([[0,.176,-.94,.047,.218],[0,.281,-.947,.044,.197],
    [0,.49,-1.03,.03,.107],[0,.566,-1.236,.002]],0x345061,9,3,[0,0,1]);
  const tail = g.hinge("whip", [0, 0, -.996], (bone, { time }) => {
    bone.rotation.set(.224 * Math.cos(time * 2.63), .83 * Math.sin(time * 1.638), 0);
  });
  const tip = g.hinge("luminous barb", [0, .137, -2.246], (bone, { time }) => {
    bone.rotation.y = .765 * Math.sin(time * 1.638 - 1.16);
    bone.rotation.x = .314 * Math.cos(time * 2.63 - 1.46);
  }, tail);
  g.weight(u => [tail, tip, u * 2 - .44]);
  hide.sweep([[0, 0, -1.141, .136], [0, -.036, -1.731, .071],
    [0, .142, -2.293, .052], [.08, .588, -2.991, .031], [.08, 1.116, -3.24, .008]], back);
  g.weight(tip);
  light.sweep([[.08, .867, -3.182, .018], [.08, 1.181, -3.27, .095, .046], [.08, 1.46, -3.294, .002]], 0xc4ffff);
  for (const s of sides) {
    const elbow = g.hinge("mantle", [.431 * s, 0, 0], (bone, { time, shell, surge, flash, strike }) => {
      bone.rotation.z = s * (.072 + .127 * flash + .265 * Math.sin(time * 2.524 + s * .087) + .597 * shell - .217 * surge - .287 * strike);
      bone.rotation.y = s * (.25 * surge - .412 * shell);
    });
    const wrist = g.hinge("mantle tip", [1.69 * s, .166, -.004], (bone, { time, shell, strike }) => {
      bone.rotation.z = s * (.137 + .367 * Math.sin(time * 2.524 - .94 + s * .139) + .349 * shell - .378 * strike);
      bone.rotation.x = .172 * Math.cos(time * 2.524 - 1.297 - s * .081);
    }, elbow);
    g.weight((_, __, p) => Math.abs(p[0]) < 1.02
      ? [0, elbow, (Math.abs(p[0]) - .456) / .469] : [elbow, wrist, (Math.abs(p[0]) - 1.31) * 1.43]);
    function fin(u: number, v: number, layer = 0): Point {
      const x = .284 + 2.797 * u;
      const fore = 1.166 - .247 * u - 1.278 * u ** 2;
      const aft = -1.396 + .972 * Math.sin(u * Math.PI * .831) + .295 * u;
      const y = .028 + .217 * u ** 2 - .108 * Math.sin(Math.PI * u) + .142 * Math.cos(v * Math.PI) * u
        + .052 * Math.sin(u * 19 + s + v * 2.66) * (1 - v) ** 2;
      return [x * s, y + layer + .103 * Math.sin(Math.PI * v) * (1 - u) + .081*u**5*v,
        lerp(aft, fore, v)-.218*u**4 + .046*Math.sin(39*u)*Math.sin(Math.PI*u)*(1-v)**2];
    }
    const thickness = (u: number, v: number) => Math.sin(v * Math.PI) * (.009 + .312 * (1 - u) ** 1.65);
    for (const h of [-1, 1]) hide.surface(36, 18, (u, v) => fin(u, v, h * thickness(u, v)),
      (u, v) => h < 0 ? shade(0x427083, 0xaccabc, Math.sin(Math.PI * v))
        : shade(0x152d43, 0x518d98, .18 + .361 * Math.sin(Math.PI * v) + .23 * Math.sin(47 * u + 18 * v) + u * .31));
    function skin(u: number, v: number, add = 0): Point {
      return fin(u, v, .004 + add + thickness(u, v));
    }
    hide.line(sample(28, t => skin(t, 1)), .022, rim, 7);
    for (let i = 0; i < 9; i++) g.runoff.push({ bone: wrist, nozzle: fin(.582 + .048 * i, .053) });
    light.line(sample(26, t => skin(t, .921, .003)), .013, 0xd5fff8);
    light.line(sample(22, t => skin(t, .071)), .013, 0x91cce4);
    for (let j = 0; j < 8; j++) {
      const a = .071 + j * .1;
      hide.line(sample(14, t => skin(a + .161 * t ** 2, .938 - .817 * t)), .012, 0x225676, 5);
      for (let k = 0; k < 9; k++) {
        const phase = Math.sin(k * 12.4 + j*11.3);
        const r = .009 + .016 * (.5 + .5 * phase);
        const here = skin(a+.043+k*.013+.011*Math.sin(46*k-3*j),.848-k*.075+.012*phase,.002);
        (k%3===0?light:hide).bead(here,r,.009,r*1.31,k%3===0?0xb6ecdb:0xa9c4b8,6,4);
      }
    }
    g.weight(0);
    const feeler = g.hinge("cephalic scoop", [.551*s,.03,1.158], (bone, pose) => {
      bone.rotation.x = -.031 - .065*pose.flash - .144*Math.sin(2.524*pose.time+.152*s);
      bone.rotation.y = s*(.159*pose.surge-.193*pose.shell);
    });
    g.weight(u=>[0,feeler,u*3.1]);
    const lobe = (u:number,v:number):Point => {
      const a=-.92+v*(3.41+1.28*u)-1.13*u;
      const r=.17*(1-u**2.8)+.026;
      return [s*(.554+.035*Math.sin(u*Math.PI)+.007*u*u + r*Math.sin(a)),
        .071+.073*u*u-.57*r*Math.cos(a), .942+.869*u-.207*v*v*(1-u)];
    };
    hide.surface(21,15,lobe,(u,v)=>shade(0x1a3045,0x9bc7bf,.492+.396*Math.sin(v*4+u*2.28)));
    hide.line(sample(22,t=>lobe(t,1)),.014,0x365873,5);
    light.line(sample(21,t=>lobe(t,0)),.008,0x86a9bf,5);
    g.weight(0);
    for (let i = 0; i < 5; i++) {
      const z = .82 - i * .146;
      hide.line(curve([s * .134, -.252 - i * .017, z], [s * .787, -.153 - i * .012, z + .065],
        [0, -.036, -.113], 8), .017, ink);
    }
    // Tapered brow continues backward into the shoulder. The eye sits clear
    // of the curled scoop even at the bottom of the downstroke.
    hide.sweep([[.891*s,.117,.433,.104,.112],[.84*s,.173,.728,.202,.117],
      [.811*s,.228,.962,.184,.127],[.84*s,.239,1.119,.136,.114],
      [.854*s,.196,1.208,.056,.059]],(u,v)=>shade(0x1b3448,0x657d83,.47+.23*Math.cos(16*v+7*u)),16,4,[0,1,0]);
    g.eye([s * .847, .239, 1.188], .121, s, true);
    hide.line(curve([s*.668,.279,1.095],[s*1.093,.117,.569],[s*.09,.103,.067],13),.037,0x346581,8);
    light.line(curve([s*.711,.319,1.107],[s*.961,.287,.881],[s*.039,.024,.056],8),.011,0xcaf5ef,6);
    for(let j=0;j<13;j++) {
      const u=j/13;
      const p=crown(.454+.347*u,.25+s*(.053+.051*Math.cos(u*2.722)),.014);
      const r=.009+.014*Math.sin(5*u)**2;
      (j%4===0 ? light : hide).bead(p,r,.012,.021,0xbcd9c9,6,3);
    }
    for(let j=0;j<4;j++) {
      const line=(u:number)=>crown(.186+.53*u,.25+s*(.016+.031*j+.016*Math.sin(u*6.4)),.007);
      hide.line(sample(26,line),j===0?.013:.008,j===3?0xbc9164:0x588890,6);
      if(j===3) for(let k=0;k<11;k++) {
        const r=.009+.012*Math.sin(Math.PI*k/11);
        light.bead(line((k+.5)/11),r,.009,.016,0x9fc5b7,6,3);
      }
    }
  }
  const lip = (u:number, v:number):Point => {
    const bulge = Math.sin(Math.PI*u);
    return [1.024*(u-.5), .023-.039*bulge + (v-.5)*(.039+.099*bulge), 1.247 + .106*bulge + .022*Math.cos(v*tau)];
  };
  hide.surface(28,8,lip,(u,v)=>shade(0x0b1421,0x4f3945,.31*Math.sin(Math.PI*v)+.084*Math.cos(54*u)));
  hide.line(sample(24,t=>lip(t,.997)), .021, 0x426378, 6);
  hide.line(sample(24,t=>lip(t,.013)), .028, 0xa7b9ad, 7);
  return .241;
}

export function silkMoth(g: SpiritBody) {
  const { hide, light } = g;
  const mulberry = 0x67305e, petal = 0xeb6d91, cream = 0xffd39c;
  const abdomen = g.hinge("downy abdomen", [0, -.167, 0], (bone, { time, strike }) => {
    bone.rotation.x = .193 * Math.sin(time * 3.537) + .433 * strike;
    bone.rotation.z = .127 * Math.sin(time * 1.69);
  });
  g.weight(abdomen);
  hide.sweep([[0, -1.15, -.59, .003], [0, -.938, -.406, .176], [0, -.672, -.22, .228],
    [0, -.418, -.106, .23], [0, -.089, -.045, .187]], (u, v) => shade(mulberry, petal, .47 + .35 * Math.cos(u * 32) + .157 * Math.sin(v * 8)), 18, 6);
  g.weight(0);
  hide.sweep([[0, -.341, .016, .131], [0, -.15, .043, .315, .273], [0, .091, .065, .39, .324],
    [0, .355, .161, .337, .269], [0, .526, .193, .193], [0, .586, .214, .017]], (_, v) => shade(mulberry, petal, .697 + .222 * Math.sin(69 * v)), 32, 3);
  hide.sweep([[0,.231,.265,.118,.146],[0,.316,.331,.244,.186],[0,.451,.304,.31,.226],
    [0,.584,.276,.247,.164],[0,.671,.216,.136,.099],[0,.686,.208,.013]],0x41274c,24,5);
  // Three offsets of the thoracic ruff, with a separate line of brow hairs.
  for (let j = 0; j < 195; j++) {
    const a = j*2.39996, x = Math.cos(a), z = Math.sin(a);
    const tier=(j%3)/3, lean=.041*Math.cos(17*a);
    const w=.009+.027*Math.sin(a*3.7)**2;
    const tip=.418+.063*tier+.036*Math.cos(91*a);
    hide.sweep([[.186*x,.423-.17*tier,.153+.176*z,w],
      [.337*x+lean,.346-.183*tier,.146+.327*z,.89*w],
      [tip*x+lean,.213-.237*tier-.104*Math.cos(13*a),.116+.377*z,.001]],
      shade(0x9e5f54,cream,.733+.224*Math.cos(j*17.46)),4,2);
  }
  for(let j=0;j<49;j++) {
    const x=(j-24)/112;
    hide.sweep([[x,.494,.472,.016],[x*1.08,.59,.437,.021],
      [x*1.22,.686+.052*Math.sin(j*11),.367,.001]],j%2===0?0xefbb92:0x965067,4,2);
  }
  for (const s of sides) {
    for (const hind of [false, true]) {
      const anchor = g.hinge(hind ? "silk tail" : "eyespot wing", [.198 * s, hind ? -.082 : .177, -.09], (bone, { time, flash, shell, surge, strike }) => {
        const beat = Math.sin(time * 7.32 - (hind ? .674 : 0));
        bone.rotation.y = s * (.091 + .366 * beat + .51 * surge - .976 * shell - .34 * strike);
        bone.rotation.z = s * (.112 * Math.cos(time * 7.32) + .131 * flash - .166 * surge + (hind ? -.184 : .23) * shell);
      });
      const tip = g.hinge("silk selvedge", [1.317 * s, 0, -.2], (bone, { time }) => {
        bone.rotation.y = s * .236 * Math.sin(time * 7.32 - (hind ? 2.045 : 1.27));
      }, anchor);
      g.weight((_, __, p) => [anchor, tip, (Math.abs(p[0]) - .94) * 1.28]);
      // A radial fan has a sculpted, scalloped free edge and a swept costa.
      const edge: Point[] = hind ? [[1.312, -.12, 0], [1.914, -.386, 0], [1.795, -.815, 0], [1.36, -1.196, 0],
        [1.04, -1.421, 0], [.843, -1.98, 0], [.804, -1.265, 0], [.315, -.928, 0]]
        : [[.413, .635, 0], [1.06, 1.091, 0], [1.914, 1.431, 0], [2.649, 1.629, 0], [2.84, 1.619, 0],
          [2.63, .874, 0], [2.446, .41, 0], [2.044, .002, 0], [1.538, -.194, 0], [.805, -.403, 0]];
      function wing(r: number, t: number, lift = 0): Point {
        const p = [cubic(edge,t,0),cubic(edge,t,1)];
        const scallop = r * (1 - .031 * Math.sin(t * 9 * Math.PI) ** 2 * r ** 3);
        return [s * lerp(.182, p[0], scallop), lerp(hind ? -.088 : .114, p[1], scallop),
          (hind ? -.184 : -.08) - .274 * r * r + .116 * Math.sin(Math.PI * r) + .024 * Math.sin(57 * t) * r + lift];
      }
      if(hind){
        // The two long tails can skim a wave during a surge.
        for(const t of [.694,.714,.736]) g.runoff.push({bone:anchor,nozzle:wing(1,t)});
      }
      hide.surface(27, 54, (u, v) => wing(u, v), (u, v) => {
        if (u > .953 || v < .027 || v > .981) return 0x2c2248;
        if (u > .884) return shade(cream, 0xf26862, .6 + .4 * Math.sin(45 * v));
        return shade(hind ? 0x453469 : 0x622050, hind ? 0xc064a6 : 0xf37984,
          .32 + .418 * Math.sin(5.14 * u - 1.311 * v) + .26 * Math.cos(56.54 * v) + .13 * Math.sin(21 * u));
      });
      hide.line(sample(48, t => wing(.965, t)), .025, 0x4f264c);
      for (let j = 0; j < 10; j++) {
        const v = j / 9;
        hide.line(sample(16, r => wing(r, v, .004)), .014, 0x432248, 5);
        light.line(sample(13, r => wing(.081 + r * (.33 + .233 * Math.cos(v * 43)), v, .021)), .012, 0xffeae6, 5);
        if (j < 9) light.bead(wing(.927, v + .055, .016), .043, .038, .018, 0xf6ded3, 6, 4);
      }
      // The eyespots share the wing's actual changing camber. Each ring is
      // painted by a separate layer of scales rather than attached disks.
      const eyelet=(r:number,v:number,h:number):Point=>{
        const a=v*tau, d=r*(1+.019*Math.cos(a*23));
        return wing((hind ? .627 : .738)+Math.sin(a)*.159*d, (hind ? .367 : .498)+Math.cos(a)*.076*d, h);
      };
      hide.surface(17,42,(u,v)=>eyelet(u,v,.028),(u,v)=>{
        const k=u+.026*Math.sin(tau*13*v)+.012*Math.sin(tau*42*v);
        if(k<.339) return 0x211833;
        if(k<.58) return shade(0x41305b,0x9f4886,.49+.338*Math.sin(tau*29*v));
        if(k<.691) return 0xedd5b1;
        if(k<.83) return shade(0x442348,0x693155,.58+.313*Math.sin(51*v));
        return k<.887?gold:0x24182f;
      });
      light.surface(2,42,(u,v)=>eyelet(.542+.061*u,v,.033),0xffebd7);
      for(let i=0;i<87;i++){
        const t=(i+.5)/87, tip=wing(1.01+.026*Math.cos(16.27*i),t);
        hide.sweep([[...wing(.971,t-.003),.014],[...wing(.998,t),.011],[...tip,.001]],
          i%3===1?0xc99272:0x73364d,4,1);
      }
    }
    g.weight(0);
    const plume = g.hinge("feather antenna", [s * .171, .571, .321], (bone, { time }) => {
      bone.rotation.z = .145 * s * Math.sin(time * 2.134);
      bone.rotation.x = .14 * Math.sin(time * 2.978);
    });
    g.weight(plume);
    const fern = curve([s * .129, .56, .342], [s * .913, 1.27, .43], [s * -.139, .185, 0], 16);
    hide.line(fern, .02, gold);
    for (let j = 2; j < 16; j++) {
      const d = .12 * Math.sin(j / 16 * Math.PI);
      for (const q of sides) hide.line([fern[j], plus(fern[j], [s * d * (q === 1 ? -.42 : 1.3), q * d, -.061])], .012, cream, 5);
    }
    light.bead(fern[16], .047, .061, .04, 0xfffbf8);
    g.weight(0);
    g.eye([s * .212, .467, .471], .104, s);
    for (let j = 0; j < 3; j++) {
      const d = s * (.416 + j * .114);
      const claw = g.hinge("tarsus", [.157*s,.15,.152],(bone,{time,surge,flash})=>{
        bone.rotation.z=s*(.179*Math.sin(time*3.66-j*.714)+.214*surge-.093*flash);
        bone.rotation.x=.17*Math.cos(time*3.66-j*.471);
      });
      g.weight(claw);
      hide.sweep([[.157 * s, .15, .152, .041], [d, -.076 - .083 * j, .318, .033],
        [d * 1.11, -.234 - .17 * j, .43, .024], [d * 1.623, -.514 - .192 * j, .568, .004]], gold, 7);
    }
    g.weight(0);
  }
  hide.line(sample(29, t => [.071 * Math.sin(9 * t) * t, .356 - .364 * t, .517 + .139 * Math.sin(t * Math.PI)]), .023, ink);
  return 2.48;
}
