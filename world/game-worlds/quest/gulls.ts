import * as T from "three";

// Local forward is -Z. A single bird has a lofted belly and neck, curved
// primaries and overlapping tail feathers, and is instanced along the sound.
type P=[number,number,number];
function herringGull(){
  const position:number[]=[],colour:number[]=[],index:number[]=[];
  const chalk=0xe7ebeb, lead=0x728091, tip=0x202734;
  function point(xyz:P,hex:number){
    const c=new T.Color(hex);
    position.push(...xyz);colour.push(c.r,c.g,c.b);return position.length/3-1;
  }
  const tube=(stations:[number,number,number,number][],paint:number,n=10)=>{
    for(let i=0;i<stations.length;i++){
      const [z,y,w,h]=stations[i];
      for(let j=0;j<=n;j++){
        const a=j*2*Math.PI/n;
        const id=point([Math.sin(a)*w,y+Math.cos(a)*h,z],
          paint===chalk&&i>=3&&Math.cos(a)>.29?lead:paint);
        if(i&&j)index.push(id-n-2,id-1,id,id-n-2,id,id-n-1);
      }
    }
  };
  tube([[-.241,.041,.004,.013],[-.212,.054,.045,.049],[-.168,.053,.05,.057],
    [-.114,.024,.051,.063],[-.056,.003,.074,.074],[.014,0,.079,.075],
    [.108,-.012,.067,.051],[.168,-.016,.032,.026],[.213,-.018,.004,.002]],chalk);
  tube([[-.308,.034,.001,.003],[-.292,.049,.011,.011],[-.223,.047,.017,.018]],0xf6b039,7);
  function quill(from:P,mid:P,to:P,width:number,hex:number){
    const near=point(from,hex),end=point(to,hex);
    const a=point([mid[0]+width,mid[1],mid[2]],hex);
    const b=point([mid[0]-width,mid[1]-.006,mid[2]],hex);
    const c=point([mid[0],mid[1]+.009,mid[2]],hex);
    index.push(near,a,c,near,c,b,a,end,c,c,end,b);
  }
  for(let j=-4;j<=4;j++){
    quill([j*.006,.012,.118],[j*.015,.002,.227],[j*.022,-.018,.314-.003*Math.abs(j)],.022,chalk);
  }
  for(const side of [-1,1]){
    let previous:number[]=[];
    for(const [span,y,leading,trailing] of [[.037,.028,-.095,.12],[.125,.059,-.097,.12],
      [.249,.061,-.061,.126],[.361,.04,-.093,.106],[.458,.016,-.064,.099],
      [.567,.002,.009,.116],[.637,-.013,.078,.139],[.677,-.016,.138,.145]]){
      const next:number[]=[];
      for(const [v,rise]of [[0,0],[.19,.012],[.56,.008],[1,-.001],[.47,-.006],[0,0]]){
        const paint=span>.54?(v>.93?chalk:tip):v>.93?chalk:lead;
        const id=point([side*span,y+rise,leading+(trailing-leading)*v],paint);
        const k=next.length;
        if(k&&previous.length)index.push(previous[k-1],previous[k],id,previous[k-1],id,id-1);
        next.push(id);
      }
      previous=next;
    }
    for(let j=0;j<8;j++){
      const u=j/7;
      quill([side*(.313+.177*u),.026,.008],[side*(.386+.209*u),.004,.074+.032*u],
        [side*(.451+.237*u),-.009,.122+.049*u],.021,j>3?tip:lead);
    }
  }
  const geometry=new T.BufferGeometry();
  geometry.setAttribute('position',new T.Float32BufferAttribute(position,3));
  geometry.setAttribute('color',new T.Float32BufferAttribute(colour,3));
  geometry.setIndex(index);geometry.computeVertexNormals();
  return geometry;
}

export function flock(random:()=>number){
  const groups=[
    [-64,46,15,6,1.32], [-6,-9,14,4,-1.18],
    [-51,-5,6,3,.18], [28,18,9,4,-2.6], [17,-59,10,4,2.68],
  ];
  const birds=groups.flatMap(([x,z,y,n,angle])=>Array.from({length:n},(_,i)=>{
    const r=11+random()*13,heading=angle+i*.12;
    const drift=2.3*i;
    return {x:x-Math.sin(heading)*r+drift,z:z-Math.cos(heading)*r-drift,
      height:y+3.7*random(),r,heading,velocity:(4.1+random()*2.61)/r,phase:random()*Math.PI*2,
      startled:-100,scale:.84+random()*.29};
  }));
  const geometry=herringGull();
  const angles=new T.InstancedBufferAttribute(new Float32Array(birds.length*2),2);
  geometry.setAttribute("flap",angles.setUsage(T.DynamicDrawUsage));
  const material=new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide,color:0xc4cbd2});
  material.onBeforeCompile=shader=>{
    shader.vertexShader="attribute vec2 flap;\n"+shader.vertexShader.replace('#include <begin_vertex>',`
      #include <begin_vertex>
      float side=sign(position.x);
      float span=abs(position.x);
      if(span>.076){
        float fore=min(.284,span-.076);
        float tip=max(0.,span-.36);
        transformed.x=side*(.076+fore*cos(flap.x)+tip*cos(flap.y));
        transformed.y+=fore*sin(flap.x)+tip*sin(flap.y);
        transformed.z+=tip*.14*max(0.,-flap.y);
      }
    `);
  };
  const mesh=new T.InstancedMesh(geometry,material,birds.length);
  mesh.instanceMatrix.setUsage(T.DynamicDrawUsage);
  mesh.name="Herring gulls above the approaches";
  mesh.frustumCulled=false;
  const pose=new T.Object3D();
  return {
    birds:mesh,
    startle(x:number,z:number,time:number){
      for(const b of birds){
        const a=b.heading+time*b.velocity;
        const d=Math.hypot(x-b.x-Math.sin(a)*b.r,z-b.z-Math.cos(a)*b.r);
        if(d<39&&time>b.startled+2)b.startled=time+d/110;
      }
    },
    update(time:number){
      for(let i=0;i<birds.length;i++){
        const b=birds[i], a=b.heading+time*b.velocity, arc=a*2+b.phase;
        const k=Math.max(0,time-b.startled);
        const flare=k<9?Math.min(1,2.6*k)*Math.exp(-k*.51):0;
        const glide=T.MathUtils.smoothstep(Math.sin(time*1.35+b.phase),-.67,.73);
        const stroke=.079+.66*Math.max(glide,flare),cycle=time*11.3+b.phase;
        angles.setXY(i,.082+stroke*Math.sin(cycle),-.109+stroke*1.49*Math.sin(cycle-.68));
        pose.position.set(b.x+Math.sin(a)*b.r,b.height+Math.sin(arc)*1.93+flare*2.47,
          b.z+Math.cos(a)*b.r);
        pose.rotation.set(.093*Math.cos(arc)+flare*.218,a-Math.PI/2,.162+.173*Math.sin(a+b.phase),"YXZ");
        pose.scale.setScalar(b.scale);pose.updateMatrix();mesh.setMatrixAt(i,pose.matrix);
      }
      mesh.instanceMatrix.needsUpdate=angles.needsUpdate=true;
    },
    dispose(){mesh.dispose();mesh.geometry.dispose();mesh.material.dispose();},
  };
}
