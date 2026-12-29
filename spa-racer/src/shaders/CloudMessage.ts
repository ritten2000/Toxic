import { type BufferAttribute, Group, Mesh, NoColorSpace, PlaneGeometry, ShaderMaterial, type IUniform } from 'three';
import { Picture } from '../core/Picture.ts';

const WIDTH = 512;
const HEIGHT = 256;
/** Degrees of sky one message covers. */
const SPAN = { width: 34, height: 13.5 } as const;
/** Where a message hangs as seen from a car on the straight, degrees. */
const AHEAD = { right: 22, up: 14 } as const;
const RADIUS = 10;
const FONT = "'Arial Rounded MT Bold', ui-rounded, 'Arial Black', system-ui, sans-serif";

const vertexShader = /* glsl */ `
  varying vec2 vUv;
  varying float vUp;
  void main() {
    vUv = uv;
    vUp = position.y / ${RADIUS.toFixed(1)};
    vec4 p = projectionMatrix * mat4(mat3(modelViewMatrix)) * vec4(position, 1.0);
    // At the far plane like the sky itself, so everything on earth stands in front of it.
    gl_Position = p.xyww;
  }
`;

const fragmentShader = /* glsl */ `
  varying vec2 vUv;
  varying float vUp;
  uniform sampler2D uMask;
  uniform vec3 uHorizon;
  uniform float uTime, uStorm, uShow;

  float hash(vec2 p) {
    p = fract(p * vec2(123.34, 456.21));
    p += dot(p, p + 45.32);
    return fract(p.x * p.y);
  }
  float noise(vec2 p) {
    vec2 i = floor(p), f = fract(p);
    f = f * f * (3.0 - 2.0 * f);
    return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), f.x), f.y);
  }
  float puffs(vec2 p) { return noise(p) * 0.55 + noise(p * 2.3 + 7.1) * 0.3 + noise(p * 5.1 + 3.7) * 0.15; }

  void main() {
    vec2 p = vUv * vec2(26.0, 39.0) + uTime * vec2(0.035, 0.012);
    vec2 bend = vec2(noise(p * 0.8), noise(p * 0.8 + 19.0)) - 0.5;
    vec2 at = vUv + bend * vec2(0.014, 0.009);
    float body = texture2D(uMask, at).r;
    float n = puffs(p);
    float density = body * 0.9 + (n - 0.5) * 0.95;
    float cloud = smoothstep(0.2, 0.85, density) * smoothstep(0.0, 0.35, body);
    // The sun stands high: the top of each puff is bright, the underside blue-grey.
    float above = texture2D(uMask, at + vec2(-0.006, 0.013)).r * 0.9 + (puffs(p + vec2(-0.16, 0.5)) - 0.5) * 0.95;
    float light = clamp(0.62 + (density - above) * 0.95, 0.0, 1.0);
    vec3 dark = mix(vec3(0.52, 0.57, 0.66), vec3(0.3, 0.32, 0.36), uStorm);
    vec3 bright = mix(vec3(0.95, 0.95, 0.96), vec3(0.52, 0.54, 0.57), uStorm);
    float haze = exp(-max(vUp, 0.0) * 11.0);
    gl_FragColor = vec4(mix(mix(dark, bright, light), uHorizon, haze * 0.35), cloud * 0.96 * uShow);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }
`;

/** A place in the sky with messages that take turns. */
export interface CloudSpot {
  /** Where along the lap the driver has it in front, metres. */
  readonly s: number;
  readonly texts: readonly string[];
  /** Takes over when the last lap of a race comes next. */
  readonly last?: string;
  /** Part of the lap where it stays away, because another message hangs near it, metres. */
  readonly gone?: readonly [number, number];
  /** Direction of travel there, radians. */
  readonly heading: number;
}

interface Place {
  readonly spot: CloudSpot;
  /** One for every text, and one more for the last lap. */
  readonly messages: readonly { readonly text: string; readonly mesh: Mesh }[];
  readonly shown: { value: number };
  turn: number;
  seen: boolean;
}

/** Clouds that spell an encouragement for the driver. They hang in the sky ahead of the straights. */
export class CloudMessage {
  readonly group = new Group();
  private readonly places: readonly Place[];
  private readonly rows: number;
  private readonly canvas = document.createElement('canvas');
  private readonly mask: Picture;
  private readonly puff: HTMLCanvasElement;
  private name: string | null = null;

  constructor(spots: readonly CloudSpot[], sky: Readonly<Record<'uHorizon' | 'uTime' | 'uStorm', IUniform>>) {
    this.rows = spots.reduce((n, spot) => n + spot.texts.length + (spot.last ? 1 : 0), 0);
    this.canvas.width = WIDTH;
    this.canvas.height = HEIGHT * this.rows;
    this.canvas.getContext('2d', { willReadFrequently: true });
    this.puff = CloudMessage.puff();
    this.mask = new Picture(this.canvas, NoColorSpace, 1);
    const material = (uShow: { value: number }): ShaderMaterial => new ShaderMaterial({
      vertexShader, fragmentShader, transparent: true, depthWrite: false, fog: false,
      uniforms: { uShow, uMask: { value: this.mask }, uHorizon: sky.uHorizon, uTime: sky.uTime, uStorm: sky.uStorm },
    });
    let row = 0;
    this.places = spots.map((spot) => {
      const shown = { value: 1 };
      const look = material(shown);
      const messages = [...spot.texts, ...(spot.last ? [spot.last] : [])].map((text) => {
        const mesh = new Mesh(this.patch(spot.heading, row++), look);
        mesh.frustumCulled = false;
        // Before smoke and spray, which belong in front of the sky.
        mesh.renderOrder = -10;
        this.group.add(mesh);
        return { text, mesh };
      });
      return { spot, messages, shown, turn: 0, seen: false };
    });
    this.places.forEach((place) => this.show(place, 0));
  }

  /** A new session: every place starts with its next message. */
  begin(): void {
    for (const place of this.places) this.next(place);
  }

  /** Changes a message once the driver has passed it and looks the other way. `last`: the last lap comes next. */
  update(dt: number, s: number, yaw: number, last: boolean): void {
    for (const place of this.places) {
      const { spot, shown } = place;
      const away = spot.gone !== undefined && s > spot.gone[0] && s < spot.gone[1];
      shown.value += ((away ? 0 : 1) - shown.value) * (1 - Math.exp(-dt * 1.5));
      if (Math.abs(s - spot.s) < 150) place.seen = true;
      if (!place.seen || Math.cos(yaw - spot.heading) > -0.5) continue;
      if (last && spot.last) {
        place.seen = false;
        this.show(place, spot.texts.length);
      } else this.next(place);
    }
  }

  private next(place: Place): void {
    place.seen = false;
    place.turn = (place.turn + 1) % place.spot.texts.length;
    this.show(place, place.turn);
  }

  private show(place: Place, index: number): void {
    place.messages.forEach(({ mesh }, i) => (mesh.visible = i === index));
  }

  /** The driver's name goes under every message; without a name the message stands alone. */
  setName(name: string): void {
    const text = name.trim().toUpperCase();
    if (text === this.name) return;
    this.name = text;
    const g = this.canvas.getContext('2d')!;
    g.globalCompositeOperation = 'source-over';
    g.fillStyle = '#000';
    g.fillRect(0, 0, WIDTH, this.canvas.height);
    this.places.flatMap((place) => place.messages).forEach((message, i) => this.write(g, i * HEIGHT, text ? [message.text, text] : [message.text]));
    this.mask.refresh();
  }

  /** Builds each line from overlapping puffs instead of sharp letters. */
  private write(g: CanvasRenderingContext2D, top: number, lines: readonly string[]): void {
    const sheet = document.createElement('canvas');
    sheet.width = WIDTH;
    sheet.height = HEIGHT;
    const s = sheet.getContext('2d', { willReadFrequently: true })!;
    s.textAlign = 'center';
    s.textBaseline = 'middle';
    s.fillStyle = '#fff';
    lines.forEach((line, i) => {
      s.font = `900 100px ${FONT}`;
      const size = Math.min(104, (100 * (WIDTH - 60)) / s.measureText(line).width);
      s.font = `900 ${size.toFixed(0)}px ${FONT}`;
      s.fillText(line, WIDTH / 2, (HEIGHT * (i + 0.5)) / lines.length);
    });
    const { data } = s.getImageData(0, 0, WIDTH, HEIGHT);
    g.globalCompositeOperation = 'lighter';
    let seed = 7;
    const random = (): number => (seed = (seed * 16807) % 2147483647) / 2147483647;
    for (let y = 2; y < HEIGHT; y += 4) {
      for (let x = 2; x < WIDTH; x += 4) {
        if (data[(y * WIDTH + x) * 4 + 3]! < 128) continue;
        const r = 5 + 6 * random() ** 2;
        g.drawImage(this.puff, x - r + (random() - 0.5) * 3, top + y - r + (random() - 0.5) * 3, 2 * r, 2 * r);
      }
    }
  }

  private static puff(): HTMLCanvasElement {
    const c = document.createElement('canvas');
    c.width = c.height = 32;
    const g = c.getContext('2d')!;
    const fade = g.createRadialGradient(16, 16, 0, 16, 16, 16);
    fade.addColorStop(0, 'rgb(255 255 255 / 0.42)');
    fade.addColorStop(0.5, 'rgb(255 255 255 / 0.22)');
    fade.addColorStop(1, 'rgb(255 255 255 / 0)');
    g.fillStyle = fade;
    g.fillRect(0, 0, 32, 32);
    return c;
  }

  /** A piece of the dome, a little to the right of the driving direction and above the trees. */
  private patch(heading: number, index: number): PlaneGeometry {
    const geometry = new PlaneGeometry(1, 1, 12, 6);
    const position = geometry.getAttribute('position') as BufferAttribute;
    const uv = geometry.getAttribute('uv') as BufferAttribute;
    for (let i = 0; i < position.count; i++) {
      const u = uv.getX(i);
      const v = uv.getY(i);
      // A larger heading turns left, and the text reads to the right.
      const a = heading - ((AHEAD.right + (u - 0.5) * SPAN.width) * Math.PI) / 180;
      const e = ((AHEAD.up + (v - 0.5) * SPAN.height) * Math.PI) / 180;
      position.setXYZ(i, Math.sin(a) * Math.cos(e) * RADIUS, Math.sin(e) * RADIUS, Math.cos(a) * Math.cos(e) * RADIUS);
      uv.setY(i, 1 - (index + 1 - v) / this.rows);
    }
    return geometry;
  }
}
