import * as THREE from "three";
import { clamp, finish, Loft, mix, plus, shade, tau, type Point } from "./loft";
import { halyard, runningRig, type Pressure } from "./tackle";
import type { Sailing } from "./sloop";

export const sparFoot: Point = [.018, 1.342, -.775], sparTip: Point = [.907, 5.073, .672];
export const tack: Point = [.126, 1.587, -.676], peak: Point = [.924, 4.814, .541];
const clew: Point = [2.772, 1.656, 1.071];
const cream = 0xad8c70, amber = 0xfbdca8, red = 0x9b2729;

function tint(a: number, c: number) {
  const panel = Math.round(8 * a);
  const seam = Math.abs(a * 8 - panel);
  const color = shade(amber, 0xffe4bc, .48 + Math.sin(panel * 8) * .23);
  return shade(color, 0xb55729, seam < .01 ? .352 : .035 + .065 * Math.sin(27 * c + 3.2 * panel));
}

function patch(a: number, b: number): Point {
  const c = 1 - a - b;
  return [
    tack[0] * c + peak[0] * a + clew[0] * b,
    tack[1] * c + peak[1] * a + clew[1] * b,
    tack[2] * c + peak[2] * a + clew[2] * b,
  ];
}

/** Pinned peak and tack, sheeted clew, pressure centre and free leech.
 * All panel edges, stitches, bolt ropes and the applique use the same barycentric field. */
export function rigLateen(root: THREE.Group, asset: (key: string) => THREE.Texture) {
  const canvas = new Loft(), coords: number[] = [];
  function pin(a: number, b: number, lift = 0) {
    const c = 1 - a - b;
    coords.push(a, b, c, lift);
    return patch(a, b);
  }
  const weave = (_: number, __: number, [x, y, z]: Point): [number, number] => [x * .388, (y - z * .27) * .327];
  const panels = 64, cross = 43;
  canvas.surface(panels, cross, (a, t) => pin(a, t * (1 - a)), (a, t) => tint(a, (1 - t) * (1 - a)), weave);
  for (const side of [-1, 1]) {
    // Narrow gold thread picks out both sides of each stay, with running hand stitches.
    for (let i = 1; i < 8; i++) {
      const a = i / 8;
      for (let j = 0; j < 27 * (1 - a); j++) {
        const b = .019 + j * .034;
        canvas.surface(1, 1, (u, v) => pin(a + v * .0022, b + u * .019, side * .006), cream, weave);
      }
    }
    for (let edge = 0; edge < 3; edge++) {
      canvas.surface(40, 2, (u, v) => {
        const q = v * .005;
        return pin(edge === 0 ? q : u * (1 - q), edge === 1 ? q : (1 - q) * (edge === 2 ? 1 - u : u), side * .007);
      }, cream, weave);
    }
    // Whip stitches turn over the leather binding along the leech. Their
    // spacing and twist stay fixed in the weave when the sail comes down.
    for(let i=0;i<56;i++) {
      const t=.025+.946*(i+.11*Math.sin(21*i))/56;
      canvas.surface(2,1,(u,v)=>{
        const allowance=.01+u*.011;
        const a=t+.0028*u+.0019*v;
        return pin(a,1-a-allowance,side*(.009+.004*Math.sin(u*Math.PI)));
      },i%3===0 ? 0xdec398 : 0xcb9270,weave);
    }
    // Reinforcing fan at the loaded clew. The reinforcing tape and crossing
    // thread are bound to the identical triangle coordinates as the canvas.
    for(let i=0;i<4;i++) {
      canvas.surface(11,1,(u,v)=>{
        const d=.043+u*.106;
        return pin(d*(.227+.181*i)+v*.003,1-d,side*.008);
      },i%2===0 ? 0x94513a : 0xb99b74,weave);
    }
    // Sailmaker's palm repairs on the lower reef and the windward edge.
    // The cut is biased so its warp threads bridge the split. The older
    // outside patch shows a dirtier border than the inside backing.
    for (const [a,b,size,lean] of [[.122,.603,1,-.58],[.242,.644,.63,.59],[.737,.093,.53,-.91]]) {
      const roll = Math.sin(lean), axis = Math.cos(lean);
      function mend(u: number, v: number, raised = 0) {
        const warp = (u-.5) * .037 * size;
        const weft = (v-.5) * .055 * size * (.94+.084*Math.sin(4.3*u+lean));
        return pin(a + axis*warp - roll*weft, b + axis*weft + roll*warp,
          side*(.009+.0041*Math.sin(Math.PI*v)*Math.sin(Math.PI*u)+raised));
      }
      canvas.surface(4, 6, (u,v)=>mend(u,v), (u,v)=>{
        const edge = Math.min(u,1-u,v,1-v);
        return shade(side===1 ? 0x58362c : 0x906143,0xd7bca0,.134+clamp(5.2*edge)*.589+.148*Math.sin(v*22+u*11));
      }, weave);
      for (const end of [0,1]) {
        for (let i=0;i<4;i++) {
          canvas.surface(1,1,(u,v)=>mend(end+.194*(1-2*end)*(u-.48),(.36+i+v*.267+u*.177)/4,.006),0xf9dbb1,weave);
        }
      }
    }
    // Dark eyelets with a turned brass lip along the free edge.
    for (const a of [.113,.267,.483,.665,.813,.916]) {
      canvas.surface(8,2,(u,v)=>{
        const r = .0029 + .0043*v;
        const da = r*Math.cos(tau*u);
        return pin(a+da, .967-a-da + .926*r*Math.sin(tau*u), side*(.009+.004*Math.sin(Math.PI*v)));
      }, (u,v)=>v===0 ? 0x352622 : shade(0x6c4735,0xeec797,.517+.451*Math.cos(tau*u)),weave);
    }
  }
  const linen = asset("linen");
  linen.colorSpace = THREE.SRGBColorSpace;
  linen.wrapS = linen.wrapT = THREE.RepeatWrapping;
  linen.anisotropy = 4;
  const sail = finish({ map: linen, bumpMap: linen, bumpScale: .059, roughness: .83, emissive: 0x250904, emissiveIntensity: .214 });
  sail.color.setRGB(2.18, 2.475, 2.917);
  // Interpolate distance to each bolt rope before evaluating the border, so
  // piping remains continuous up to the peak even on the coarser central mesh.
  sail.onBeforeCompile = shader => {
    shader.vertexShader = "attribute vec4 seam; varying vec4 vSeam;\n" +
      shader.vertexShader.replace("#include <begin_vertex>", "#include <begin_vertex>\nvSeam = seam;");
    shader.fragmentShader = "varying vec4 vSeam;\n" +
      shader.fragmentShader.replace("#include <color_fragment>", `
        #include <color_fragment>
        float border = min(vSeam.x,min(vSeam.y,vSeam.z));
        float feather = max(.0004, .71*fwidth(border));
        if (abs(vSeam.w)<.001) {
          vec3 canvasColor = vColor.rgb;
          vec3 needle = vec3(.87,.56,.34);
          vec3 band = mix(vec3(.157,.023,.025),needle,smoothstep(.009-feather,.009+feather,border));
          band = mix(band,vec3(.472,.054,.063),smoothstep(.017-feather,.017+feather,border));
          band = mix(band,needle,smoothstep(.052-feather,.052+feather,border));
          band = mix(band,vec3(.34,.037,.03),smoothstep(.056-feather,.056+feather,border));
          band = mix(band,canvasColor,smoothstep(.061-feather,.061+feather,border));
          diffuseColor.rgb *= band / max(canvasColor,vec3(.0001));
        }
      `);
  };
  const cloth = canvas.mount(root, "Saffron canvas • eight broadseamed panels", sail);
  const clothGeo = cloth.geometry, pos = clothGeo.getAttribute("position") as THREE.BufferAttribute;
  clothGeo.setAttribute("seam", new THREE.Float32BufferAttribute(coords, 4));
  pos.setUsage(THREE.DynamicDrawUsage);
  const crest = asset("crest");
  crest.colorSpace = THREE.SRGBColorSpace;
  crest.anisotropy = 4;
  // The crest can be replaced without cutting, repainting or re-rigging the sail.
  const mark = finish({ map: crest, vertexColors: false, alphaTest: .51, polygonOffset: true,
    polygonOffsetFactor: -1, polygonOffsetUnits: -2, roughness: .86 });
  mark.onBeforeCompile = shader => {
    shader.fragmentShader = shader.fragmentShader.replace("#include <map_fragment>", `
      if (any(greaterThan(abs(vMapUv - .5), vec2(.5)))) discard;
      #include <map_fragment>
    `);
  };
  const applique = new THREE.BufferGeometry(), uv = new THREE.BufferAttribute(new Float32Array(pos.count * 2), 2);
  // Reuse the actual fabric vertices and normals. Only the UV frame and index range differ.
  applique.setAttribute("position", pos);
  applique.setAttribute("normal", clothGeo.getAttribute("normal"));
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i), y = pos.getY(i), z = pos.getZ(i);
    uv.setXY(i, .5 + (x + .144 * (y - 2.7) + .114 * z - 1.202) / 1.081, .5 + (y - .27 * z - 2.677) / 1.387);
  }
  // Only the central patch needs a second pass. All embroidery remains attached
  // to the same three cloth vertices as its underlying triangle.
  const meshIndex = clothGeo.getIndex()!, stitched: number[] = [];
  for (let k = 0; k < panels * cross * 6; k += 3) {
    const i = meshIndex.getX(k), j = meshIndex.getX(k + 1), l = meshIndex.getX(k + 2);
    if (Math.max(uv.getX(i), uv.getX(j), uv.getX(l)) < 0 ||
        Math.min(uv.getX(i), uv.getX(j), uv.getX(l)) > 1 ||
        Math.max(uv.getY(i), uv.getY(j), uv.getY(l)) < 0 ||
        Math.min(uv.getY(i), uv.getY(j), uv.getY(l)) > 1) continue;
    stitched.push(i, j, l);
  }
  applique.setIndex(stitched);
  applique.setAttribute("uv", uv);
  const badge = new THREE.Mesh(applique, mark);
  badge.receiveShadow = true;
  badge.name = "Needle and bell • removable applique";
  root.add(badge);
  const fly = new Loft();
  fly.surface(32, 12, (u, v) => [sparTip[0] + u, sparTip[1] + .17 * (v - .5), sparTip[2]],
    (u, v) => u < .013 ? cream : v === 0 || v === 1 ? 0xbc664a :
      shade(red,0xed7353,.26+.164*Math.sin(9*u+20*v)));
  const bunting = finish({ map: linen, bumpMap: linen, bumpScale: .051 });
  bunting.color.setRGB(1.91, 2.319, 2.834);
  const flag = fly.mount(root, "Split port pennant", bunting, false);
  const pennant = flag.geometry.getAttribute("position");
  const sheet = runningRig(root, clew);
  // Sliders ride the sloping yard. The luff of the reefed sail gathers
  // at the tack and the halyard descends with it through the upper sheave.
  const sliders = new Loft();
  for (let j = 0; j < 13; j++) {
    const t = (j + .5) / 13, p = mix(tack, peak, t), q = mix(sparFoot, sparTip, .064 + .862 * t);
    for (const offset of [-.013, .013]) {
      sliders.line([plus(p, [0, 0, offset]), plus(q, [-.054, .01, -.021]), plus(q, [-.012, .029, -.063]),
        plus(q, [.031, -.018, -.041]), plus(p, [0, 0, -offset])], .008, 0xd2aa7c, 6);
    }
    sliders.ring(plus(p, [.004, 0, .016]), .03, .029, .007, 0xdea55f, "xy", 10);
  }
  const fittings = new Loft();
  // Boom, reef points and clew cringles. The entire assembly turns with the
  // moving sheet, while the foot of the fabric is restrained along its axis.
  const footAt = (t: number): Point => plus(mix(tack, clew, t), [0, -.082, 0]);
  fittings.line([footAt(-.05), footAt(.043), footAt(.946), footAt(1.084)], .042, 0x73533c, 12, 2);
  for (let i = 0; i < 9; i++) {
    const t = .011 + i * .122;
    const anchor = mix(tack, clew, t), foot = footAt(t);
    fittings.ring(plus(anchor, [0, .025, .021]), .033, .032, .007, 0xb18f5d, "xy", 12);
    for (const x of [-.012, .012]) {
      fittings.line([plus(anchor, [0, .027, .023]), plus(foot, [x, .001, .049]),
        plus(foot, [x, -.049, 0]), plus(foot, [x, 0, -.045]), plus(anchor, [0, .027, -.017])], .009, 0xc3a578, 5);
    }
    if (i % 2 === 0) fittings.line([footAt(t - .007), footAt(t + .012)], .051, 0x73513a, 9);
  }
  const bronze = finish({ roughness: .48, metalness: .18 });
  const rig = fittings.mount(root, "Working boom • reefing ties and clew cringles", bronze);
  rig.geometry.translate(-tack[0], -tack[1], -tack[2]);
  rig.position.set(...tack);
  const startAxis = new THREE.Vector3(...clew).sub(rig.position).normalize();
  const axis = new THREE.Vector3();
  const rope = halyard(sliders,peak,plus(mix(sparFoot,sparTip,.966),[-.052,.061,.057]));
  const slidersMesh = sliders.mount(root, "Moving brails and sliders", bronze);
  const ties = slidersMesh.geometry.getAttribute("position"), tiesAtRest = ties.array.slice();
  // Radial ridges run out of the three load-bearing corners. Their normalized
  // coordinates stay fixed as wind sweeps over the free edge.
  // The only time-dependent part of the travelling leech wave is its phase.
  // Precompute the two Fourier coefficients and all sewn-in pleats once.
  const corner = new Float32Array(pos.count), fold = new Float32Array(pos.count*2);
  const seam = new Float32Array(pos.count), wave = new Float32Array(2*pos.count);
  for (let i = 0; i < pos.count; i++) {
    const a = coords[i * 4], b = coords[i * 4 + 1], c = coords[i * 4 + 2];
    corner[i] = clamp(31 * Math.min(a, b, c)) * (
      .06 * Math.sin(26 * Math.atan2(a, b)) * clamp(c) ** 2.8 +
      .064 * Math.sin(39 * Math.atan2(c, b)) * a ** 2.1 +
      .043 * Math.sin(25 * Math.atan2(c, a)) * b ** 2.5);
    // Flake eight widths of sailcloth along the boom. Each return is
    // half a panel deep, with a rounded turn where the thread doubles
    // back on itself. The broad foot panel rolls over the bundle last.
    const span = clamp(b*19)*clamp((1-b)*12);
    const flank = span * (.923 + .063*Math.cos(16*b+2.27*a) + .038*Math.cos(57*b+7*a));
    const arc = 8*tau*a + .231*Math.sin(7*b+2*a) + .167*Math.sin(23*b-6*a);
    const wrap = clamp(a*8);
    const turn = clamp((a-.113)*19);
    const flankCord = -.17*Math.sin(Math.PI*wrap) * (1 + .12*Math.sin(tau*b*6.6));
    const pleat = .095*Math.asin(.954*Math.sin(arc));
    fold[2*i] = flank*(flankCord+turn*pleat);
    fold[2*i+1] = flank*(
      .142*Math.sin(Math.PI*wrap*.734)*(1-turn) +
      turn*(.014*Math.cos(arc)+.016*Math.cos(28*b+2*a)+.011*Math.sin(76*b-3.6*a)));
    seam[i] = .014 * Math.sin(a * 8 * tau + b * 2) * Math.sin(b * Math.PI) * clamp(a*12);
    wave[2*i] = Math.cos(14*b+3.6*a);
    wave[2*i+1] = Math.sin(14*b+3.6*a);
  }
  const boomLength = Math.hypot(clew[0]-tack[0], clew[1]-tack[1], clew[2]-tack[2]);
  let reefed = -1;
  return (time: number, { reef }: Sailing, gust: Pressure) => {
    const { load, breath, trim, slack, cross, wet } = gust;
    const beat = time * 4.61 - 2.923 * Math.cos(time * .13);
    // Rotation of a rigid boom, rather than stretch. Excess sheet drops
    // below the line of tension when the mast comes through the wind.
    const horizontal = .602 - .241*trim + .177*reef + .033*breath;
    const vertical = .027 - .032*slack + .016*load + .021*gust.pitch + breath*.19;
    const extent = boomLength * Math.cos(vertical);
    const across = Math.cos(horizontal), aft = Math.sin(horizontal);
    const dx = tack[0] + extent * across - clew[0];
    const dy = tack[1] + boomLength * Math.sin(vertical) - clew[1];
    const dz = tack[2] + extent * aft - clew[2];
    axis.set(clew[0]+dx,clew[1]+dy,clew[2]+dz).sub(rig.position).normalize();
    rig.quaternion.setFromUnitVectors(startAxis,axis);
    sail.roughness = .881 - wet * .292;
    sheet(dx, dy, dz, .013 + .086*slack*slack + .061*cross);
    if (Math.abs(reefed - reef) > .0001) {
      reefed = reef;
      for (let i = 0; i < rope.fixed; i++) {
        const station = (Math.floor(i * 13 / rope.lead) + .5) / 13;
        const lead = i < rope.lead ? Math.min(station,reef) : i < (rope.lead+rope.fixed)/2 ? reef : 0;
        const pull = .941 * lead;
        ties.setXYZ(i, tiesAtRest[3*i] + pull*(tack[0]-peak[0]), tiesAtRest[3*i+1] + pull*(tack[1]-peak[1]),
          tiesAtRest[3*i+2] + pull*(tack[2]-peak[2]));
      }
      rope.draw(slidersMesh.geometry,mix(peak,tack,reef*.941));
      ties.needsUpdate = true;
    }
    const aWave = Math.sin(beat*1.35), bWave = Math.cos(beat*1.35);
    for (let i = 0; i < pos.count; i++) {
      const a = coords[4 * i], b = coords[4 * i + 1], c = coords[4 * i + 2], lift = coords[4 * i + 3];
      // The halyard lowers the free cloth as a unit. At the moving fold
      // line each panel loses tension and tucks underneath the foot flap.
      // The mark shares these positions and its original UVs throughout.
      const lowered = Math.min(a,reef) * .941;
      const standing = a-lowered;
      const tuck = clamp((reef-a)*12.8+.487)*clamp(reef*10);
      const gathered = tuck*tuck*(3-2*tuck);
      const belly = 27 * standing * b * c * (.156 + load * .358 + breath - .078 * cross);
      const leech = 4 * standing * b;
      const ripple = leech * (.016 + .041 * slack + .043 * cross) * (aWave*wave[2*i]-bWave*wave[2*i+1]);
      const fill = (belly + ripple + seam[i] + .278 * leech + corner[i] * (1.55 - load * .706))*(1-gathered*.952);
      const flake = gathered*fold[2*i];
      pos.setXYZ(i,
        tack[0]*(c+lowered)+peak[0]*standing+(clew[0]+dx)*b+fill*.509-lift*.66+leech*(.239+load*.129)+flake*aft,
        tack[1]*(c+lowered)+peak[1]*standing+(clew[1]+dy)*b+b*c*.105+leech*.219+fill*.234+gathered*fold[2*i+1],
        tack[2]*(c+lowered)+peak[2]*standing+(clew[2]+dz)*b-fill+lift-flake*across);
    }
    pos.needsUpdate = true;
    clothGeo.computeVertexNormals();
    for (let i = 0; i < pennant.count; i++) {
      const v = (i % 13) / 12, u = Math.floor(i / 13) / 32, flutter = Math.sin(beat * 1.613 - u * (9.73 - 2.77 * load) + v * .467);
      const span = u * (1 - u ** 6 * (.129 * Math.sin(Math.PI * v) + .102 * Math.cos(17 * v) + .042 * Math.sin(34 * v) + .039*Math.sin(49*v)));
      const t = .042 + .76 * (1-v);
      pennant.setXYZ(i, sparTip[0] + (peak[0]-sparTip[0])*t + span * (1.119 + .133 * gust.gust + .041 * flutter),
        sparTip[1] + (peak[1]-sparTip[1])*t + span * ((.045+.046*slack) * flutter - .153 * slack + .08 * gust.heel),
        sparTip[2] + (peak[2]-sparTip[2])*t + span * (.593 - .264*gust.gust + .19 * flutter));
    }
    pennant.needsUpdate = true;
    flag.geometry.computeVertexNormals();
  };
}
