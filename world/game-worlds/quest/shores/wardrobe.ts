import * as T from "three";
import { Yard, Finish, type P, TAU, PI, sin, cos } from "./atelier";

export const skin = Finish.Plaster,
  straw = Finish.Cut,
  leather = Finish.Grain;
export const weave = Finish.Silk,
  metal = Finish.Glaze,
  wet = Finish.Light;
type Resolve = (key: string) => T.Texture;
const portraits = new WeakMap<Resolve, { atlas: T.Texture; faces: T.Texture; refs: number }>();

/** Skin, linen, leather and straw share a scan atlas. The mirrored UV repeat
 * stays inside each inset cell, including at the back seam of each garment. */
export function wardrobe(asset: Resolve) {
  let cache = portraits.get(asset);
  if (!cache) {
    const atlas = asset("quayCloth");
    atlas.colorSpace = T.SRGBColorSpace;
    atlas.anisotropy = 4;
    const faces = asset("quayFaces");
    faces.colorSpace = T.SRGBColorSpace;
    faces.anisotropy = 4;
    cache = { atlas, faces, refs: 0 };
    portraits.set(asset, cache);
  }
  const lease = cache;
  lease.refs++;
  const material = new T.MeshStandardMaterial({
    color: 0xffffff,
    map: lease.atlas,
    bumpMap: lease.atlas,
    bumpScale: 0.00116,
    roughness: 0.78,
    metalness: 0,
    vertexColors: true,
    side: T.DoubleSide,
  });
  const rain = { value: 0 };
  material.name = "Quay portrait • four-surface atlas";
  material.userData.quayPortrait = true;
  material.onBeforeCompile = (shader) => {
    shader.uniforms.quayRain = rain;
    shader.vertexShader =
      `
      attribute float textile;
      varying float vTextile;
      varying vec3 vDrape;
    ` +
      shader.vertexShader.replace(
        "#include <begin_vertex>",
        `
      vTextile = textile;
      vDrape = position;
      #include <begin_vertex>
    `,
      );
    shader.fragmentShader =
      `varying float vTextile; varying vec3 vDrape; uniform float quayRain;\n` +
      shader.fragmentShader
        .replace(
          "#include <map_fragment>",
          `
        vec3 sampleAlbedo=texture2D(map,vMapUv).rgb;
        float kind=floor(vTextile+.5);
        float skin=float(kind==1.);
        float metal=float(kind==4.);
        float wet=float(kind==5.);
        float fiber=float(kind==6.);
        float leather=float(kind==3.);
        float straw=float(kind==2.);
        float hair=float(kind==0.);
        // White-balance the albedo so local dye and complexion are preserved.
        vec3 albedo=sampleAlbedo / (skin*vec3(.63,.29,.16)+
          fiber*vec3(.52,.435,.34)+leather*vec3(.175,.05,.018)+
          straw*vec3(.48,.283,.117)+vec3(.02));
        float detail=skin*.58+fiber*.96+leather*.69+straw*.81;
        // Weathering is taken from the scanned abrasion, at a different
        // repeat than the thread line. It collects along the waxed nap.
        vec3 wear=texture2D(map,vec2(.505,0.)+.992*vMapUv).rgb;
        float wax=clamp(wear.r*.9+sampleAlbedo.r*.52,.17,.97)*fiber;
        // A second, finer pass through the scuffed leather cell. The damp
        // nap and beads remain on the mesh as the player walks around it.
        vec2 grain=vec2(vDrape.x+vDrape.z*.523,vDrape.y+vDrape.z*.461)*vec2(6.3,3.2);
        vec2 st=vec2(.521)+fract(grain)*.459;
        float bruise=textureGrad(map,st,dFdx(grain)*.459,dFdy(grain)*.459).r;
        float salt=smoothstep(.179,.362,bruise)*fiber;
        float saltLine=abs(wear.r-.174);
        float worn=smoothstep(.054,.139,saltLine)*fiber;
        float damp=quayRain*(.97*fiber+.48*leather+.68*hair);
        float beads=smoothstep(.22,.389,bruise)*damp;
        diffuseColor.rgb*=vec3(1.)-.29*skin;
        diffuseColor.rgb*=(.99+wax*.59)*(1.-.21*damp);
        diffuseColor.rgb+=vec3(.32,.24,.135)*fiber*smoothstep(.32,.58,wear.r);
        diffuseColor.rgb+=vec3(.19,.154,.117)*salt;
        diffuseColor.rgb*=1.-.236*worn;
        diffuseColor.rgb+=vec3(.018,.027,.034)*worn;
        diffuseColor.rgb*=mix(vec3(1.),clamp(albedo,vec3(.25),vec3(2.1)),detail);
      `,
        )
        .replace(
          "#include <roughnessmap_fragment>",
          `
        #include <roughnessmap_fragment>
        roughnessFactor=clamp(.7-.11*skin-.36*leather-.48*metal-.58*wet-.047*fiber-.218*wax+.088*worn
            +.14*(.5-sampleAlbedo.r)*detail-.099*damp-.156*hair-.19*beads,.11,.99);
      `,
        )
        .replace(
          "#include <metalnessmap_fragment>",
          `
        #include <metalnessmap_fragment>
        metalnessFactor=metal*.4;
      `,
        )
        .replace(
          "#include <emissivemap_fragment>",
          `
        #include <emissivemap_fragment>
        totalEmissiveRadiance+=diffuseColor.rgb*(vec3(.182,.136,.117)+
            skin*vec3(.135,.074,.043)+metal*.28+wet*.081);
      `,
        ).replace(
          "#include <opaque_fragment>",
          `
        float rim=pow(1.-abs(clamp(dot(normal,normalize(vViewPosition)),-1.,1.)),2.8);
        vec3 up=inverseTransformDirection(normal,viewMatrix);
        float wrap=smoothstep(-.28,.78,up.y);
        outgoingLight+=rim*vec3(.109,.163,.229)*(.21+.79*wrap)*
          (damp+.41*skin+.32*straw+.63*metal);
        outgoingLight+=vec3(.13,.18,.205)*beads*(.21+.79*wrap);
        #include <opaque_fragment>
      `,
        );
  };
  const face = new T.MeshStandardMaterial({
    color: 0xfff9f5,
    map: lease.faces,
    bumpMap: lease.faces,
    bumpScale: 0.000137,
    roughness: 0.686,
    emissive: 0xcbad9b,
    emissiveIntensity: .529,
    emissiveMap: lease.faces,
  });
  face.name = "Quay portrait • faces";
  face.userData.quayPortrait = true;
  return {
    material,
    face,
    rain,
    release() {
      if (--lease.refs === 0) {
        lease.atlas.dispose();
        lease.faces.dispose();
        portraits.delete(asset);
      }
    },
  };
}

export type Panel = [y: number, w: number, d: number, z?: number, x?: number];
export class Sculpture extends Yard {
  mesh(material: T.Material, name: string) {
    const m = super.mesh(material, name);
    const g = m.geometry,
      data = g.getAttribute("inlay"),
      count = data.count;
    const uv = new Float32Array(count * 2),
      finish = new Float32Array(count);
    for (let i = 0; i < count; i++) {
      const f = data.getZ(i),
        u = data.getX(i),
        v = data.getY(i);
      finish[i] = f;
      const k = f === skin ? 6.85 : f === straw ? 5.6 : f === leather ? 4.9 : 3.8;
      uv[i * 2] =
        (f === leather || f === straw ? 0.5 : 0) + 0.022 + 0.456 * Math.abs(1 - Math.abs((u * k + 0.12) % 2));
      uv[i * 2 + 1] =
        (f === skin || f === straw ? 0 : 0.5) + 0.022 + 0.456 * Math.abs(1 - Math.abs((v * k + 0.18) % 2));
    }
    g.deleteAttribute("inlay");
    g.setAttribute("uv", new T.BufferAttribute(uv, 2));
    g.setAttribute("textile", new T.BufferAttribute(finish, 1));
    m.userData.quayPortrait = true;
    return m;
  }

  // A panel can have open edges, a bias cut, changing depth, gathered seams
  // and bends in both axes. The front is at t=0, the seam is at t=±pi.
  panel(
    rows: Panel[],
    color: number,
    f: Finish,
    n = 24,
    ripple = 0,
    alter?: (p: P, theta: number, u: number, index: number) => void,
    left = -PI,
    right = PI,
  ) {
    for (let j = 0; j < rows.length; j++) {
      const [y, w, d, z = 0, x = 0] = rows[j];
      for (let i = 0; i <= n; i++) {
        const u = i / n,
          t = left + (right - left) * u;
        const fold = (sin(t * 9 + y * 4) * 0.59 + 0.35 * sin(t * 17 - y * 7) + 0.29 * cos(t * 25 + y * 6)) * ripple;
        const p: P = [x + (w + fold) * sin(t), y, z + (d + fold) * cos(t)];
        alter?.(p, t, u, j);
        const v = this.vertex(p, color, f, (t + PI) * w, y, 0.932 + 0.072 * cos(t * 4) + fold * 3.2);
        if (i > 0 && j > 0) this.join(v - n - 2, v - n - 1, v, v - 1);
      }
    }
  }
  // Tapered braid or joint with shared rings along a curve. Each radius is
  // independent; e.g. a finger narrows at both bending creases.
  sweep(nodes: [number, number, number, number][], color: number, f: Finish, n = 7) {
    let distance = 0;
    for (let j = 0; j < nodes.length; j++) {
      const [x, y, z, r] = nodes[j];
      const prev = nodes[Math.max(0, j - 1)],
        next = nodes[Math.min(j + 1, nodes.length - 1)];
      const a = next[0] - prev[0],
        b = next[1] - prev[1],
        c = next[2] - prev[2];
      const k = Math.hypot(a, b, c) || 1,
        h = Math.hypot(b, c);
      const u = h ? -c / h : 0,
        v = h ? b / h : 1;
      if (j) distance += Math.hypot(x - prev[0], y - prev[1], z - prev[2]);
      for (let i = 0; i < n; i++) {
        const t = (i * TAU) / n;
        const id = this.vertex(
          [
            x + ((sin(t) * h) / k) * r,
            y + (cos(t) * u - (sin(t) * a * v) / k) * r,
            z + (cos(t) * v + (sin(t) * a * u) / k) * r,
          ],
          color,
          f,
          distance,
          t * r,
        );
        if (j > 0) {
          const q = i === n - 1 ? id - n + 1 : id + 1;
          this.join(id - n, id, q, q - n);
        }
      }
    }
  }
}
