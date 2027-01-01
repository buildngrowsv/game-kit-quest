import * as T from "three";
import { outcrops } from "./stacks";

// The approach to Needle Reef looks through a drowned valley. These are
// ridgelines in metres around the basin, indexed by actual world bearing.
// Different near and far saddles keep the skyline open from the other ports.
const summits = [
  [[-3.12,9],[-2.83,5],[-2.51,16],[-2.39,3],[-2.17,6],[-1.83,2],[-1.59,6],[-1.48,16],[-1.34,29],[-1.27,16],[-1.08,11],[-.87,20],[-.51,4],[-.37,12],[.02,3],[.28,8],[.51,5],[.7,24],[1.03,6],[1.39,11],[1.69,1],[1.97,18],[2.17,26],[2.29,3],[2.61,11],[2.91,4]],
  [[-3.09,26],[-2.87,13],[-2.55,32],[-2.39,43],[-2.21,22],[-2.01,10],[-1.85,14],[-1.6,7],[-1.48,17],[-1.29,34],[-1.04,28],[-.8,17],[-.5,27],[-.11,11],[.02,25],[.26,12],[.49,34],[.67,25],[.73,31],[1.08,9],[1.29,37],[1.42,14],[1.61,15],[1.8,23],[2.05,13],[2.41,41],[2.62,23],[2.84,31],[3.06,12]],
  [[-3.14,16],[-2.94,41],[-2.79,32],[-2.63,56],[-2.52,43],[-2.43,61],[-2.25,47],[-2.15,28],[-2.08,34],[-1.97,23],[-1.76,36],[-1.58,23],[-1.32,44],[-1.21,47],[-.997,21],[-.84,51],[-.49,60],[-.28,32],[-.03,42],[.18,28],[.29,37],[.41,29],[.72,46],[1.15,22],[1.38,49],[1.47,29],[1.69,45],[1.79,30],[2.08,54],[2.27,39],[2.49,57],[2.66,54],[2.9,36],[3.05,41]],
];
function horizon(layer:number,a:number) {
  const ridge=summits[layer], end=ridge[ridge.length-1];
  let x=end[0]-2*Math.PI, y=end[1];
  for(const pair of ridge){
    if(a<=pair[0])return y+(pair[1]-y)*(a-x)/(pair[0]-x);
    x=pair[0];y=pair[1];
  }
  return y+(ridge[0][1]-y)*(a-x)/(ridge[0][0]+2*Math.PI-x);
}

export function makeRange(map:T.Texture, random:()=>number) {
  map.wrapS=map.wrapT=T.RepeatWrapping;
  const xyz:number[]=[], faces:number[]=[], ledges:number[]=[];
  for(let layer=0;layer<3;layer++){
    const steps=[1296,1572,1944][layer], rows=[11,16,21][layer], base=xyz.length/3;
    const seed=layer*2.122;
    for(let j=0;j<=steps;j++){
      const a=j/steps*Math.PI*2-Math.PI;
      const root=horizon(layer,a);
      const tooth=Math.sin(97*a+seed)*1.29+Math.cos(216*a)*.81+random()*1.54;
      const buttress=Math.sin(44*a+seed)+Math.cos(79*a-seed)*.46;
      const fold=Math.abs(Math.sin(27*a+seed+Math.cos(7*a)))*2.9+buttress*1.35+tooth;
      const saddle=Math.pow(.5+.5*Math.cos(a+1.946+layer*.055),58);
      const sound=Math.pow(.5+.5*Math.cos(a+2.956),87);
      const height=Math.max(.3,root+fold*(.38+.97*root/54)-(layer===2?8.5:5.3)*saddle-(7.1+layer*5.7)*sound);
      const foot=[148,191,256][layer]+9*Math.cos(9*a)+Math.sin(17*a+seed)*6.5;
      const spine=Math.sin(23*a+seed)*6.1+Math.sin(64*a)*2.3+Math.sin(87*a+1.1)*1.4;
      for(let i=0;i<=rows;i++){
        const u=i/rows;
        const ravine=Math.abs(Math.sin(49*a-seed+u*2.6+Math.sin(13*a+u*3)*1.183+Math.sin(a*27+u*6.4)*.41));
        const strata=Math.sin(8*u+a*8+seed)+.59*Math.cos(a*139+u*5.3);
        const da=a+.017*(1-u)*Math.sin(8*a+seed)+.004*Math.sin(u*4+a*13+seed);
        // Beds dip across the escarpment. Broad sloping lips belong to the
        // actual silhouette and keep their depth when seen from a quay.
        const dip=u+.165*Math.sin(4*a+seed)+.038*Math.cos(14*a+seed);
        const lip=Math.abs(Math.sin((dip*2.51+.34)*Math.PI));
        const ledge=lip*lip*lip*lip*lip*Math.min(1,height/14);
        const y=(height+3)*u-3+Math.sin(a*56+u*4)*.72+random()*.91+ledge*.51;
        const r=foot+height*(u*.71+(.23+.12*Math.cos(13*a))*u*u)+spine*(1.15-.79*u)
          +ravine*ravine*(1.65+.04*height)+tooth*.35+random()*.77+strata-ledge*2.64;
        xyz.push(Math.sin(da)*r,y,Math.cos(da)*r);
        ledges.push(layer,ravine,u);
        if(i&&j){
          const k=base+j*(rows+1)+i;
          faces.push(k-rows-2,k,k-1,k-rows-2,k-rows-1,k);
        }
      }
    }
  }
  outcrops({xyz,faces,ledges},random);
  const geometry=new T.BufferGeometry();
  geometry.setAttribute("position",new T.Float32BufferAttribute(xyz,3));
  geometry.setAttribute("ledge",new T.Float32BufferAttribute(ledges,3));
  geometry.setIndex(faces);geometry.computeVertexNormals();
  const material=new T.ShaderMaterial({
    side:T.DoubleSide, uniforms:{granite:{value:map}},
    vertexShader:`
      varying vec3 p,n,bed;
      varying vec2 uvRock;
      attribute vec3 ledge;
      uniform sampler2D granite;
      void main(){
        p=position;n=normal;bed=ledge;
        float bearing=atan(position.z,position.x);
        float arc=bearing*(16.+ledge.x*7.)*.159154943;
        float slope=ledge.x<.5?.49:ledge.x<1.5?-.38:.1;
        uvRock=vec2(arc+.16*ledge.x+.007*position.y*slope,
          (.039-.006*ledge.x)*position.y+.095*ledge.x+.105*sin(3.*bearing+ledge.x)
          +slope*sin(5.*bearing+ledge.x+.3));
        if(ledge.x<0.)uvRock=vec2(.052*position.x-.063*position.z,
          .074*position.y+.026*position.x+.018*position.z);
        float notch=texture2D(granite,uvRock).g-.46;
        p+=normal*notch*(ledge.x<0.?.79:1.08+ledge.x*.39);
        gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);
      }
    `,
    fragmentShader:`
      varying vec3 p,n,bed;
      uniform sampler2D granite;
      varying vec2 uvRock;
      void main(){
        vec3 norm=normalize(n);
        if(norm.y<0.)norm=-norm;
        vec2 st=uvRock;
        st.x+=.052*sin(st.y*3.8+st.x*1.4)+.012*bed.y;
        float shelf=texture2D(granite,st).g;
        float flake=texture2D(granite,vec2(-st.x*.617,st.y*.639)+.043*bed.y).b;
        float crack=texture2D(granite,mat2(1.52,.583,-.46,1.26)*st+.036*flake).g;
        float luminance=.46*shelf+.24*flake+.30*crack;
        float facet=smoothstep(.166,.716,luminance+.082*norm.y);
        float frost=.52*flake+.62*norm.y+.084*bed.y;
        float snow=smoothstep(14.,50.,p.y+18.*(crack-.55))*smoothstep(.68,.918,frost);
        float facing=max(0.,dot(norm,normalize(vec3(.87,.25,-.43))));
        vec3 rock=mix(vec3(.004,.008,.022),vec3(.104,.157,.235),facet*facet*(.68+.62*facing));
        vec3 ice=mix(vec3(.144,.217,.313),vec3(.69,.693,.74),facing)*(.45+.96*flake);
        vec3 colour=mix(rock,ice,snow);
        if(bed.x<0.){
          float joint=.64+.53*crack+.43*shelf;
          float dry=smoothstep(.32,2.72,p.y+.6*flake);
          colour=rock*joint*(.22+.51*dry);
          colour+=vec3(.073,.084,.046)*smoothstep(.516,.86,norm.y)*smoothstep(.76,.952,bed.z)*dry*shelf;
        }
        colour+=vec3(.112,.045,.049)*pow(facing,3.)*smoothstep(.63,1.,bed.z)*facet;
        float d=length(cameraPosition-p);
        float fog=exp2(-.133*max(0.,p.y+10.*(flake-.55)));
        float haze=bed.x<0.?(.025+.071*fog):clamp(.033+.118*smoothstep(105.,316.,d)
          +bed.x*.063+.225*fog+.079*(1.-smoothstep(6.,23.,p.y)),0.,.72);
        vec3 mist=mix(vec3(.175,.243,.335),vec3(.292,.342,.424),fog);
        gl_FragColor=vec4(mix(colour,mist,haze),1.);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }
    `,
  });
  const hills=new T.Mesh(geometry,material);
  hills.name="Needle saddle, the slate terraces and the high ranges";
  return hills;
}
