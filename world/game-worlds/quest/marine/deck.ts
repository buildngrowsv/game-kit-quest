import { Loft, curve, plus, sample, shade, tau, type Point } from "./loft";
import { hawser } from "./tackle";

const brass = 0xd1a064, charcoal = 0x352621;

export function creel(basket: Loft) {
  // The stakes trade places over and under the spiral of willow. An open
  // mouth, turned-back rim and inward-pointing funnel remain legible astern.
  const n = 19, turns = 11;
  function stave(t: number, v: number, allowance = 0): Point {
    const a = tau*v;
    const r = .207 - .075*t*t + .043*Math.sin(Math.PI*t) + .007*Math.sin(a*7+t*5)
      + .004*Math.sin(a*13-t) + allowance;
    return [-.185 + Math.cos(a)*r, .411 + .442*t + .01*Math.sin(3*a), 1.92 + Math.sin(a)*r*.916];
  }
  for (let j = 0; j < n; j++) {
    const v = j / n;
    basket.line(sample(23, t => stave(t, v, .006*Math.cos(Math.PI*(t*turns+j-v)))), .0096,
      j%3 === 0 ? 0xcfab79 : 0x9d7751, 5);
    basket.sweep([[...stave(.96,v),.008], [...stave(1,v,-.013),.009], [...stave(.708,v,-.095),.007],
      [...stave(.63,v,-.137),.002]], 0x90714e, 4);
  }
  for (let j = 0; j < turns; j++) {
    basket.line(sample(n*2, v => stave((j+v)/turns, v, -.008*Math.cos(Math.PI*(j+v*n)))), .0079,
      (t, v) => shade(0x6d4934, 0xe0c194, .667 + .183*Math.sin(3*j + tau*v) + .174*Math.cos(t*27)), 5);
  }
  for (const t of [.063, .974]) {
    basket.line(sample(39, v => stave(t, v)), .016, 0xe1bc80, 6);
    basket.line(sample(89, v => stave(t+.034*Math.sin(19*tau*v), v, .014*Math.cos(19*tau*v))), .0077, 0x815937, 4);
  }
  hawser(basket, curve(stave(.983,0),stave(.983,.5),[0,.083,.042],14), .016, 0xb19a76);
  // A folded, waxed mail sack lies inside. No opaque cylinder behind the weave.
  basket.sweep([[-.176,.415,1.919,.131],[-.19,.473,1.919,.149],[-.174,.573,1.916,.1],
    [-.221,.624,1.898,.031]], 0x6a4734, 13, 3, undefined, (t,a)=>.013*Math.sin(7*a+3*t));
}

export function stores(wood: Loft, trim: Loft) {
  // Low oak riser on the steering thwart. The port hand closes over a
  // fore-and-aft rail between two brackets let into the inboard stringer.
  wood.sweep([[-.681,.578,1.446,.127,.009],[-.62,.589,1.446,.149,.032],
    [-.182,.589,1.446,.149,.032],[-.116,.578,1.446,.127,.009]],0xd8945f,15,3,[0,1,0]);
  for(const z of [.908,1.19]) {
    wood.sweep([[-.942,.466,z,.041],[-.858,.492,z,.044],[-.799,.572,z,.037],
      [-.751,.726,z,.028],[-.751,.772,z,.037]],0x9b7553,10,3);
    trim.line([[-.751,.771,z-.021],[-.751,.771,z+.021]],.039,brass,10);
    trim.bead([-.751,.811,z],.013,.008,.013,brass,7,4);
  }
  wood.sweep([[-.751,.771,.869,.003],[-.751,.771,.887,.031],
    [-.751,.771,1.043,.028],[-.751,.771,1.212,.032],[-.751,.771,1.234,.004]],0xdeab76,12,3);
  // A narrow staved fresh water breaker tucked between the forward seats.
  const cask = (u: number, v: number, out = 0): Point => {
    const r = .158 + .036 * Math.sin(u * Math.PI) + out;
    return [-.385 + r*Math.cos(tau*v), .299 + .435*u, -.888 + r*Math.sin(tau*v)];
  };
  for (let i=0;i<16;i++) {
    wood.surface(9,3,(u,v)=>cask(u,(i+v)/16,.002*Math.sin(v*Math.PI)),
      (_,v) => shade(0x6e4736,0xffcf97,(v === 0 ? .21 : .876) + .14*Math.sin(i*16)),
      (u,v) => [u*.56,(v+i)*.068]);
  }
  for (const t of [.043,.259,.796,.94]) {
    trim.surface(2,24,(u,v)=>cask(t+(u-.5)*.055,v,.007), (u,v)=>shade(0x31231c,0x996c53,.28+.324*u+.21*Math.cos(14*v)));
    for (let i=0;i<7;i++) trim.bead(cask(t,i/7,.012),.007,.007,.007,brass,5,3);
  }
  wood.surface(3,22, (u,v) => {
    const [x,y,z] = cask(.967,v);
    return [-.385 + (x+.385)*u, y, -.888 + (z+.888)*u];
  }, 0xd9ae92);
  trim.bead([-.301,.731,-.948],.031,.013,.032,0xb5835a,8);
  hawser(trim, sample(41, v=>cask(1.009+.006*Math.sin(v*tau*2.16),v,-.041)), .012, 0xc79e72);
  // Two nested ash sweeps. The lighter blades slip under the thwarts and
  // the handgrips lie in a pair of iron hooks inside the starboard gunwale.
  for (let j=0;j<2;j++) {
    const y=.411+.047*j, x=.687+.07*j;
    wood.sweep([[.361,y,-1.608,.006],[.426,y,-1.478,.03,.102],[.58,y,-1.025,.03,.094],
      [.642,y,-.757,.026,.049],[x,y,-.59,.026],[x+.075,y,.471,.023],[x+.071,y,1.159,.021],
      [x+.056,y,1.309,.017],[x+.05,y,1.341,.004]],0xe0bd94,9,3,[1,0,0]);
    trim.line([[x+.074,y,.898],[x+.072,y,1.077]],.026,0x614039,9);
  }
  for (const z of [-.369,.904]) {
    trim.line([[.691,.47,z],[.738,.366,z],[.83,.352,z],[.927,.478,z]],.013,0xb18760,7,2);
  }
}

export function lanterns(wood: Loft, brasswork: Loft, light: Loft, panes: Loft) {
  for (const [x, y, z] of [[.586, 1.001, 1.757], [-.381, 1.208, -1.393]]) {
    const p: Point = [x, y, z];
    const point = (v: number, height: number, r: number) => plus(p,[Math.cos(tau*v)*r,height,Math.sin(tau*v)*r]);
    wood.sweep([[x,.326,z,.058],[x,.573,z,.054],[x,y-.228,z,.044],
      [x,y-.132,z,.065],[x,y-.047,z,.064]],0xd0ad8f,11);
    brasswork.sweep([[x,y-.153,z,.054],[x,y-.107,z,.079],[x,y-.046,z,.134],
      [x,y-.018,z,.136],[x,y,z,.115]], 0x835a3d,16);
    // A wick and moving flame behind individual smoked panes. The glass front
    // does not occlude the brass ventilator or the brasswork behind the lamp.
    light.sweep([[x,y+.029,z,.007],[x,y+.057,z,.037],[x-.007,y+.093,z,.032],
      [x+.004,y+.125,z+.018,.024],[x+.014,y+.17,z+.016,.014],[x+.007,y+.214,z+.021,.001]],
      (u,v)=>shade(0xfe6f1f,0xfff5c8,.183+.798*Math.sin(Math.PI*u)+.17*Math.cos(v*tau)),11,3);
    brasswork.sweep([[x,y-.006,z,.053],[x,y+.024,z,.042],[x,y+.027,z,.014],
      [x,y+.051,z,.008]],charcoal,10);
    panes.surface(8,32,(u,v)=>point(v,.248*u,.111+.003*Math.sin(u*Math.PI)),(u,v)=>{
      const hot = Math.sin(Math.PI*(.22+.78*u))**2;
      return shade(0x532610,0xffbe62,.115+.672*hot+.111*Math.sin(tau*v*4+1.68*u)**2-.038*Math.cos(11*v));
    });
    brasswork.sweep([[x,y+.243,z,.131],[x,y+.276,z,.128],[x,y+.296,z,.091],[x,y+.324,z,.067],
      [x,y+.364,z,.065],[x,y+.381,z,.07],[x,y+.408,z,.029],[x,y+.412,z,.001]],0x835439,18);
    for (const [dy,r] of [[-.127,.074],[-.043,.135],[0,.131],[.242,.13],[.267,.131],[.318,.079],[.371,.074]]) {
      brasswork.ring(plus(p,[0,dy,0]),r,r,.008,brass,"xz",19);
    }
    brasswork.ring(plus(p,[0,.44,0]),.041,.047,.008,brass);
    for (let i=0;i<8;i++) {
      const v=i/8;
      brasswork.bead(point(v,.345,.065),.012,.018,.013,charcoal,5,4);
      brasswork.line([point(v,-.018,.131),point(v,.015,.126),point(v,.212,.126),point(v,.248,.132)],
        .009,i%2===0 ? charcoal : 0x805834,6);
      brasswork.bead(point(v,.006,.133),.009,.011,.01,brass,5,4);
    }
  }
}
