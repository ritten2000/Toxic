import type { DataTexture } from 'three';
import {
  BackSide, CapsuleGeometry, CircleGeometry, Color, Float32BufferAttribute, Group, InstancedMesh, Matrix4, Mesh, MeshStandardMaterial, Object3D, PlaneGeometry, ShaderMaterial, SphereGeometry, TorusGeometry, Vector3, type BufferGeometry,
} from 'three';
import { Batter, CRUST, place, sheet, SKIN, then, type Form } from './KartBatter.ts';
import { HALF_WIDTH, type KartTrack } from './KartTrack.ts';

type Clock = { value: number };

/** How long it takes to swallow a kart, and to let it out on the other side, seconds. */
const GULP = { shut: 0.14, open: 0.55 } as const;
/** Height of the milk on which everything floats. */
const MILK = -0.12;
const HASH = 'float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }';
/** A closed curtain of warm light, the way home. `shape` gives its points, by the turn and the way out from the middle, both 0..1. */
function glow(shape: (turn: number, way: number, out: Vector3) => Vector3, time: Clock, colours: readonly [dark: number, fold: number, core: number]): Mesh<BufferGeometry, ShaderMaterial> {
  const uv: number[] = [];
  const g = sheet(56, 14, (u, v, out) => {
    uv.push(u, v);
    return shape(u, v, out);
  });
  g.setAttribute('uv', new Float32BufferAttribute(uv, 2));
  const mesh = new Mesh(g, new ShaderMaterial({
    side: 2,
    uniforms: { uTime: time, uDark: { value: new Color(colours[0]) }, uFold: { value: new Color(colours[1]) }, uCore: { value: new Color(colours[2]) } },
    vertexShader: 'varying vec2 vUv;\nvoid main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: /* glsl */ `
      uniform float uTime;
      uniform vec3 uDark, uFold, uCore;
      varying vec2 vUv;
      void main() {
        float d = vUv.y;
        // Light that runs outwards in soft rings.
        float ring = 0.5 + 0.5 * sin(d * 14.0 - uTime * 3.0);
        vec3 c = mix(uFold, uDark, smoothstep(0.35, 1.05, d)) * (0.85 + 0.25 * ring);
        c += uCore * exp(-d * d * 5.0) * 0.8;
        gl_FragColor = vec4(c, 1.0);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
  }));
  mesh.name = 'WayHome';
  return mesh;
}

/**
 * The other side of the child: whoever is swallowed in Waffletown comes out in a night full of waffles, over a galaxy of milk.
 * From the throat up to the door of the hall only this world is there; at both ends something closes over the picture for a moment: a mouth on the way in, a doughnut on the way out.
 */
export class KartDream {
  readonly group = new Group();
  /** Closes over the picture; it is always in the scene. */
  readonly veil: Mesh<PlaneGeometry, ShaderMaterial>;
  /** Whether the player is in this world. */
  inside = false;
  /** The way in and the way out, metres along the track. */
  readonly throat: number;
  readonly exit: number;
  private readonly track: KartTrack;
  private readonly time: Clock;
  private readonly crumbs: { readonly mesh: InstancedMesh; readonly at: readonly Vector3[] }[] = [];
  private readonly planets: { readonly o: Object3D; readonly turn: number }[] = [];
  private readonly sky: Mesh;
  private readonly rocket = new Group();
  private readonly spin = new Object3D();
  /** Seconds since the mouth began to close; below 0 there is none. */
  private since = -1;
  private swapped = false;

  constructor(track: KartTrack, grain: DataTexture, time: Clock) {
    this.track = track;
    this.time = time;
    this.throat = track.throat;
    this.exit = track.door;
    this.sky = KartDream.dome(time);
    this.veil = KartDream.curtain(time);
    this.group.add(this.sky, KartDream.milk(time), this.home(grain));
    this.heaven(grain);
    this.drift(grain);
    this.group.name = 'Dream';
    this.group.visible = false;
  }

  /** Is this place, metres along the track, in the other world? */
  holds(s: number): boolean {
    return this.track.within([this.throat, this.exit], s);
  }

  /** Goes there or back without a mouth shutting, for a new race or another view. */
  snap(s: number): void {
    this.inside = this.holds(s);
    this.since = -1;
    this.group.visible = this.inside;
    this.veil.visible = false;
  }

  /** Follows the player at `s`; tells when it is swallowed and when the worlds change places behind it. */
  update(dt: number, s: number, eye: Vector3): 'none' | 'gulp' | 'swap' {
    let news: 'none' | 'gulp' | 'swap' = 'none';
    // A little before the curtain, or the camera would see it split; wide of it before it turns back.
    const reach = this.inside ? [this.throat - 7, this.exit - 2.2] as const : [this.throat - 2.2, this.exit - 7] as const;
    const wanted = this.track.within(reach, s);
    if (this.since < 0 && wanted !== this.inside) {
      this.since = 0;
      this.swapped = false;
      news = 'gulp';
    }
    if (this.since >= 0) {
      this.since += dt;
      if (!this.swapped && this.since >= GULP.shut) {
        this.swapped = true;
        this.inside = !this.inside;
        this.group.visible = this.inside;
        news = 'swap';
      }
      if (this.since >= GULP.shut + GULP.open) this.since = -1;
    }
    const { uShut, uShape, uHome } = this.veil.material.uniforms;
    this.veil.visible = this.since >= 0;
    const t = this.since < GULP.shut ? this.since / GULP.shut : 1 - (this.since - GULP.shut) / GULP.open;
    uShut!.value = this.since < 0 ? 0 : Math.min(1, t);
    uShape!.value = window.innerWidth / window.innerHeight;
    uHome!.value = this.inside === this.swapped ? 0 : 1;
    if (this.inside) this.move(eye);
    return news;
  }

  private move(eye: Vector3): void {
    const t = this.time.value;
    const { spin, rocket } = this;
    this.sky.position.copy(eye);
    for (const { o, turn } of this.planets) o.rotation.y = t * turn;
    let n = 0;
    for (const { mesh, at } of this.crumbs) {
      for (let i = 0; i < at.length; i++, n++) {
        const p = at[i]!;
        spin.position.set(p.x, p.y + 0.5 * Math.sin(t * 0.7 + n), p.z);
        spin.rotation.set(t * (0.16 + 0.05 * (n % 5)) + n, t * (0.22 - 0.06 * (n % 4)) + n * 2, 0);
        spin.scale.setScalar(0.7 + 0.23 * (n % 6));
        spin.updateMatrix();
        mesh.setMatrixAt(i, spin.matrix);
      }
      mesh.instanceMatrix.needsUpdate = true;
    }
    // The rocket goes round the looping, nose first, up and down.
    const a = t * 0.42;
    rocket.position.set(122 + 34 * Math.cos(a), 25 + 6 * Math.sin(a * 2), 42 + 30 * Math.sin(a));
    rocket.lookAt(122 + 34 * Math.cos(a + 0.1), 25 + 6 * Math.sin(a * 2 + 0.2), 42 + 30 * Math.sin(a + 0.1));
  }

  // --------------------------------------------------------------------------------------------------- what is there

  private static dome(time: Clock): Mesh {
    const sky = new Mesh(new SphereGeometry(380, 40, 24), new ShaderMaterial({
      side: BackSide, depthWrite: false, uniforms: { uTime: time },
      vertexShader: 'varying vec3 vWay;\nvoid main() { vWay = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
      fragmentShader: /* glsl */ `
        uniform float uTime;
        varying vec3 vWay;
        ${HASH}
        float noise(vec2 p) {
          vec2 i = floor(p), f = fract(p);
          f = f * f * (3.0 - 2.0 * f);
          return mix(mix(hash(i), hash(i + vec2(1.0, 0.0)), f.x), mix(hash(i + vec2(0.0, 1.0)), hash(i + 1.0), f.x), f.y);
        }
        float fbm(vec2 p) { return 0.5 * noise(p) + 0.27 * noise(p * 2.1 + 7.0) + 0.15 * noise(p * 4.3 + 3.0) + 0.08 * noise(p * 8.7); }
        void main() {
          vec3 d = normalize(vWay);
          vec3 c = mix(vec3(0.13, 0.035, 0.17), vec3(0.008, 0.007, 0.045), smoothstep(-0.02, 0.5, d.y));
          // A band of spilt milk from one side to the other, with caramel in it.
          float over = dot(d, normalize(vec3(0.35, 0.55, 0.75)));
          vec2 q = d.xz * 2.4 / (d.y + 0.6) + vec2(3.0, 8.0);
          float cloud = fbm(q * 1.7 + 0.01 * uTime);
          float band = exp(-over * over * 16.0) * smoothstep(0.32, 0.75, cloud) * 0.62;
          c += band * mix(vec3(0.62, 0.42, 0.75), vec3(1.0, 0.72, 0.42), smoothstep(0.35, 0.65, fbm(q * 2.3 + 9.0)));
          c += 0.09 * vec3(0.05, 0.55, 0.62) * smoothstep(0.42, 0.75, fbm(q * 1.1 + 21.0));
          // Stars like grains of sugar, some of which twinkle.
          for (int i = 0; i < 2; i++) {
            float k = float(i);
            vec3 cube = d * (46.0 + 44.0 * k);
            vec3 cell = floor(cube);
            float h = hash(cell.xy + cell.z * 17.3 + k);
            float far = length(fract(cube) - 0.5);
            c += step(0.9, h) * (1.0 - smoothstep(0.05, 0.24, far)) * (0.6 + 0.6 * sin(uTime * (1.0 + 3.0 * fract(h * 57.0)) + h * 90.0)) * mix(vec3(1.0, 0.82, 0.6), vec3(0.75, 0.85, 1.0), fract(h * 31.0)) * 1.8;
          }
          // Now and then something falls.
          float when = floor(uTime / 2.6);
          float t = fract(uTime / 2.6);
          vec2 at = vec2(atan(d.x, d.z), d.y);
          vec2 from = vec2(hash(vec2(when, 1.0)) * 6.28 - 3.14, 0.45 + 0.35 * hash(vec2(when, 2.0)));
          vec2 way = normalize(vec2(hash(vec2(when, 3.0)) - 0.5, -0.45));
          vec2 rel = at - from - way * t * 1.3;
          float back = -dot(rel, way);
          c += vec3(1.0, 0.85, 0.65) * 2.0 * smoothstep(0.0, 0.01, back) * exp(-back * 9.0) * (1.0 - smoothstep(0.001, 0.006, abs(rel.x * way.y - rel.y * way.x))) * (1.0 - t);
          gl_FragColor = vec4(c, 1.0);
          #include <tonemapping_fragment>
          #include <colorspace_fragment>
        }`,
    }));
    sky.renderOrder = -10;
    sky.frustumCulled = false;
    sky.name = 'DreamSky';
    return sky;
  }

  /** No ground, but milk that is stirred round the looping, with stars in it. */
  private static milk(time: Clock): Mesh {
    const mesh = new Mesh(new CircleGeometry(400, 64).rotateX(-Math.PI / 2).translate(122, MILK, 42), new ShaderMaterial({
      uniforms: { uTime: time },
      vertexShader: 'varying vec3 vAt;\nvoid main() { vAt = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
      fragmentShader: /* glsl */ `
        uniform float uTime;
        varying vec3 vAt;
        ${HASH}
        void main() {
          vec2 p = vAt.xz - vec2(122.0, 42.0);
          float r = length(p);
          float a = atan(p.y, p.x);
          float arm = a * 2.0 + 5.2 * log(r + 6.0) - uTime * 0.35;
          float ripple = 0.35 * sin(a * 7.0 + r * 0.21 - uTime * 0.5) + 0.2 * sin(p.x * 0.33 + uTime * 0.6) * sin(p.y * 0.29);
          float cream = smoothstep(-0.25, 0.95, sin(arm + ripple)) * exp(-r * 0.0085);
          float vein = pow(0.5 + 0.5 * sin(arm * 3.0 + ripple * 3.0), 8.0) * exp(-r * 0.013);
          vec3 c = mix(vec3(0.02, 0.01, 0.07), vec3(0.42, 0.29, 0.44), cream * 0.8);
          c = mix(c, vec3(0.7, 0.3, 0.08), vein * 0.4 * (1.0 - cream));
          vec2 cell = floor(p / 1.7);
          vec2 dot_ = fract(p / 1.7) - 0.25 - 0.5 * vec2(hash(cell + 4.0), hash(cell + 9.0));
          float pixel = fwidth(p.x) + fwidth(p.y);
          c += step(0.86, hash(cell)) * (1.0 - smoothstep(0.02, 0.05 + pixel, length(dot_))) * (1.0 - smoothstep(0.1, 0.6, pixel)) * (0.6 + 0.5 * sin(uTime * 2.0 + hash(cell) * 60.0)) * vec3(1.0, 0.85, 0.6) * 1.4;
          // Far away it goes over into the sky.
          c = mix(c, vec3(0.13, 0.035, 0.17), smoothstep(70.0, 300.0, distance(vAt, cameraPosition)));
          gl_FragColor = vec4(c, 1.0);
          #include <tonemapping_fragment>
          #include <colorspace_fragment>
        }`,
    }));
    mesh.name = 'Milk';
    return mesh;
  }

  /** Planets that came out of an iron, an oven and a jar. */
  private heaven(grain: DataTexture): void {
    const ball = (r: number): Form => (u, v, depth, out) => {
      const [a, b] = [-u * Math.PI * 2, (v - 0.5) * Math.PI * 0.985];
      return out.set(Math.cos(a) * Math.cos(b), Math.sin(b), Math.sin(a) * Math.cos(b)).multiplyScalar(r - depth);
    };
    const flat = new Matrix4();
    const make = (at: readonly [number, number, number], tilt: number, turn: number, build: (b: Batter) => void): void => {
      const b = new Batter();
      build(b);
      const spinning = new Group();
      spinning.add(...b.build(grain, this.time));
      const leaning = new Group();
      leaning.add(spinning);
      leaning.position.set(...at);
      leaning.rotation.z = tilt;
      this.planets.push({ o: spinning, turn });
      this.group.add(leaning);
    };
    // A waffle with a ring of biscuit and fruit, where the road first looks.
    make([225, 46, 52], 0.42, 0.05, (b) => {
      b.face(ball(20), { cols: 30, rows: 15, crust: CRUST.golden, pit: 1.3, ridge: 0.14, dust: 0.35, lit: 0.05 });
      const ring = (sign: number): Form => (u, v, depth, out) => {
        const a = -sign * u * Math.PI * 2;
        const r = 27 + 11 * v;
        return out.set(Math.cos(a) * r, sign * (0.5 - depth), Math.sin(a) * r);
      };
      for (const sign of [1, -1]) b.face(ring(sign), { cols: 72, rows: 4, crust: CRUST.crisp, pit: 0.3, ridge: 0.12, dust: 0.3 });
      for (let k = 0; k < 13; k++) {
        const a = k * 0.483 + 0.2 * b.random();
        b.berry(place(Math.cos(a) * 32, 0.4, Math.sin(a) * 32, a), 1.3 + 0.6 * b.random());
      }
    });
    // A dark one with cream on its poles, beyond the looping.
    make([18, 52, -34], -0.3, -0.06, (b) => {
      b.face(ball(16), { cols: 24, rows: 12, crust: CRUST.dark, pit: 1.1, ridge: 0.15, lit: 0.09 });
      b.add(new SphereGeometry(16.5, 32, 10, 0, Math.PI * 2, 0, 0.62), 0xf6ead6, SKIN.cream, flat);
      b.berry(place(0, 15.8, 0), 3);
    });
    // A doughnut moon with icing, high over the bend.
    make([190, 60, -40], 0.9, 0.09, (b) => {
      b.add(new TorusGeometry(10, 4.6, 20, 56).rotateX(Math.PI / 2), 0xc98238, SKIN.cream, flat);
      KartDream.icing(b, flat, 10, 4.6, 0xe97fb0);
    });
    // A caramel sweet, small and near.
    make([96, 34, -22], 0.2, 0.16, (b) => {
      b.add(new SphereGeometry(6, 32, 22), 0xb8540e, SKIN.ice, flat);
      for (let k = 0; k < 5; k++) b.add(new TorusGeometry(6.02 * Math.cos((k - 2) * 0.5), 0.34, 8, 48).rotateX(Math.PI / 2).translate(0, 6.02 * Math.sin((k - 2) * 0.5), 0), 0xf4e2bd, SKIN.cream, flat);
    });

    // A rocket out of a wafer cone, with three scoops of ice cream behind and fire from its tail.
    const b = new Batter();
    const nose = new Matrix4().makeRotationX(Math.PI / 2);
    b.face((u, v, depth, out) => {
      const a = -u * Math.PI * 2;
      const r = 2.3 * (1 - v) + 0.05 - depth;
      return out.set(Math.cos(a) * r, v * 8, Math.sin(a) * r).applyMatrix4(nose);
    }, { cols: 12, rows: 12, crust: CRUST.crisp, pit: 0.1, ridge: 0.12 });
    [0xf4e6c6, 0xe58aa6, 0x5a2c14].forEach((c, k) => { b.add(new SphereGeometry(2.4 - 0.3 * k, 20, 14), c, SKIN.cream, place(0, 0, -1.1 - 2.4 * k)); });
    for (let k = 0; k < 3; k++) b.waffle(then(new Matrix4().makeRotationZ((k / 3) * Math.PI * 2), place(0, 3, -2.6, Math.PI / 2)), 3, 2.6, 0.4, { cols: 3, rows: 3, crust: CRUST.golden, pit: 0.12 });
    this.rocket.add(...b.build(grain, this.time));
    const fire = new Mesh(new SphereGeometry(1.5, 14, 10).scale(1, 1, 3.2).translate(0, 0, -10.5), new ShaderMaterial({
      transparent: true, depthWrite: false, uniforms: { uTime: this.time },
      vertexShader: 'varying float vBack;\nuniform float uTime;\nvoid main() { vBack = (-position.z - 5.7) / 9.6; vec3 p = position; p.xy *= (1.1 - 0.8 * vBack) * (1.0 + 0.16 * sin(uTime * 31.0 + position.z * 3.0)); gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0); }',
      fragmentShader: 'varying float vBack;\nvoid main() { gl_FragColor = vec4(mix(vec3(1.6, 1.3, 0.7), vec3(1.4, 0.3, 0.35), vBack), 0.9 * (1.0 - vBack)); #include <colorspace_fragment>\n}'.replace('; #include', ';\n#include'),
    }));
    this.rocket.add(fire);
    this.group.add(this.rocket);
  }

  /** Icing over the upper half of a ring that lies flat, with sprinkles. */
  private static icing(b: Batter, m: Matrix4, r: number, thick: number, colour: number): void {
    b.add(sheet(90, 12, (u, v, out) => {
      const a = u * Math.PI * 2;
      const drip = 1.32 + 0.16 * Math.sin(a * 7) + 0.1 * Math.sin(a * 12 + 1);
      const c = (v * 2 - 1) * drip;
      const q = thick * (1.045 - 0.04 * Math.abs(v * 2 - 1) ** 8);
      return out.set(Math.cos(a) * (r + Math.sin(c) * q), Math.cos(c) * q, Math.sin(a) * (r + Math.sin(c) * q));
    }), colour, SKIN.ice, m);
    const hues = [0xf6d23c, 0x3fb8d4, 0xf4f0e6, 0x7ac74a, 0xe8452f] as const;
    for (let k = 0; k < 150; k++) {
      const [a, c] = [b.random() * Math.PI * 2, (b.random() * 2 - 1) * 1.1];
      const q = thick * 1.06;
      const lie = new Matrix4().makeRotationY(-a).multiply(new Matrix4().makeTranslation(r + Math.sin(c) * q, Math.cos(c) * q, 0)).multiply(new Matrix4().makeRotationZ(-c)).multiply(new Matrix4().makeRotationY(b.random() * 3));
      b.add(new CapsuleGeometry(thick * 0.035, thick * 0.17, 3, 6).rotateX(Math.PI / 2), hues[k % 5]!, SKIN.china, then(m, lie));
    }
  }

  /** The way home: a doughnut as high as a house, with the hall behind the curtain in it. */
  private home(grain: DataTexture): Group {
    const group = new Group();
    const b = new Batter();
    const upright = new Matrix4().makeRotationX(-Math.PI / 2);
    const [r, thick, high] = [7.4, 1.8, 2.3];
    b.add(new TorusGeometry(r, thick, 20, 64), 0xc98238, SKIN.cream, new Matrix4());
    KartDream.icing(b, upright, r, thick, 0xe97fb0);
    group.add(...b.build(grain, this.time));
    group.add(glow((u, v, out) => out.set(Math.cos(u * Math.PI * 2) * v * (r - thick * 0.7), Math.sin(u * Math.PI * 2) * v * (r - thick * 0.7), 1.4 * (1 - v) ** 2), this.time, [0x3a1206, 0xf0a52c, 0xfff0c4]));
    group.applyMatrix4(this.track.frame(this.exit, 0, high, new Matrix4()));
    return group;
  }

  /** Waffles, sweets and strawberries that float beside the road and turn over slowly. */
  private drift(grain: DataTexture): void {
    const flat = new Matrix4();
    const kinds: readonly ((b: Batter) => void)[] = [
      (b) => { b.waffle(flat, 2.6, 1.7, 0.42, { cols: 5, rows: 3, crust: CRUST.golden, pit: 0.13, dust: 0.5 }); },
      (b) => { b.dough(flat, 2, 1.8, 0.4, { across: 4, fine: 18 }); },
      (b) => { b.waffle(flat, 2.2, 2.2, 0.16, { cols: 7, rows: 7, crust: CRUST.dark, pit: 0.05 }, 1); },
      (b) => { b.berry(place(0, -0.8, 0), 0.72); },
      (b) => { b.add(new TorusGeometry(0.85, 0.42, 12, 28).rotateX(Math.PI / 2), 0xc98238, SKIN.cream, flat); KartDream.icing(b, flat, 0.85, 0.42, 0x8fd3e8); },
    ];
    const pick = new Batter();
    const places: Vector3[][] = kinds.map(() => []);
    const m = new Matrix4();
    const p = new Vector3();
    const { track } = this;
    let n = 0;
    for (let s = this.throat + 8; s < this.exit - 10; s += 2.6) {
      const side = n % 2 === 0 ? 1 : -1;
      const out = HALF_WIDTH + 3.4 + 20 * pick.random() ** 1.6;
      // Along the ground, also beside the looping.
      if (track.within([track.loop[0] + 6, track.loop[1] - 6], s)) continue;
      track.frame(s, side * out, 0, m);
      p.setFromMatrixPosition(m);
      p.y = 1.6 + 11 * pick.random();
      let free = true;
      for (let i = 0; i < track.count; i += 3) if (Math.hypot(track.px[i]! - p.x, track.pz[i]! - p.z) < HALF_WIDTH + 2.4 && Math.abs(track.py[i]! - p.y) < 9 && this.holds(i * track.spacing)) free = false;
      if (free) places[n % kinds.length]!.push(p.clone());
      n++;
    }
    kinds.forEach((bake, k) => {
      const b = new Batter();
      bake(b);
      for (const part of b.build(grain, this.time)) {
        if (!(part.material instanceof MeshStandardMaterial) || part.geometry.attributes.position!.count === 0) continue;
        const mesh = new InstancedMesh(part.geometry, part.material, places[k]!.length);
        mesh.frustumCulled = false;
        mesh.name = 'Drifting';
        this.crumbs.push({ mesh, at: places[k]! });
        this.group.add(mesh);
      }
    });
  }

  /** What shuts over the whole picture: `uShut` 1 is closed. */
  private static curtain(time: Clock): Mesh<PlaneGeometry, ShaderMaterial> {
    const mesh = new Mesh(new PlaneGeometry(2, 2), new ShaderMaterial({
      transparent: true, depthTest: false, depthWrite: false,
      uniforms: { uTime: time, uShut: { value: 0 }, uShape: { value: 1 }, uHome: { value: 0 } },
      vertexShader: 'varying vec2 vAt;\nvoid main() { vAt = position.xy; gl_Position = vec4(position.xy, 0.0, 1.0); }',
      fragmentShader: /* glsl */ `
        uniform float uTime, uShut, uShape, uHome;
        varying vec2 vAt;
        void main() {
          vec2 p = vAt * (uShape > 1.0 ? vec2(uShape, 1.0) : vec2(1.0, 1.0 / uShape));
          float open = 1.0 - uShut;
          vec2 full = vec2(max(uShape, 1.0), max(1.0 / uShape, 1.0)) * 1.75;
          // A mouth that shuts from above and below, with a bow in its upper lip; on the way home a round hole.
          float bow = p.y > 0.0 ? 0.12 * exp(-p.x * p.x * 14.0) : 0.0;
          float mouth = length(vec2(p.x / (full.x * (0.35 + 0.65 * open)), (p.y + bow * open) / (full.y * open + 0.001)));
          float round_ = length(p) / (length(full) * 0.75 * open + 0.001);
          float q = mix(mouth, round_, uHome);
          float cover = max(smoothstep(1.0, 1.04, q), step(0.995, uShut));
          if (cover < 0.004) discard;
          // From the lips inwards it gets darker, in a few soft folds.
          float fold = 0.5 + 0.5 * sin(log(max(q, 1.0)) * 9.0 - uTime * 2.0);
          vec3 flesh = mix(vec3(0.62, 0.1, 0.11), vec3(0.1, 0.006, 0.01), smoothstep(1.15, 4.0, q)) * (0.8 + 0.3 * fold);
          flesh = mix(vec3(0.82, 0.27, 0.25), flesh, smoothstep(1.12, 1.2, q));
          vec3 dough = mix(vec3(0.62, 0.27, 0.06), vec3(1.0, 0.72, 0.36), smoothstep(1.2, 4.0, q));
          dough = mix(vec3(0.85, 0.22, 0.45), dough, smoothstep(1.16, 1.22, q));
          vec3 c = mix(flesh, dough, uHome);
          gl_FragColor = vec4(c, cover);
          #include <tonemapping_fragment>
          #include <colorspace_fragment>
        }`,
    }));
    mesh.frustumCulled = false;
    mesh.renderOrder = 1000;
    mesh.visible = false;
    mesh.name = 'Veil';
    return mesh;
  }
}
