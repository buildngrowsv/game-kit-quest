import { type P, Yard, Finish as F, PI, TAU, sin, cos, brass, cedar, ink, light, oak, seeded } from "./atelier";
import { type Port, cable, lantern } from "./port";

const slate = [0x334153,0x33485a,0x486173,0x4b6473,0x395466];
const basalt = 0x546370;
const beam = 0x573634;

// Steep, sea-facing gables with lapped courses, projecting drip boards,
// wind-braced trusses and a ridge of stone coping.
function pitch(b:Yard,w:number,d:number,h:number,rise:number) {
  const r=w*.5+.28;
  const ridge:P=[0,h+rise,.34];
  for(const s of [-1,1]){
    b.fill([0,h+rise,.052],[s*w*.5,h,.052],[0,h-.036,.052],0x768186,F.Plaster);
    b.fill([0,h+rise,-d],[s*w*.5,h,-d],[0,h-.031,-d],0x768186,F.Plaster);
    const tile=(u:number,v:number,lift:number):P=>[s*u*r,h+rise*(1-u)+lift,.38-v*(d+.77)];
    for(let i=0;i<9;i++){
      const u=i/9, v=(i+1)/9;
      b.quad(tile(u,0,0),tile(u,1,0),tile(v,1,.055),tile(v,0,.055),slate[(i*3+1)%5],F.Cut);
      b.quad(tile(v,0,0),tile(v,0,.055),tile(v,1,.055),tile(v,1,0),ink,F.Cut);
    }
    b.beam(tile(1,0,-.092),tile(1,1,-.092),.17,.18,beam);
    b.beam(ridge,tile(1,0,-.075),.19,.215,beam);
    b.beam(tile(0,1,0),tile(1,1,-.075),.135,.163,cedar);
    b.beam([0,h,.167],[s*w*.305,h+rise*.333,.167],.105,.117,oak);
    b.beam([s*w*.495,h-.65,.127],[s*w*.3,h+.031,.127],.107,.098,beam);
  }
  b.beam([0,h+rise+.033,.46],[0,h+rise+.033,-d-.46],.193,.173,0x566477,F.Cut);
  b.beam([0,h,.199],[0,h+rise,.199],.129,.178,beam);
  b.board(0,h,.176,w+.46,.184,.206,cedar);
}

function griddedLight(b:Yard,x:number,y:number,z:number,w:number,h:number,hot:boolean){
  b.board(x,y,z,w+.16,h+.15,.135,ink);
  b.board(x,y,z+.081,w,h,.045,hot?0xffbf66:0xff8733,hot?F.Spark:F.Light);
  b.board(x,y+h*.03,z+.129,w+.06,.055,.065,beam);
  b.beam([x,y-h*.5,z+.124],[x,y+h*.5,z+.124],.067,.061,beam);
  b.board(x,y-h*.5-.061,z+.109,w+.32,.145,.323,cedar);
}

function netLoft(p:Port,x:number,z:number,y:number,yaw:number,w:number,d:number,tall:boolean){
  const b=p.skyline, h=tall?3.87:2.996;
  b.place(x,y,z,yaw,()=>{
    // The drying floor rides on a pair of cross-braced bent frames. Water
    // can be seen between the piers when sailing past the end wall.
    for(const sign of [-1,1])for(const v of [.46,-d+.31]){
      const xx=sign*w*.445;
      b.tube([xx,-y-.67,v],[xx,.16,v],.172,.132,beam,7,F.Grain);
      b.beam([xx,-1.21,v],[xx-sign*1.25,-.09,v],.139,.135,oak);
      b.beam([xx,.133,v],[xx,.119,-d],.211,.193,cedar);
    }
    b.board(0,.093,.46,w+.23,.245,.27,beam);
    b.board(0,.249,-d*.4,w+.51,.16,d+.928,cedar);
    b.board(0,h*.5+.122,-d*.5,w,h-.225,d,tall ? 0xb09e8c : 0x9c9283,F.Plaster);
    for(const s of [-1,1]){
      b.beam([s*w*.487,.242,.028],[s*w*.487,h,.028],.144,.143,cedar);
      griddedLight(b,s*w*.237,1.698,.045,w*.208,1.107,s===1);
      b.place(s*w*.5,.218,-d*.5,s*PI*.5,()=>{
        griddedLight(b,0,1.395,.031,.786,1.037,false);
      });
      b.beam([s*w*.488,.281,.927],[s*w*.488,1.089,.927],.081,.084,oak);
      b.board(s*w*.376,1.089,.927,w*.274,.092,.108,cedar);
      b.tube([s*w*.482,.217,.922],[s*w*.482,-1.17,.914],.08,.048,cedar,6);
    }
    pitch(b,w,d,h,tall?2.269:1.817);
    const chimney=w*.254;
    b.board(chimney,h+.61,-d*.58,.47,2.69,.517,basalt,F.Cut);
    b.board(chimney,h+1.941,-d*.58,.615,.193,.666,ink,F.Cut);
    if(tall)griddedLight(b,0,h+.577,.113,.55,.761,true);
  });
  const v=sin(yaw),u=cos(yaw);
  p.fx.glow(x+w*.237*u+.225*v,y+1.71,z+.225*u-w*.237*v,2.934,light);
  p.fx.vent(x+w*.254*u-d*.58*v,y+h+2.04,z-d*.58*u-w*.254*v);
}

function watch(p:Port){
  const b=p.skyline, x=-15.488, y=17.479, z=-26.493, yaw=-.721;
  b.place(x,y,z,yaw,()=>{
    // A standing lookout holds a long glass to the southern horizon. The
    // back window silhouettes her when the brazier is lit.
    b.board(0,-.31,0,4.883,.921,4.112,basalt,F.Cut);
    b.board(0,.133,0,5.358,.243,4.717,cedar);
    b.board(0,1.924,-1.217,4.121,3.575,1.39,0x899798,F.Cut);
    griddedLight(b,0,1.805,-.499,2.814,2.491,true);
    for(const side of [-1,1]){
      b.board(side*1.794,1.969,.453,.52,3.537,1.997,0x697988,F.Cut);
      b.board(side*1.838,.469,1.568,.899,.737,.722,basalt,F.Cut);
      b.beam([side*1.86,.371,1.637],[side*1.86,3.917,1.637],.259,.275,beam);
      b.beam([side*2.145,.019,1.549],[side*1.298,-2.076,1.134],.27,.229,oak);
      b.beam([side*2.142,.233,2.167],[side*2.142,1.143,2.167],.099,.118,beam);
      b.beam([side*2.142,1.143,2.167],[side*2.142,1.143,-1.79],.089,.089,beam);
    }
    for(let j=0;j<14;j++){
      const a=j*PI/14,c=(j+1)*PI/14;
      const v=(u:number,r:number):P=>[cos(u)*r,2.035+sin(u)*r,1.565];
      b.quad(v(a,1.46),v(a,1.893),v(c,1.893),v(c,1.46),j%2?0x8195a4:0x596f79,F.Cut);
      b.quad(v(a,1.456),v(c,1.456),[1.456*cos(c),2.035+1.456*sin(c),.664],
        [1.456*cos(a),2.035+1.456*sin(a),.664],basalt,F.Cut);
    }
    b.place(0,0,1.576,0,()=>pitch(b,4.287,3.689,3.664,2.361));
    b.place(-.55,.25,1.423,-.29,()=>{
      for(const side of [-1,1]){
        b.tube([side*.117,.005,side*.063],[side*.083,.827,0],.074,.101,ink,6);
        b.loft(side*.12,.039,side*.063,[[0,.082,.151,.039],[.096,.087,.121]],beam,7);
      }
      b.loft(0,0,0,[[.669,.338,.197],[.986,.218,.123],[1.352,.276,.141],[1.451,.141,.107]],
        0x944b28,9,F.Silk);
      b.loft(0,1.411,0,[[0,.065,.081],[.141,.103,.106],[.257,.087,.089]],0x965331,8);
      b.loft(0,1.643,0,[[0,.203,.207],[.057,.148,.153],[.162,.018,.018]],tileGreen,9,F.Silk);
      for(const s of [-1,1]){
        b.tube([s*.213,1.34,0],[s*.244,1.205,.193],.081,.07,0x944b28,7,F.Silk);
        b.tube([s*.244,1.205,.193],[s*.064,1.547,.351+s*.165],.076,.044,0x944b28,7,F.Silk);
      }
      b.tube([.052,1.565,.081],[.053,1.621,1.112],.034,.073,brass,8,F.Glaze);
    });
    b.beam([0,5.827,-.264],[0,6.799,-.264],.059,.067,ink);
    b.fill([0,6.677,-.264],[.733,6.533,-.264],[0,6.433,-.264],brass,F.Glaze);
    lantern(b,.437,1.522,.924,2.12,0xffba51);
    b.beam([.437,2.11,.924],[.437,3.671,.924],.075,.074,ink);
  });
  p.fx.glow(x-.29,y+1.635,z+1.248,5.26,light);
}
const tileGreen=0x246070;

// Switchbacks over timber trestles wrap the outer face of the basalt.
// Landings carry a lamp so the route can be followed from the water.
function beaconSteps(p:Port) {
  const b=p.skyline;
  const turns:P[]=[[-16.98,2.47,-16.52],[-11.54,5.256,-17.77],[-17.51,8.467,-19.182],
    [-11.969,11.319,-20.81],[-17.378,14.406,-22.449],[-15.932,17.721,-24.84]];
  for(let i=1;i<turns.length;i++){
    const a=turns[i-1],c=turns[i], dx=c[0]-a[0],dy=c[1]-a[1],dz=c[2]-a[2];
    const span=Math.hypot(dx,dz),n=Math.ceil(dy/.21);
    const local=(f:number,h:number,offset:number):P=>[a[0]+f*dx+offset*dz/span,a[1]+f*dy+h,a[2]+f*dz-offset*dx/span];
    const edge=dx<0?1:-1;
    b.beam(local(0,-.26,0),local(1,-.26,0),1.07,.242,beam);
    b.beam(local(0,.81,edge*.48),local(1,.81,edge*.48),.079,.093,cedar);
    for(let j=0;j<n;j++){
      const t=j/n;
      b.beam(local(t,-.071,-.524),local(t,-.071,.524),span/n+.057,.145,oak);
      if(j%4===0){
        b.beam(local(t,-.288,edge*.481),local(t,.917,edge*.481),.091,.093,beam);
      }
      if(j%8===0) {
        const foot=local(t,-.225,0);
        b.tube([foot[0]-.031,1.361,foot[2]-.067],foot,.174,.109,beam,6,F.Grain);
        b.beam(local(t,-.289,.418),[foot[0],foot[1]-1.444,foot[2]-1.04],.111,.117,oak);
      }
    }
    b.board(a[0],a[1]-.15,a[2],1.445,.247,1.231,cedar);
    const lamp=local(0,1.426,edge*.54);
    const post=local(0,-.142,edge*.54);
    b.tube(post,lamp,.089,.067,cedar,7,F.Grain);
    lantern(b,...lamp,1.03,light);
    p.fx.glow(lamp[0],lamp[1],lamp[2]+.11,2.106,light);
    if(i===2)cable(b,lamp,[-15.382,6.974,-13.938],.812,.039,ink,10);
  }
}

export function lookout(p:Port) {
  if(p.kind!=="reef")return;
  watch(p);
  netLoft(p,-17.048,-15.316,1.729,-.81,4.627,3.695,true);
  netLoft(p,-11.568,-9.261,.926,-.42,4.05,2.798,false);
  netLoft(p,13.654,-10.52,1.604,.471,4.935,3.712,false);
  netLoft(p,17.911,-16.196,2.786,.961,4.311,3.51,true);
  beaconSteps(p);
  const b = p.skyline, rand = seeded(9071);
  for(const side of [-1,1]){
    const a:P=[7.254*side,.794,-6.699],c:P=[14.061*side,side<0?1.139:1.873,-10.126];
    const post=(u:number,dy:number):P=>[a[0]+u*(c[0]-a[0]),a[1]+u*(c[1]-a[1])+dy,a[2]+u*(c[2]-a[2])];
    b.beam(a,c,.947,.166,oak);
    for(let i=0;i<=9;i++){
      const q=post(i/9,.853+rand()*.117);
      const bottom=post(i/9,-3.12);
      bottom[0]+=.17*side;
      b.tube(bottom,q,.127,.085,cedar,7,F.Grain);
      if(i>0)cable(b,post((i-1)/9,.794),post(i/9,.794),.153,.025,0xb67f44,5);
      if(i===2||i===7){
        lantern(b,q[0],q[1]+.281,q[2],.925,light);
        p.fx.glow(q[0],q[1]+.281,q[2]+.071,1.61,light);
      }
    }
  }
}
