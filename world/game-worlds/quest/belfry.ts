import * as T from "three";
import type { WorldContext } from "../../src/lib/game-studio/worlds/contract";
import { Yard, Finish as F, type P, brass, cedar, ink, ivory, light, pigment, seeded, TAU, sin, cos } from "./shores/atelier";
import { cable, lantern } from "./shores/port";
import { harbours } from "./chart";
import { type Journey, type Rules, openDoor } from "./voyage";

function loop(b: Yard, x:number, y:number, z:number, rx:number, ry:number, r:number, col:number, segments=26) {
  const v:P[]=[];
  for(let i=0;i<=segments;i++){
    const a=i*TAU/segments;
    v.push([x+rx*cos(a), y+ry*sin(a),z]);
  }
  b.wire(v,r,col,6,F.Glaze);
}
function spire(b:Yard, x:number,y:number,z:number,scale:number) {
  b.place(x,y,z,0,()=>{
    b.loft(0,0,0,[[0,.44],[.15,.53],[.34,.43],[.52,.26],[1.52,.09],[1.97,.016]],0x167778,8,F.Glaze);
    b.loft(0,0,0,[[.36,.45],[.43,.39],[.47,.34]],brass,12,F.Glaze);
    b.oval([0,1.43,0],.16,.25,.16,light,12,F.Light);
  },scale);
}

function masonry() {
  const b=new Yard(), rand=seeded(1033), slate=[0x455866,0x536675,0x414e5c,0x777778,0x4d606c];
  // Stepped, tidal stair. Missing stones leave channels for small boats.
  for(let i=0;i<41;i++){
    const a=(i-20)*TAU/41;
    if(Math.abs(a)<.82) continue;
    const drop=1.4*Math.pow(Math.abs(Math.cos(a*.5)),3);
    for(let j=0;j<4;j++){
      const y=-1.09+.416*j-drop+rand()*.076;
      b.place(0,y,0,a+((j%2)*.5)*TAU/41,()=>{
        b.board(0,0,4.66,.732,.392,1.34,slate[(i+j*4)%5],F.Cut);
        if(j===3) b.board(0,.21,4.65,.71,.08,1.39,0x5a9c86,F.Cut);
      });
    }
  }
  for(const side of [-1,1]){
    const x=side*3.58;
    b.loft(x,0,0,[[-1.4,1.27],[.26,1.36],[.66,1.12],[1.03,1.12],[1.25,.91]],0x354457,8,F.Cut);
    for(let j=0;j<14;j++){
      const y=1.22+j*.416, width=.886-.021*j;
      b.place(x,y,0,(rand()-.5)*.057,()=>{
        b.loft(0,0,0,[[0,width-.03],[.04,width],[.363,width],[.4,width-.04]],slate[(j+1)%5],8,F.Cut);
        if(j===2||j===11) b.loft(0,0,0,[[.019,width+.056],[.103,width+.09],[.159,width+.03]],brass,8,F.Glaze);
      });
    }
    b.loft(x,7,0,[[-.16,.65],[.06,.93],[.31,1.1],[.45,.93],[.57,.93]],0xb49e7b,8,F.Cut);
    spire(b,x,7.6,0,1.76);
    b.wire([[x,1.06,.91],[x,2,.82],[x,5.98,.59],[x,7,.65]],.077,0x30736c,8,F.Glaze);
    for(const k of [-1,1]) {
      b.wire([[x+k*.28,1.1,.83],[x+k*.27,5.6,.56],[x,6.46,.63]],.03,brass);
      b.beam([x,5.25,k*.46],[side*2.13,7.34,k*.46],.26,.21,cedar);
    }
    lantern(b,x,3.48,.97,.99,0x70fde3,true);
    b.place(x,5.22,.672,0,()=>loop(b,0,0,0,.42,.67,.049,brass));
    b.oval([x,5.22,.7],.17,.37,.11,light,10,F.Light);
    for(const i of [-1,1]) {
      const ax=side*2.61;
      b.beam([x,7.7,i*.42],[ax,8.46,i*.42],.31,.21,cedar);
      b.beam([ax,8.46,i*.42],[0,9.58,i*.42],.31,.23,cedar);
    }
    for(let i=0;i<19;i++) {
      const u=i/18, bx=side*4.82*u, by=9.9-2.63*u+.81*u**5;
      b.board(bx,by,0,.32,.13,2.27-1.07*u,0x1d6965,F.Glaze);
      for(const k of [-1,1])b.oval([bx,by-.03,k*(1.14-.536*u)],.088,.088,.086,brass,6);
    }
    cable(b,[x,6.91,.7],[0,7.17,.7],.93,.032);
    for(let i=0;i<8;i++) {
      const u=(i+.5)/8, px=x*(1-u),py=6.91+.26*u-3.72*u*(1-u);
      b.fill([px-.16,py,.69],[px+.16,py,.69],[px+.07,py-.38-rand()*.28,.78],i%2?0xeda342:0x93392f,F.Silk);
    }
    for(let i=0;i<12;i++) {
      const angle=rand()*TAU, dx=1.01*sin(angle), dz=cos(angle);
      b.oval([x+dx,.72+rand()*.51,dz],.09,.13,.09,ivory,6,F.Cut);
    }
  }
  b.board(0,7.38,0,8.9,.44,.8,cedar);
  b.board(0,7.61,0,9.14,.088,.95,brass,F.Glaze);
  b.board(0,7.12,0,8.8,.12,.88,0x306965,F.Glaze);
  for(let i=-9;i<=9;i++)b.oval([i*.46,7.38,.4],.059,.059,.07,brass,8,F.Glaze);
  spire(b,0,9.72,0,1.16);
  loop(b,0,8.45,.52,.77,.74,.087,brass);
  for(let i=0;i<16;i++){
    const a=i*TAU/16;
    b.tube([.16*sin(a),8.45+.16*cos(a),.52],[.69*sin(a),8.45+.69*cos(a),.52],.065,.022,ivory,5,F.Light);
  }
  return b;
}

function bronzeCasting(bronze:T.Material, inlay:T.Material) {
  const bell=new T.Group();
  const profile=[
    [.04,2.51],[.41,2.48],[.63,2.39],[.81,2.22],[.91,1.98],[.94,1.52],
    [1.01,1.08],[1.16,.63],[1.39,.30],[1.64,.11],[1.64,.03],[1.41,-.02],
    [1.27,.07],[1.03,.42],[.84,.91],[.77,1.48],[.68,2],[.55,2.18],[.04,2.24],
  ].map(([x,y])=>new T.Vector2(x,y)).reverse();
  const shell=new T.Mesh(new T.LatheGeometry(profile,88),bronze);
  shell.castShadow=true;shell.receiveShadow=true;shell.name="The fourth voice";bell.add(shell);
  const b=new Yard();
  for(const [h,r] of [[.05,1.66],[.18,1.55],[.64,1.18],[.73,1.153],[1.75,.949],[1.95,.94],[2.27,.797]]){
    const path:P[]=[];
    for(let i=0;i<=64;i++)path.push([r*sin(i*TAU/64),h,r*cos(i*TAU/64)]);
    b.wire(path,.039,brass,7,F.Glaze);
  }
  for(let i=0;i<16;i++){
    b.place(0,0,0,i*TAU/16,()=>{
      const col=i%4===0?0x8cfff0:brass;
      b.wire([[0,.82,1.12],[-.16,1.27,.975],[0,1.7,.95],[.16,1.27,.975],[0,.82,1.12]],.031,brass);
      b.oval([0,1.27,1.003],.062,.19,.049,col,10,i%4===0?F.Spark:F.Glaze);
      b.oval([0,.376,1.366],.067,.067,.067,brass,9,F.Glaze);
      b.wire([[-.267,.41,1.286],[0,.547,1.245],[.267,.41,1.286]],.027,brass);
    });
  }
  b.loft(0,0,0,[[2.39,.56],[2.6,.42],[2.68,.21]],brass,22,F.Glaze);
  loop(b,0,2.89,0,.41,.4,.116,0x6d4527);
  b.loft(0,0,0,[[-.33,.067],[-.24,.17],[-.13,.24],[.11,.19],[.22,.086],[2.47,.068]],ink,18,F.Glaze);
  bell.add(b.mesh(inlay,"Name filigree"));
  return bell;
}

function keepsake(id:number,key:boolean) {
  const b=new Yard();
  if(id===1&&key) {
    loop(b,0,.41,0,.271,.261,.055,brass,52);
    loop(b,0,.41,0,.184,.174,.02,ivory);
    for(let i=0;i<24;i++){
      const a=i*TAU/24;
      b.tube([.196*cos(a),.41+.185*sin(a),0],[.233*cos(a),.41+.226*sin(a),0],.007,.014,0x60847c,7,F.Glaze);
      for(const side of [-1,1]){
        const z=side*.055;
        b.oval([.269*cos(a),.41+.258*sin(a),z],.011,.012,.007,0xc59862,8,F.Glaze);
      }
    }
    for(let i=0;i<4;i++) {
      const a=i*TAU/4;
      b.oval([.255*cos(a),.41+.245*sin(a),0],.067,.062,.069,0x2fe7c4,12,F.Light);
    }
    b.loft(0,0,0,[[-.72,.072],[-.6,.062],[-.53,.081],[-.45,.058],[-.01,.061],[.01,.114],[.07,.11],[.136,.07]],brass,16,F.Glaze);
    for(const y of [-.684,-.57,-.314,-.107,-.058,.031]){
      b.loft(0,y,0,[[0,.071],[.01,.083],[.021,.073]],0x50837e,19,F.Glaze);
    }
    for(let i=0;i<9;i++)b.place(0,0,0,i*TAU/9,()=>{
      b.wire([[0,-.276,.06],[.014,-.223,.063],[0,-.125,.06]],.0057,ivory,5,F.Glaze);
    });
    // Wards cut clear of the stops on the lock's two concentric rings.
    b.board(.141,-.431,0,.247,.111,.069,brass,F.Glaze);
    for(const [x,w,length] of [[.098,.058,.192],[.163,.047,.119],[.241,.074,.222]]){
      b.board(x,-.476-length*.5,0,w,length,.068,brass,F.Glaze);
      for(const side of [-1,1])b.board(x,-.476-length*.5,side*.036,w*.42,length*.88,.005,0x7d582d,F.Glaze);
      b.tube([x,-.472-length,-.035],[x,-.472-length,.035],w*.5,w*.5,brass,9,F.Glaze);
    }
  } else if(id===1) {
    loop(b,0,0,0,.461,.461,.072,brass,48);loop(b,0,0,.045,.42,.42,.017,ivory,48);
    loop(b,0,.585,0,.13,.13,.033,brass);
    b.oval([0,0,0],.455,.455,.046,0x19374a,32,F.Glaze);
    for(let i=0;i<32;i++){
      const a=i*TAU/32,k=i%4===0?.268:.35;
      b.tube([k*sin(a),k*cos(a),.057],[.403*sin(a),.403*cos(a),.057],.008,.012,ivory,5,F.Light);
      if(i%4===0){
        const p:P=[.243*sin(a),.243*cos(a),.06];
        b.fill([0,0,.069],p,[.083*sin(a+.38),.083*cos(a+.38),.06],brass,F.Glaze);
        b.fill([0,0,.069],p,[.083*sin(a-.38),.083*cos(a-.38),.06],0x487c81,F.Glaze);
      }
    }
    for(const k of [-1,1]) {
      b.fill([-.066,.02,.07],[.066,-.02,.07],[.12*k,.33*k,.07],k===1?0xf94528:ivory,F.Glaze);
    }
    b.oval([0,0,.078],.044,.044,.024,brass);
  } else if(id===2) {
    const pts:P[]=[[0,.66,0],[.49,.2,-.12],[0,-.53,0],[-.49,.2,-.12],[0,.66,0]];
    for(let i=0;i<4;i++){
      b.fill(pts[i],pts[i+1],[0,.18,.08],[0xffc55f,0xef4745,0xdc365f,0x2b9e9c][i],F.Silk);
      b.wire([pts[i],[0,.18,.096]],.016,ivory);
    }
    b.wire(pts,.018,ink);
    b.wire([[0,-.53,0],[.06,-.65,0],[.18,-.73,0],[.28,-.85,0],[.16,-1,0]],.011,ivory);
    for(let j=0;j<2;j++)b.fill([.16,-.73,0],[j?.31:0,-.76,0],[j?.31:0,-.63,0],0xe23b45,F.Silk);
  } else {
    b.loft(0,0,0,[[-.39,.27],[-.33,.28],[-.24,.37],[.3,.435],[.36,.438],[.385,.41],[.32,.39],[-.185,.312]],0xf8e2b5,36,F.Glaze);
    b.loft(0,.36,0,[[-.024,.45],[.01,.448]],0xa9682d,36,F.Glaze);
    for(let i=0;i<16;i++)b.place(0,0,0,i*TAU/16,()=>{
      b.oval([0,.09,.403],.059,.127,.022,i%2?0x1d6378:0xba4124,10,F.Glaze);
    });
    loop(b,.491,.035,0,.21,.236,.056,ivory);
  }
  return b;
}

export function createBelfry(ctx:WorldContext, rules:Rules, map:T.Texture) {
  const work=pigment(), tower=new T.Group(), props=new T.Group();
  map.colorSpace=T.SRGBColorSpace;map.wrapS=T.RepeatWrapping;map.repeat.set(3,1);
  const bronze=new T.MeshStandardMaterial({map,bumpMap:map,bumpScale:.043,metalness:.38,roughness:.45,
    side:T.DoubleSide,color:0xffedc4,emissive:0x301509,emissiveIntensity:.42});
  tower.position.set(0,0,-5);tower.name="The Hollow";
  const masonryMesh=masonry().mesh(work.material,"The drowned stair");
  masonryMesh.castShadow=masonryMesh.receiveShadow=true;
  const bell=bronzeCasting(bronze,work.material);
  const links=new Yard();
  for(let i=0;i<25;i++){
    links.place(0,0,0,i%2?Math.PI*.43:0,()=>loop(links,0,i*.281,0,.09,.189,.039,brass,12));
  }
  const chain=links.mesh(work.material,"Hoist");
  const falling=new T.BufferGeometry(),rand=seeded(967);
  const runoff=Array.from({length:340},()=>[TAU*rand(),.86+rand()*.37,.61+rand()*.7,rand()]);
  const drops=new T.Float32BufferAttribute(new Float32Array(runoff.length*6),3);
  drops.setUsage(T.DynamicDrawUsage);
  falling.setAttribute("position",drops);
  const spray=new T.LineSegments(falling,new T.LineBasicMaterial({
    color:0xb2e4ee,depthWrite:false,transparent:true,opacity:.82,
  }));
  spray.frustumCulled=false;spray.name="Water leaving the foundry lip";
  // Keep the iron above the lintel out of sight as it winds around the drum.
  chain.geometry.computeBoundingBox();
  const glow=new T.PointLight(0x5effe2,18,9,2);glow.position.set(0,.44,1.6);
  tower.add(masonryMesh,bell,chain,glow,spray);
  const lanterns=new Yard();
  for(let i=0;i<3;i++)lantern(lanterns,(i-1)*.69,0,0,.91,[0x7bfff4,0xff90d1,0xff8126][i],true);
  const light=lanterns.mesh(work.material,"The open door");
  tower.add(light);
  const gifts=[1,2,3].map(i=>keepsake(i,rules.key).mesh(work.material,"Keepsake "+i));
  props.add(...gifts);ctx.scene.add(props,tower);
  let lift=-2.91, first=true, outOfWater=8;
  return {
    root:tower,props,
    update(s:Journey,t:number,dt:number){
      work.clock.value=t;
      const raised=s.ending==="raised"||s.ending==="choir";
      const dest=raised?2.52:s.page==="choice"?-.41:s.ending==="quiet"?-3.8:-2.91;
      lift=first||s.reduced?dest:T.MathUtils.damp(lift,dest,1.07,dt);
      if(!raised)outOfWater=0;
      if(lift>0)outOfWater+=dt;
      first=false;
      bell.position.y=lift;bell.rotation.z=raised?.095*sin(t*2):.024*sin(t*.65);
      bell.rotation.y=.12*sin(t*.32);
      spray.visible=raised&&lift>.025&&outOfWater<6.5&&!s.reduced;
      if(spray.visible){
        const wet=Math.exp(-outOfWater*.52);
        const n=Math.ceil(runoff.length*Math.sqrt(wet));
        const rock=bell.rotation.z;
        for(let i=0;i<n;i++){
          const [a,w,k,seed]=runoff[i];
          const age=(t*(1.18+.25*k)+seed)%1;
          const r=1.633+age*age*.39*w;
          const x=sin(a)*r,z=cos(a)*r;
          const y=Math.max(-.08,lift+rock*x-age*age*3.68);
          drops.setXYZ(i*2,x,y,z);
          drops.setXYZ(i*2+1,x+.022*sin(a),Math.max(-.1,y-(.066+.44*age)*w),z+.017*cos(a));
        }
        falling.setDrawRange(0,n*2);drops.needsUpdate=true;
        spray.material.opacity=.27+.57*wet;
      }
      bronze.roughness=.27+.17*T.MathUtils.smoothstep(outOfWater,0,6);
      chain.position.y=lift+3.1;
      chain.geometry.setDrawRange(0,Math.max(0,Math.ceil((7.24-chain.position.y)/.281))*12*6*6);
      glow.intensity=(raised?29:18)+sin(t*2.11)*3;
      light.visible=openDoor(s,rules);
      light.position.set(0,1.11+.17*sin(t),1.57);
      props.visible=s.page==="offer";
      if(props.visible){
        const h=harbours[s.port];props.position.set(h.x+Math.sin(h.yaw)*1.16,2.91+.071*sin(t*2),h.z+Math.cos(h.yaw)*1.16);
        props.rotation.set(.15*sin(t),h.yaw+sin(t*1.7)*.95,.14*sin(t*2.27));
        props.scale.setScalar(.81);
        gifts.forEach((gift,i)=>gift.visible=i===s.port-1);
      }
    },
    dispose(){
      for(const group of [tower,props]){
        group.traverse(obj=>{if(obj instanceof T.Mesh)obj.geometry.dispose();});group.removeFromParent();
      }
      spray.material.dispose();falling.dispose();
      bronze.dispose();map.dispose();work.material.dispose();
    },
  };
}
