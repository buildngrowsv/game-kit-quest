import type { Group, Material } from "three";
import { Yard, Finish as F, type P, TAU, sin, cos, ink, cedar, brass, seeded, neighbourhood } from "./shores/atelier";

// The strands spiral around one another and then around the timber. All the
// close work on the four piers shares a single near-field geometry buffer.
function mooring(b:Yard,x:number,z:number,h:number,r:()=>number) {
  for(let ply=0;ply<3;ply++){
    const line:P[]=[];
    for(let i=0;i<=153;i++){
      const a=TAU*(i/51+.45), twist=ply*TAU/3+13*a;
      const radius=.148+.008*sin(twist);
      line.push([x+sin(a)*radius,h-.214+i/51*.035+.009*cos(twist),z+cos(a)*radius]);
    }
    b.wire(line,.0102,[0xd9bf90,0xa97948,0xb69572][ply],4);
  }
  for(let j=0;j<7;j++){
    const a=TAU*r(),k=sin(a),m=cos(a);
    const start:P=[x+k*.124,h-.006,z+m*.124];
    b.fill(start,[x+k*.131-.007*m,h-.068,z+m*.131+.007*k],
      [x+k*.132,h-.29*r(),z+m*.132],0x2e2225);
    if(j<4)b.tube([x+k*.13,h-.078,z+m*.13],[x+k*.145,h-.078,z+m*.145],.016,.012,0x655949,6,F.Glaze);
    b.fill(start,[x+k*.061,h+.006,z+m*.061],[x+k*.101-.008*m,h+.005,z+m*.101+.008*k],0x372625);
  }
  for(let j=0;j<22;j++){
    const a=TAU*r(),k=sin(a),m=cos(a),y=.09+r()**2*.58;
    const width=.009+r()*.028;
    b.tube([x+k*.122,y,z+m*.122],[x+k*.166,y+.018,z+m*.166],
       width,width*.43,[0x797250,0x758279,0x8d9087,0xc9b491][j%4],7,F.Cut);
    b.tube([x+k*.164,y+.017,z+m*.164],[x+k*.168,y+.019,z+m*.168],width*.26,width*.28,ink,6);
  }
}

function oilShop(b:Yard,r:()=>number) {
  for(const [x,z,yaw,w] of [[-4.971,-8.344,.087,5.332],[4.811,-8.71,-.112,5.017]]){
    b.place(x,.856,z,yaw,()=>{
      for(const side of [-1,1])for(const y of [.92,1.518]){
        const cx=side*w*.23;
        b.board(cx,y,.234,w*.253,.043,.25,cedar);
        for(let i=-3;i<=3;i++){
          if(i===0||r()<.18)continue;
          const u=cx+i*.168;
          const height=.141+r()*.224,neck=height-.079;
          const color=[0x877e61,0x885338,0x206367,0xb5956d][Math.floor(4*r())];
          b.loft(u,y+.022,.273,[[0,.053],[.032,.067],[neck*.77,.057],[neck,.028],[height,.022]],
            color,9,F.Glaze);
          b.loft(u,y+.022,.273,[[height-.029,.025],[height-.019,.028],[height-.006,.023],[height+.01,.018]],brass,8,F.Glaze);
        }
      }
    });
  }
}

function irons(b:Yard) {
  b.place(-3.96,1.738,-5.27,.12,()=>{
    // A stake anvil with a beak, upset waist and timber base.
    b.loft(0,0,0,[[0,.169],[.093,.151],[.129,.154]],cedar,11,F.Grain);
    b.loft(0,.087,0,[[.0,.161],[.027,.162]],0x575858,12,F.Glaze);
    b.loft(0,.126,0,[[0,.157,.117],[.041,.149,.114],[.097,.076,.068],[.159,.099,.094],
      [.208,.164,.113],[.221,.169,.125]],0x57576a,8,F.Glaze);
    b.tube([-.128,.294,0],[-.335,.314,0],.072,.016,0x99a0a2,9,F.Glaze);
    b.board(0,.35,0,.374,.053,.179,0x7b7573,F.Glaze);
    b.tube([-.012,.448,0],[.34,.061,.103],.018,.024,cedar,9,F.Grain);
    b.beam([-.101,.396,-.02],[.041,.518,.009],.072,.061,0x8f949d,F.Glaze);
  });
  for(const x of [-3.363,-2.744]){
    b.board(x,1.756,-5.126,.124,.044,.198,cedar);
    for(const sign of [-1,1])b.beam([x,1.768,-5.126],[x,1.872,-5.126+sign*.065],.033,.029,brass,F.Glaze);
  }
}

function sword() {
  const b=new Yard();
  b.place(-3.296,1.829,-5.126,0,()=>{
    // A cutlass forged from four tapering bevels, with a rolled guard and a leather grip.
    const edge=(u:number,v:number):P=>[.96*u,.11*u**3+v*(1-u**5),0];
    for(const side of [-1,1])for(let i=0;i<16;i++){
      const a=i/16,c=(i+1)/16;
      const ridge=(u:number):P=>[.96*u,.11*u**3,.016*(1-u*u)*side];
      b.quad(edge(a,.055),edge(c,.055),ridge(c),ridge(a),0x87bccc,F.Glaze);
      b.quad(ridge(a),ridge(c),edge(c,-.051),edge(a,-.051),0xe9eddb,F.Glaze);
    }
    b.tube([-.313,0,0],[.008,0,0],.034,.028,cedar,10,F.Grain);
    for(let i=0;i<10;i++){
      const x=-.034-i*.029;
      b.tube([x,0,0],[x-.007,0,0],.035,.037,i%3?0x432729:brass,12,F.Glaze);
    }
    b.wire([[-.018,-.126,0],[0,.12,0],[-.079,.135,.015],[-.265,.092,.015],[-.319,0,0]],.021,brass,9,F.Glaze);
    b.oval([-.32,0,0],.041,.05,.05,brass,10,F.Glaze);
    b.oval([0,0,.037],.028,.037,.02,0x82eadc,12,F.Light);
  });
  return b;
}

export function dockwork(roots:Group[],surface:Material){
  const b=new Yard(),r=seeded(3197);
  for(const side of [-1,1])for(let i=0;i<4;i++)mooring(b,1.741*side,-.272-i*1.431,i?1.388:1.173,r);
  oilShop(b,r);
  const wood=b.mesh(surface,"Hemp lashings, limpet beds and shop shelves");
  const docks=roots.map(root=>neighbourhood(root,"Salt and iron",23));
  docks.forEach((dock,i)=>dock.add(i?wood.clone():wood));
  const forge=new Yard();
  irons(forge);
  const blade=sword().mesh(surface,"Tide-steel cutlass");
  docks[0].add(forge.mesh(surface,"Stake anvil, rounding hammer and display cradle"),blade);
  return (sold:boolean)=>{blade.visible=!sold;};
}
