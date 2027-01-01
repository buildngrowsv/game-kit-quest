// Folded slate on the western arm of the sound. Each bed is a closed,
// eroded contour. Skerries share the same joint direction as the cliff
// that shed them. All land lies beyond the navigable outer shoal.
type RidgeBuffers = {xyz:number[];faces:number[];ledges:number[]};
export function outcrops({xyz,faces,ledges}:RidgeBuffers,random:()=>number){
  const {sin,cos,PI}=Math;
  function stack(x:number,z:number,span:number,depth:number,rise:number,tilt:number,bedding:number){
    const rings=rise>10?18:rise>4?10:6;
    const steps=rise>10?39:rise>4?25:14;
    const base=xyz.length/3, stride=steps+1;
    const salt=random()*2*PI;
    const crease=sin(salt)*.194+.192;
    const skirt=3.2;
    for(let i=0;i<=rings;i++){
      const t=i/rings;
      const thickness=.8+.21*(1-t);
      const r=thickness*(1-Math.pow(t,1.92)*.94);
      for(let j=0;j<=steps;j++){
        const a=2*PI*j/steps;
        const s=sin(a),c=cos(a);
        const joint=.24*sin(3*a+salt)+.102*cos(7*a+t*.7)+.065*cos(11*a+salt+t)+.039*sin(17*a+t);
        const grit=.05*sin(t*39+joint*4+a*3)+.054*cos(t*14+joint*8+salt);
        const split=Math.pow(Math.max(0,cos(a*5-1.34*t+salt)),7)*(.132+.085*sin(t*21+salt));
        const up=t*t*(1+cos(a*4+salt))*.064;
        const radius=r*(1+joint+grit-split);
        const cross=span*(c*radius+tilt*t);
        const along=depth*(s*radius-.25*t);
        const height=(rise+skirt)*t-skirt+rise*(crease*c*r+up+.021*sin(7*a+2*t)+grit*.27);
        const east=x+cross*cos(bedding)+along*sin(bedding);
        const south=z+along*cos(bedding)-cross*sin(bedding);
        xyz.push(east,height,south);
        ledges.push(-1.,joint+.414,t);
        if(i&&j){
          const k=base+i*stride+j;
          faces.push(k-stride-1,k,k-stride,k-stride-1,k-1,k);
        }
      }
    }
    const top=xyz.length/3, end=base+rings*stride;
    xyz.push(x+span*tilt*cos(bedding)-depth*.25*sin(bedding),rise*1.057,z-depth*.25*cos(bedding)-span*tilt*sin(bedding));
    ledges.push(-1,.52,1);
    for(let j=0;j<steps;j++)faces.push(end+j+1,end+j,top);
  }
  const groups=[
    [-108,51,15.4,17,14.47,.43,.614],
    [-124,63,19,22.1,10.8,.34,.77],
    [-119,35.5,14.2,9.65,6.11,.29,.81],
    [-45,-117,8.44,8.75,3.37,-.4,.13],
    [-51,-124,10.4,6.86,5.26,-.23,.39],
    [108,53,16.3,11.54,9.14,-.34,.18],
    [34,119,12.2,17.3,8.13,-.33,.71],
    [91,-86,10,8.2,5.44,-.49,-.12],
  ];
  for(const [x,z,w,d,h,tilt,angle] of groups){
    stack(x,z,w,d,h,tilt,angle);
    for(let j=0;j<14;j++){
      const a=2*PI*(j+random()*.7)/14;
      const radius=.73+random()*.63;
      const sx=x+w*radius*cos(a),sz=z+d*radius*sin(a);
      if(Math.hypot(sx,sz)<102)continue;
      const scale=(1.13-radius*.5)*(.21+.69*random());
      stack(sx,sz,w*scale*.78,d*scale,h*scale*(.35+.81*random()),tilt*.86,angle+.24*random());
    }
  }
}
