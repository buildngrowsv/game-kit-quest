import * as T from "three";
import { Yard, Finish as F, type P, PI, TAU, cos, sin, ink, ivory, brass, rope, light, dye } from "./atelier";
import { Port, lantern } from "./port";
import { TideLight } from "./tide-light";

// Bias-cut canvas between the high ridge and the spar. Each scallop carries
// its own stitched hem but shares the same wind weight as the next stripe.
export function canopy(port: Port, x: number) {
  const b = port.skyline;
  for (let i = 0; i < 11; i++) {
    const color = i % 2 ? 0xffe3b4 : dye[port.kind];
    for (let j = 0; j <= 10; j++) {
      for (let k = 0; k <= 6; k++) {
        const d = k/6, u = i + d, t = Math.min(1, j/8);
        const fold = sin(PI * t), sag = .243 + .032 * sin(1.94 * u) + .017 * sin(13 * u);
        const fall = Math.max(0, j-8) * .5;
        const fringe = .13 + .206 * (1 - Math.abs(d * 2 - 1)) + .023 * sin(u * 5);
        const y = 4.475 - 1.024*t - sag*fold - fall * fringe;
        const z = -7.407 + 2.608*t + fall * (.033+.026*cos(7*u) + .012*sin(17*u));
        const v = b.vertex([x - 2.086 + u*.38,y,z], color,F.Silk,u*.38,t*2.6+fall*fringe,
          .962 + .058 * cos(u * 6.27), .136*fold + .257*fall);
        if (k && j) b.join(v-8,v-7,v,v-1);
      }
    }
    for (let j = 0; j <= 6; j++) {
      const d=j/6,u=i+d, w=x-2.086+u*.38;
      const y=3.451-(.13+.206*(1-Math.abs(d*2-1))+.023*sin(u*5)),z=-4.765+.026*cos(7*u)+.012*sin(17*u);
      const v=b.vertex([w,y,z],ivory,F.Silk,u*.38,0,.85,.257);
      b.vertex([w,y+.009,z],ivory,F.Silk,u*.38,.009,.93,.257);
      if (j) b.join(v-2,v,v+1,v-1);
    }
  }
}

export function pendant(p: Port, x: number, top: number, z: number, y: number, size: number) {
  const b = new Yard(), fall = top-y;
  b.tube([0,0,0],[0,-fall+.331*size,0],.011,.009,ink,7,F.Glaze);
  for (let i=0;i<3;i++) {
    const a=.048*i;
    b.loft(0,-.026-a,0,[[0,.016],[.028,.024],[.047,.015]],brass,7,F.Glaze);
  }
  lantern(b,0,-fall,0,size,light,true);
  const shade = p.add(p.near,b,"Suspended lamp");
  shade.position.set(x,top,z);
  const glow = new TideLight(p.palette.clock);
  glow.glow(0,-fall,.125*size,2.45*size,light);
  glow.hang(shade);
  p.ticks.push((t,state) => {
    const phase=1.91*t - .23*x + .19*z;
    shade.rotation.z = state.reduced ? 0 : .026*sin(phase)+.008*sin(2.33*phase);
    shade.rotation.x = state.reduced ? 0 : .017*cos(phase*.917);
  });
}

// A shoal of horse mackerel hung by their tails. The darker back graduates
// through the mottled flank into an ivory belly, with a ridge of pale scutes.
function mackerel(b: Yard, index: number) {
  const rings = [
    [-.289,.004,.004],[-.274,.023,.018],[-.249,.036,.026],[-.219,.054,.033],
    [-.188,.062,.041],[-.152,.069,.043],[-.103,.073,.047],[-.046,.077,.05],
    [.018,.064,.046],[.072,.05,.035],[.119,.033,.023],[.154,.019,.016],[.177,.016,.013],
  ];
  const colors = index%3===0 ? [0x1d4557,0x367a8b,0xa1c5ba,0xe0e4d2] :
    [0x29445e,0x56899f,0xb3c2c6,0xede5c9];
  const curve = (y:number) => .016*sin(8*y+index*2);
  const meridians=14;
  for (let i=0;i<rings.length;i++) {
    const [y,w,d]=rings[i];
    for(let j=0;j<=meridians;j++){
      const a=TAU*j/meridians,k=sin(a);
      const shade= k<-.74?0:k<-.2?1:k<.72?2:3;
      const id=b.vertex([curve(y) + w*k,y,d*cos(a)],colors[shade],F.Glaze,j*.019,y,
        1.15+.111*cos(1.71*j+i*2)+.156*sin(i*1.71));
      if(i&&j)b.join(id-meridians-2,id-meridians-1,id,id-1);
    }
  }
  for (const s of [-1,1]) {
    const q=curve(.168);
    const points:P[]=[[q,.203,0],[q+s*.026,.219,-.003],[q+s*.054,.249,0],
      [q+s*.09,.271,.008],[q+s*.068,.217,.011],[q+s*.032,.183,.009],[q+s*.015,.154,.004]];
    for(let k=1;k<points.length;k++) b.fill([q,.161,0],points[k-1],points[k],k%2 ? 0x6b7980 : 0x879086,F.Glaze);
    for(let k=0;k<4;k++) {
      const w=(k+1)*.25;
      b.tube([q,.162,.004],[q+s*.087*w,.201+.067*w,.01],.002,.00071,ivory,4,F.Glaze);
    }
    const eye=curve(-.232) - .005;
    b.oval([eye,-.231,s*.032],.013,.014,.005,brass,8,F.Glaze);
    b.oval([eye,-.231,s*.037],.009,.01,.004,ink,8,F.Glaze);
    b.oval([eye-.003,-.228,s*.041],.0028,.0028,.0016,ivory,6,F.Glaze);
    b.wire([[curve(-.261)-.024,-.261,.021*s],[curve(-.279),-.279,.017*s],
      [curve(-.267)+.022,-.267,.017*s]],.0021,0x604541,4);
    const gills:P[] = [[curve(-.19)-.044,-.19,.033*s],[curve(-.171)-.016,-.171,.044*s],
      [curve(-.168)+.018,-.168,.044*s],[curve(-.204)+.045,-.204,.027*s]];
    b.wire(gills,.0039,0x79442c,5,F.Glaze);
    b.wire(gills.map(([x,y,z])=>[x,y+.007,z]),.0032,0xe5d4b0,5,F.Glaze);
    b.fill([curve(-.17),-.17,s*.047],[curve(-.058)+.053,-.058,s*.082],
      [curve(-.134)+.033,-.134,s*.044],0xa99871,F.Glaze);
    for(let k=0;k<14;k++){
      const y=-.14+k*.019,d=(.041+.006*sin(PI*k/14)-.025*(k/14)**3)*s;
      const x=curve(y)-.012+.007*sin(12*y);
      b.fill([x-.007,y-.004,d],[x+.001,y+.007,d+.004*s],[x+.006,y-.003,d],0xc5cabb,F.Glaze);
    }
  }
  const x=curve(-.068);
  b.fill([x-.071,-.129,0],[x-.122,-.009,.008],[x-.067,-.039,0],0x4c7681,F.Glaze);
  b.fill([x-.068,-.012,0],[x-.084,.091,.006],[x-.045,.073,0],0x516f7d,F.Glaze);
  for(let k=0;k<3;k++){
    b.loft(curve(.157),.149+.008*k,0,[[0,.023,.019],[.006,.022,.019]],rope,8);
  }
}

export function dryingRack(p: Port) {
  const rack = new Yard();
  const count = 8, spar = 3.351, z = -5.696;
  const ties: number[] = [];
  for (let i=0; i<count; i++) {
    const xx = 2.447+i*.313+.026*cos(i*7.93), yy = 2.387+.192*sin(i*3.46+.37);
    const scale = .929+.101*cos(i*3.54), yaw = .26*sin(i*2.713);
    const tail = .016*sin(8*.157+i*2)*scale;
    const x = xx+tail*cos(yaw);
    ties.push(x);
    // The hook stays fixed. Its line and the fish below it rock together.
    p.detail.wire([[x,3.292,-5.768],[x+.021,3.398,-5.769],[x+.031,3.407,-5.647],
      [x+.019,3.278,-5.64],[x,3.251,z]],.009,brass,5,F.Glaze);
    rack.tube([x,spar,z],[x,yy+.16*scale,z-tail*sin(yaw)],.0065,.006,rope,5);
    rack.place(xx,yy,z,yaw,()=>mackerel(rack,i),scale);
  }
  const fish = p.add(p.near,rack,"Mackerel and drying lines");
  const g = fish.geometry, pos = g.getAttribute("position");
  // A gust runs along the rack. Store two out-of-phase pendulum deflections
  // per vertex, keeping this one draw and the reflected silver flanks intact.
  const axes = [0, PI*.5].map(phase => {
    const delta = new Float32Array(pos.count*3);
    for(let v=0; v<pos.count; v++) {
      const i = Math.max(0,Math.min(count-1,Math.round((pos.getX(v)-2.447)/.313)));
      const offset = phase-.69*i+.248*sin(i*2.1);
      const dx = pos.getX(v)-ties[i], dy = pos.getY(v)-spar, dz = pos.getZ(v)-z;
      const roll = .033*sin(offset), pitch = .024*cos(offset+.26);
      const twist = .176*sin(offset-.52);
      delta[v*3] = -roll*dy + twist*dz;
      delta[v*3+1] = roll*dx - pitch*dz;
      delta[v*3+2] = pitch*dy - twist*dx;
    }
    return new T.BufferAttribute(delta,3);
  });
  g.morphAttributes.position = axes;
  g.morphTargetsRelative = true;
  if (g.boundingSphere) g.boundingSphere.radius += .09;
  fish.updateMorphTargets();
  p.ticks.push((t,state) => {
    const phase = t*2.84 + .167*sin(t*1.16);
    const gust = state.reduced ? 0 : .79+.21*cos(t*1.35-.3);
    const weights = fish.morphTargetInfluences!;
    weights[0] = gust*cos(phase);
    weights[1] = gust*sin(phase);
  });
}

// A sagging diamond net. The row below the corkline fans into a wider mesh,
// and slipped knots make a scalloped edge where the wet hemp takes the load.
export function seine(b:Yard, tint:number) {
  const rows=8, columns=19;
  function knot(i:number,j:number):P {
    const t=(i+(j%2)*.5)/columns, drop=j/rows;
    const sag=Math.max(0,sin(PI*t));
    return [
      -7.23+4.148*t+.073*drop*sin(t*11),
      .829-.123*sag-drop*(.447+.277*sag)+drop*.039*sin(t*31+j*.319),
      -4.474+.041*sin(9*t)-.138*drop*drop+.027*cos(j*1.17+i*.68),
    ];
  }
  for(let j=0;j<=rows;j++){
    const count=columns+1-j%2;
    for(let i=0;i<count;i++){
      const here=knot(i,j);
      if(!j) {
        b.tube([here[0],.855,-4.738],here,.011,.011,rope,5,F.Silk);
        if(i)b.tube(knot(i-1,0),here,.019,.019,rope,6,F.Silk);
        continue;
      }
      for(let u=0;u<2;u++){
        const col=i+j%2-u;
        if(col<0||col>=columns+j%2)continue;
        if(j>5&&i===13&&u===0)continue;
        b.tube(here,knot(col,j-1),.008,.007,(i+j)%3 ? 0xdbb87d : 0xa17f52,4,F.Silk);
      }
      if((i+2*j)%4===1)b.oval(here,.016,.014,.012,0xcba66c,5,F.Silk);
    }
  }
  for (let j=0;j<7;j++) {
    const [x,y,z]=knot(1+j*3,0);
    const dye=j%3===1 ? 0xd6cbab : tint;
    const r=.115+.011*sin(5.43*j);
    b.place(x,y-.131,z+.051,j*.41,()=>{
      b.loft(0,0,0,[[-.139,.035],[-.107,r*.73],[-.056,r*.959],[.011,r],[.082,r*.84],
        [.121,r*.434],[.143,.023]],dye,12,F.Glaze);
      for (const s of [-1,1]){
        const a=.649*s;
        b.wire([[0,.165,0],[sin(a)*r*.852,.082,cos(a)*r*.852],
          [sin(a)*r,0,cos(a)*r],[sin(a)*r*.836,-.082,cos(a)*r*.836],[0,-.146,0]],
          .0075,0xbe9c64,4,F.Silk);
      }
      b.loft(0,0,0,[[.123,.043],[.137,.038],[.152,.037]],0xb08a5d,8,F.Silk);
    });
  }
}
