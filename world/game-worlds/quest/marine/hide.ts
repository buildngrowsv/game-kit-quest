import * as THREE from "three";
import { saltGlaze } from "./loft";
import type { Spirit } from "./anatomy";

type Resolver = (key: string) => THREE.Texture;
type Coat = { sheet: THREE.Texture; pores: THREE.Texture; owners: number };
const inUse = new WeakMap<Resolver, Coat>();

// One atlas shared by every guardian in this instance. Sampled in bind space
// so that even small pits in the shell travel with an animated segment.
export function surfaceOf(species: Spirit, asset: Resolver) {
  let shared = inUse.get(asset);
  if (!shared) {
    const sheet = asset("nacre"), pores = asset("tideskin");
    sheet.colorSpace = pores.colorSpace = THREE.SRGBColorSpace;
    sheet.wrapS = sheet.wrapT = THREE.RepeatWrapping;
    sheet.repeat.set(1.84, 1.71);
    sheet.anisotropy = pores.anisotropy = 4;
    shared = { sheet, pores, owners: 0 };
    inUse.set(asset, shared);
  }
  const lease = shared;
  lease.owners++;
  const skin = saltGlaze({ roughness: species === "moth" ? .72 : .36, metalness: species === "crab" ? .174 : .06,
    map: lease.pores, bumpMap: lease.sheet, bumpScale: species === "moth" ? .031 : .132 });
  const tile = {
    ray: new THREE.Vector4(0, .5, .756, .283),
    moth: new THREE.Vector4(.5, .5, .573, .487),
    crab: new THREE.Vector4(0, 0, 1.216, .294),
    whale: new THREE.Vector4(.5, 0, .323, .236),
  }[species];
  const relief = { ray: .72, crab: .962, whale: .631, moth: .522 }[species];
  const glaze = skin.onBeforeCompile;
  skin.onBeforeCompile = (shader, renderer) => {
    glaze.call(skin, shader, renderer);
    shader.uniforms.tideCell = { value: tile };
    shader.uniforms.tideEtch = { value: relief };
    shader.vertexShader = `
      varying vec3 vHide;
      varying vec3 vSlope;
      varying float vWater;
    ` + shader.vertexShader.replace("#include <skinning_vertex>", `
      #include <skinning_vertex>
      vHide = position;
      vSlope = abs(normal);
      vWater = (modelMatrix*vec4(transformed,1.)).y;
    `);
    shader.fragmentShader = `
      varying vec3 vHide;
      varying vec3 vSlope;
      varying float vWater;
      uniform vec4 tideCell;
      uniform float tideEtch;
      vec2 tideUv(vec2 p){
        // Reflect repeats inside a padded quadrant, without resampling the
        // adjoining creature's colour at the vertical and horizontal seams.
        vec2 q = abs(fract(.5*p)*2. - 1.);
        return tideCell.xy + .025 + q*.45;
      }
    ` + shader.fragmentShader
      .replace("#include <map_fragment>", `
        vec3 blend = vSlope*vSlope;
        blend = blend*blend;
        blend /= max(.00001, blend.x+blend.y+blend.z);
        vec3 field = vHide*tideCell.z;
        vec3 grain = texture2D(map,tideUv(field.zy + .427)).rgb * blend.x +
          texture2D(map,tideUv(field.xz + .157)).rgb * blend.y +
          texture2D(map,tideUv(field.xy + .723)).rgb * blend.z;
        float dent = dot(grain,vec3(.265,.628,.107));
        float fleck = smoothstep(.478,.81,dent);
        float saltLine = 1.-smoothstep(.01,.493,vWater);
        vec3 stain = mix(vec3(dent),grain,.413) / tideCell.w;
        diffuseColor.rgb *= (.48 + stain*.71) * (1.-.28*saltLine);
        diffuseColor.rgb += fleck*.119*grain;
      `).replace("#include <roughnessmap_fragment>", `
        #include <roughnessmap_fragment>
        roughnessFactor = clamp(roughnessFactor + .223*(dent-tideCell.w) - .096*saltLine,.116,.91);
      `).replace("#include <normal_fragment_maps>", `
        #include <normal_fragment_maps>
        vec2 grit = vec2(dFdx(dent),dFdy(dent));
        normal = perturbNormalArb(-vViewPosition,normal,grit*tideEtch,faceDirection);
      `);
  };
  return {
    skin,
    release() {
      skin.map = skin.bumpMap = null;
      if (--lease.owners === 0) {
        inUse.delete(asset);
        lease.sheet.dispose();
        lease.pores.dispose();
      }
    },
  };
}
