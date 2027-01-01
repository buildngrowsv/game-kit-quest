import * as T from "three";
import { cos, sin, TAU, seeded, type P } from "./atelier";

/** Soft contact prints, lantern spill, kiln soot and sea mist. All share the host clock. */
export class TideLight {
  private points: number[] = [];
  private colours: number[] = [];
  private size: number[] = [];
  private coords: number[] = [];
  private stain: number[] = [];
  private index: number[] = [];
  private random = seeded(908);
  constructor(readonly clock: { value: number }) {}
  pool(x: number, y: number, z: number, w: number, d: number, alpha = 0.62, hex = 0x0e121f) {
    const start = this.coords.length / 3;
    const colour = new T.Color(hex);
    this.coords.push(x, y, z);
    this.stain.push(colour.r, colour.g, colour.b, alpha);
    for (let i = 0; i < 16; i++) {
      for (const radius of [0.49, 1]) {
        this.coords.push(x + radius * w * cos((i * TAU) / 16), y, z + radius * d * sin((i * TAU) / 16));
        this.stain.push(colour.r, colour.g, colour.b, radius < 1 ? alpha * 0.7 : 0);
      }
      const a = start + 1 + 2 * i,
        b = start + 1 + 2 * ((i + 1) % 16);
      this.index.push(start, b, a, a, b, b + 1, a, b + 1, a + 1);
    }
  }
  glow(x: number, y: number, z: number, h: number, colour: number) {
    this.particle([x, y, z], h, colour, 0);
  }
  vent(x: number, y: number, z: number, hot = false) {
    for (let j = 0; j < 15; j++) {
      this.particle([x, y, z], 0.68 + this.random(), hot ? 0xf7bb91 : 0xb2bbc4, 1);
    }
    if (hot)
      for (let j = 0; j < 34; j++) {
        this.particle([x, y, z], 0.03 + this.random() * 0.075, 0xff9638, 2);
      }
  }
  petals(x: number, y: number, z: number, colour: number) {
    for (let i = 0; i < 85; i++) this.particle([x, y, z], 0.04 + this.random() * 0.1, colour, 3);
  }
  private particle(p: P, radius: number, hex: number, role: number) {
    const c = new T.Color(hex);
    this.points.push(...p);
    this.colours.push(c.r, c.g, c.b);
    this.size.push(radius, this.random(), role, this.random());
  }
  hang(parent: T.Object3D) {
    if (this.coords.length) {
      const g = new T.BufferGeometry();
      g.setAttribute("position", new T.Float32BufferAttribute(this.coords, 3));
      g.setAttribute("color", new T.Float32BufferAttribute(this.stain, 4));
      g.setIndex(this.index);
      const m = new T.Mesh(g, new T.MeshBasicMaterial({ transparent: true, vertexColors: true, depthWrite: false }));
      m.name = "Contact and bounced light";
      parent.add(m);
    }
    if (!this.points.length) return;
    const g = new T.BufferGeometry();
    g.setAttribute("position", new T.Float32BufferAttribute(this.points, 3));
    g.setAttribute("lit", new T.Float32BufferAttribute(this.colours, 3));
    g.setAttribute("flue", new T.Float32BufferAttribute(this.size, 4));
    g.computeBoundingSphere();
    if (g.boundingSphere) g.boundingSphere.radius += 13;
    const height = { value: 900 };
    const m = new T.ShaderMaterial({
      uniforms: { clock: this.clock, screenHeight: height },
      transparent: true,
      depthWrite: false,
      vertexShader: `
        uniform float clock, screenHeight;
        attribute vec3 lit;
        attribute vec4 flue;
        varying vec3 tint;
        varying float fade, halo;
        void main() {
          vec3 p = position;
          float size = flue.x;
          float seed = flue.y;
          float turn = flue.w * 6.28318;
          halo = 1.;
          tint = lit;
          fade = .45 + .05 * sin(turn + clock*4.);
          if (flue.z > .5 && flue.z < 2.5) {
            bool spark = flue.z > 1.5;
            float t = fract(clock * (spark ? .42 : .154) + seed);
            p.y += t * 5.3;
            p.x += t*(1. + 4.1*t) + (.16+t)*cos(turn + 6.*t);
            p.z += t * 2. * sin(turn + t * 4.);
            fade = (1. - t) * (spark ? 1. : .17);
            size *= spark ? 1. : (.46 + 2.3*t);
            halo = spark ? 0. : .5;
          } else if (flue.z > 2.5) {
            float t = fract(clock * .091 + seed);
            p.y -= t * 10.;
            p.x += t*6. + 8.*cos(turn) + .4*sin(clock*2.+seed*5.);
            p.z += 6.*sin(turn) + sin(clock*.7 + seed*9.);
            fade = sin(t*3.14159) * .92;
            halo = .0;
          }
          vec4 eye = modelViewMatrix * vec4(p,1.);
          float depth = max(1.,-eye.z);
          gl_Position = projectionMatrix * eye;
          gl_PointSize = clamp(size * projectionMatrix[1][1] * screenHeight * .5 / depth,1.,220.);
          fade *= exp(-depth * depth * .000081);
          if (flue.z < .5) {
            gl_Position.z -= .09 * (.06 + size*.27) / depth;
          }
        }
      `,
      fragmentShader: `
        varying vec3 tint;
        varying float fade, halo;
        void main() {
          vec2 v = gl_PointCoord*2.-1.;
          float r = dot(v,v);
          float a = max(0.,1.-r);
          if (halo > .7) a = pow(a,2.) / (1.+r*15.);
          else if (halo > .1) a *= a;
          else a = smoothstep(.0,.45,a);
          gl_FragColor = vec4(tint,a * fade);
          #include <tonemapping_fragment>
          #include <colorspace_fragment>
        }
      `,
    });
    const points = new T.Points(g, m),
      viewport = new T.Vector4();
    points.name = "Smoke, fireflies and lamplight";
    points.onBeforeRender = (renderer) => {
      height.value = renderer.getCurrentViewport(viewport).w;
    };
    points.renderOrder = 2;
    parent.add(points);
  }
}
