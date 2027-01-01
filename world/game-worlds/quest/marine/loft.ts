import * as THREE from "three";

export type Point = [number, number, number];
export type Section = [...Point, number, number?];
export type Paint = number | ((u: number, v: number, p: Point) => number);
type Field = (u: number, v: number) => Point;
type UV = (u: number, v: number, p: Point) => [number, number];
type Part = (u: number, v: number, p: Point) => [number, number, number];
export const tau = Math.PI * 2;
export const clamp = (f: number) => Math.max(0, Math.min(f, 1));
export const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
export const plus = (a: Point, b: Point): Point => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
export const mix = (a: Point, b: Point, t: number): Point =>
  [lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t)];
export function shade(a: number, b: number, t: number) {
  const w = clamp(t);
  return (Math.round(lerp(a >> 16, b >> 16, w)) << 16)
    | (Math.round(lerp((a >> 8) & 255, (b >> 8) & 255, w)) << 8)
    | Math.round(lerp(a & 255, b & 255, w));
}

export function sample(count: number, path: (t: number) => Point) {
  return Array.from({ length: count + 1 }, (_, i) => path(i / count));
}

export function curve(a: Point, b: Point, deflection: Point, count = 12) {
  return sample(count, t => {
    const s = 4 * t * (1 - t);
    return plus(mix(a, b, t), [deflection[0] * s, deflection[1] * s, deflection[2] * s]);
  });
}

/** Uniform stations let an artist pinch a form just by adding a row of smaller radii. */
export function cubic(rows: ArrayLike<number>[], f: number, col: number) {
  const t = clamp(f) * (rows.length - 1);
  const i = Math.min(rows.length - 2, Math.floor(t));
  const q = t - i;
  const a = rows[Math.max(0, i - 1)][col], b = rows[i][col];
  const c = rows[i + 1][col], d = rows[Math.min(rows.length - 1, i + 2)][col];
  return b + .5 * q * (c - a + q * (2 * a - 5 * b + 4 * c - d + q * (3 * (b - c) + d - a)));
}

/** Multiple lofts share one set of attributes and one draw per finish. */
export class Loft {
  private xyz: number[] = [];
  private rgb: number[] = [];
  private uv: number[] = [];
  private index: number[] = [];
  private ids: number[] = [];
  private weights: number[] = [];
  private seams: number[] = [];
  private pigment = new THREE.Color();
  skin: Part | number = 0;

  constructor(readonly rig?: Skeleton) {}

  get vertexCount() { return this.xyz.length / 3; }
  get indexCount() { return this.index.length; }

  surface(n: number, m: number, field: Field, paint: Paint, uv?: UV, close = false) {
    const start = this.xyz.length / 3;
    for (let i = 0; i <= n; i++) {
      const u = i / n;
      for (let j = 0; j <= m; j++) {
        const v = j / m, p = field(u, v);
        const c = this.pigment.setHex(typeof paint === "number" ? paint : paint(u, v, p));
        this.xyz.push(...p);
        this.rgb.push(c.r, c.g, c.b);
        if (uv) this.uv.push(...uv(u, v, p));
        else this.uv.push(u, v);
        if (this.rig) {
          if (typeof this.skin === "number") {
            this.ids.push(this.skin, 0, 0, 0);
            this.weights.push(1, 0, 0, 0);
          } else {
            const [a, b, w] = this.skin(u, v, p);
            this.ids.push(a, b, 0, 0);
            this.weights.push(1 - clamp(w), clamp(w), 0, 0);
          }
        }
        if (i < n && j < m) {
          const a = start + i * (m + 1) + j, b = a + m + 1;
          this.index.push(a, a + 1, b, a + 1, b + 1, b);
        }
      }
      if (close) this.seams.push(start + i * (m + 1), start + i * (m + 1) + m);
    }
  }

  /** A closed section swept on a parallel transported frame. No Frenet flips at bends. */
  sweep(rows: Section[], paint: Paint, sides = 10, detail = 2, up?: Point,
    relief?: (distance: number, angle: number) => number) {
    const stations = rows.map(([x, y, z, a, b = a]) => [x, y, z, a, b]);
    const steps = (stations.length - 1) * detail;
    const axis = new THREE.Vector3(), right = new THREE.Vector3(), top = new THREE.Vector3();
    const at = (t: number, i: number) => cubic(stations, t, i);
    let x = 0, y = 0, z = 0, w = 0, h = 0;
    this.surface(steps, sides, (t, s) => {
      if (s === 0) {
        x = at(t, 0); y = at(t, 1); z = at(t, 2);
        w = Math.max(.0001, at(t, 3)); h = Math.max(.0001, at(t, 4));
        const prev = t - .25 / steps, next = t + .25 / steps;
        axis.set(at(next, 0) - at(prev, 0), at(next, 1) - at(prev, 1), at(next, 2) - at(prev, 2)).normalize();
        if (t === 0) {
          if (up) top.set(...up);
          else if (Math.abs(axis.y) < .85) top.set(0, 1, 0);
          else top.set(0, 0, 1);
        }
        right.crossVectors(top, axis);
        if (right.lengthSq() < .00001) right.set(1, 0, 0).cross(axis);
        right.normalize();
        top.crossVectors(axis, right).normalize();
      }
      const delta = relief?.(t, s * tau) ?? 0;
      const a = Math.cos(s * tau) * (w + delta), b = Math.sin(s * tau) * (h + delta);
      return [x + right.x * a + top.x * b, y + right.y * a + top.y * b, z + right.z * a + top.z * b];
    }, paint, (u, v) => [u, v * .32], true);
  }

  line(path: Point[], radius: number, paint: Paint, sides = 6, detail = 1) {
    this.sweep(path.map(p => [...p, radius]), paint, sides, detail);
  }

  bead([x, y, z]: Point, a: number, b: number, d: number, paint: Paint, sides = 9, rings = 6) {
    this.surface(rings, sides, (t, s) => {
      const r = Math.sin(t * Math.PI);
      return [x + a * r * Math.cos(s * tau), y - b * Math.cos(t * Math.PI), z - d * r * Math.sin(s * tau)];
    }, paint, undefined, true);
  }

  ring(p: Point, a: number, b: number, radius: number, paint: Paint, plane: "xy" | "xz" | "yz" = "xy", steps = 20) {
    this.line(sample(steps, t => {
      const u = a * Math.cos(t * tau), v = b * Math.sin(t * tau);
      return plus(p, plane === "xy" ? [u, v, 0] : plane === "xz" ? [u, 0, v] : [0, v, u]);
    }), radius, paint);
  }

  mount(parent: THREE.Object3D, name: string, material: THREE.Material, shadow = true) {
    const geo = new THREE.BufferGeometry();
    geo.setAttribute("position", new THREE.Float32BufferAttribute(this.xyz, 3));
    geo.setAttribute("color", new THREE.Float32BufferAttribute(this.rgb, 3));
    geo.setAttribute("uv", new THREE.Float32BufferAttribute(this.uv, 2));
    geo.setIndex(this.index);
    geo.computeVertexNormals();
    const n = geo.getAttribute("normal"), mid = new THREE.Vector3();
    for (let k = 0; k < this.seams.length; k += 2) {
      const a = this.seams[k], b = this.seams[k + 1];
      mid.set(n.getX(a) + n.getX(b), n.getY(a) + n.getY(b), n.getZ(a) + n.getZ(b)).normalize();
      n.setXYZ(a, mid.x, mid.y, mid.z);
      n.setXYZ(b, mid.x, mid.y, mid.z);
    }
    let model: THREE.Mesh;
    if (this.rig) {
      geo.setAttribute("skinIndex", new THREE.Uint16BufferAttribute(this.ids, 4));
      geo.setAttribute("skinWeight", new THREE.Float32BufferAttribute(this.weights, 4));
      const skinned = new THREE.SkinnedMesh(geo, material);
      skinned.bind(this.rig.bind(), new THREE.Matrix4());
      // The live skeleton may extend a fin well outside the rest pose.
      geo.computeBoundingSphere();
      skinned.boundingSphere = geo.boundingSphere!.clone();
      skinned.boundingSphere.radius *= 1.65;
      model = skinned;
    } else model = new THREE.Mesh(geo, material);
    model.name = name;
    model.receiveShadow = true;
    model.castShadow = shadow;
    parent.add(model);
    return model;
  }
}

export class Skeleton {
  bones: THREE.Bone[] = [];
  private locations: Point[] = [];
  private skeleton?: THREE.Skeleton;
  constructor(readonly parent: THREE.Group) {
    this.joint("heart", [0, 0, 0]);
  }
  /** Authored pivots are always in bind space, even for nested joints. */
  joint(name: string, pivot: Point, anchor = 0) {
    const bone = new THREE.Bone(), center: Point = this.locations[anchor] ?? [0, 0, 0];
    bone.name = name;
    bone.position.set(pivot[0] - center[0], pivot[1] - center[1], pivot[2] - center[2]);
    (this.bones[anchor] ?? this.parent).add(bone);
    this.locations.push(pivot);
    this.bones.push(bone);
    return this.bones.length - 1;
  }
  bind() {
    if (!this.skeleton) {
      this.parent.updateMatrixWorld(true);
      this.skeleton = new THREE.Skeleton(this.bones);
    }
    return this.skeleton;
  }
}

export function finish(options: THREE.MeshStandardMaterialParameters = {}) {
  return new THREE.MeshStandardMaterial({ vertexColors: true, side: THREE.DoubleSide, roughness: .63, ...options });
}

/** Salt-wet surfaces pick up the blue sky and a thin strip of warm horizon.
 * Reconstruct both lobes from each fragment's normal, including bump and
 * skinning, without rendering another cubemap for a moving ship. */
export function saltGlaze(options: THREE.MeshStandardMaterialParameters = {}) {
  const material = finish(options);
  material.onBeforeCompile = shader => {
    shader.fragmentShader = shader.fragmentShader.replace("#include <opaque_fragment>", `
      vec3 V = normalize(vViewPosition);
      vec3 R = inverseTransformDirection(reflect(-V,normal),viewMatrix);
      float edge = pow(1.0 - clamp(dot(V,normal),0.,1.),3.6);
      vec3 seaSky = mix(vec3(.058,.119,.163),vec3(.55,.646,.85),smoothstep(-.3,.25,R.y));
      seaSky += vec3(.95,.497,.218) * exp(-29.0 * R.y * R.y);
      float polish = (1.0 - .835*roughnessFactor);
      outgoingLight += seaSky * polish * (.032 + edge * .368 + .063*metalnessFactor);
      #include <opaque_fragment>
    `);
  };
  return material;
}

/** Dark channels in the cedar and waxed seams collect water. Exposed fibres
 * scatter more skylight. Use the same texel as the pigment and preserve the
 * effect on the animated sleeve, harness and tiller after skinning. */
export function oiled(map: THREE.Texture, bumpScale: number, midpoint: number) {
  const material = saltGlaze({ map, bumpMap: map, bumpScale });
  const glaze = material.onBeforeCompile;
  material.onBeforeCompile = (shader, renderer) => {
    glaze.call(material, shader, renderer);
    shader.uniforms.oilLevel = { value: midpoint };
    shader.vertexShader = "varying float vDrain;\n" +
      shader.vertexShader.replace("#include <project_vertex>", `
        #include <project_vertex>
        vDrain = (modelMatrix*vec4(transformed,1.)).y;
      `);
    shader.fragmentShader = "varying float vDrain; uniform float oilLevel;\n" +
      shader.fragmentShader.replace("#include <roughnessmap_fragment>", `
        #include <roughnessmap_fragment>
        float grain = dot(sampledDiffuseColor.rgb,vec3(.286,.618,.096))/oilLevel;
        float fibre = smoothstep(.601,1.53,grain);
        float glaze = 1.-smoothstep(.051,.393,vDrain+.066*fibre);
        roughnessFactor = clamp(roughnessFactor+.24*(fibre-.424)-.123*glaze,.159,.89);
        diffuseColor.rgb *= (.912+.193*fibre)*(1.-.124*glaze);
      `);
  };
  return material;
}

export function release(root: THREE.Group) {
  const geometry = new Set<THREE.BufferGeometry>(), materials = new Set<THREE.Material>();
  const textures = new Set<THREE.Texture>(), rigs = new Set<THREE.Skeleton>();
  root.traverse(o => {
    if (o instanceof THREE.Mesh || o instanceof THREE.Line || o instanceof THREE.Points) {
      geometry.add(o.geometry);
      if (o instanceof THREE.SkinnedMesh) rigs.add(o.skeleton);
      for (const m of Array.isArray(o.material) ? o.material : [o.material]) {
        materials.add(m);
        if (m.map) textures.add(m.map);
      }
    }
  });
  root.removeFromParent();
  for (const collection of [geometry, materials, textures, rigs]) for (const item of collection) item.dispose();
}
