import {
  AdditiveBlending, BoxGeometry, CatmullRomCurve3, Color, CylinderGeometry, Group, InstancedMesh, MathUtils, Matrix4, Mesh, MeshBasicMaterial, MeshStandardMaterial, PlaneGeometry, ShaderMaterial, SRGBColorSpace, TubeGeometry, Vector3, type BufferGeometry,
} from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { Picture } from '../core/Picture.ts';
import { HALF_WIDTH, KartTrack } from './KartTrack.ts';
import { sweep } from './Sweep.ts';

/** The tape deck one drives into: half the width and the height of the way in, and how far out and up the machine goes. */
const BOX = { gate: HALF_WIDTH + 1.05, lintel: 6.15, out: 9.15, high: 8.7, deep: 2.6 } as const;
const HEAD = { wide: HALF_WIDTH + 0.68, high: 6.2, step: 2.6 } as const;

const FLAT = 'varying vec2 vUv;\nvoid main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }';
const OUT = '#include <tonemapping_fragment>\n#include <colorspace_fragment>';
const HUE = 'vec3 hue(float h) { return clamp(abs(fract(h + vec3(0.0, 0.667, 0.333)) * 6.0 - 3.0) - 1.0, 0.0, 1.0); }';

/** A radio as high as a house at the front of the disco: the road goes in where the tape should be. */
export function boombox(track: KartTrack, time: { value: number }, beat: number): Group {
  const group = new Group();
  const { gate, lintel, out, high, deep } = BOX;
  const m = track.frame(track.disco[0], 0, 0, new Matrix4());
  const shells: BufferGeometry[] = [];
  const chrome: BufferGeometry[] = [];
  const wide = out - gate;
  const mid = (out + gate) / 2;
  for (const side of [1, -1]) {
    shells.push(new BoxGeometry(wide, high, deep).translate(side * mid, high / 2, -deep / 2));
    for (const [y, r] of [[1.95, 1.58], [5.3, 1.58], [7.75, 0.62]] as const) chrome.push(new CylinderGeometry(r + 0.1, r + 0.16, 0.22, 36, 1, true).rotateX(Math.PI / 2).translate(side * mid, y, -deep - 0.08));
    for (const x of [gate + 0.05, out]) chrome.push(new BoxGeometry(0.14, high, 0.14).translate(side * x, high / 2, -deep));
    // The foot of the handle.
    chrome.push(new BoxGeometry(0.5, 1, 0.5).translate(side * (gate + 1), high + 0.4, -deep / 2));
  }
  shells.push(new BoxGeometry(gate * 2, high - lintel, deep).translate(0, (high + lintel) / 2, -deep / 2));
  for (const y of [lintel + 0.04, high]) chrome.push(new BoxGeometry(y > 7 ? out * 2 : gate * 2, 0.14, 0.14).translate(0, y, -deep));
  const grip = [[-1, 0], [-0.97, 0.75], [-0.7, 1.15], [0, 1.25], [0.7, 1.15], [0.97, 0.75], [1, 0]].map(([x, y]) => new Vector3(x! * (gate + 1), high + 0.7 + y!, -deep / 2));
  chrome.push(new TubeGeometry(new CatmullRomCurve3(grip), 40, 0.24, 10));
  // Keys on top, one of them pressed.
  for (let k = 0; k < 6; k++) chrome.push(new BoxGeometry(0.95, 0.5, 0.8).translate((k - 2.5) * 1.15, high + (k === 1 ? 0.05 : 0.22), -deep + 0.6));
  // Everything here comes out of the same kind of geometry except the box and the tube: all have an index.
  const shell = new Mesh(mergeGeometries(shells)!, new MeshStandardMaterial({ color: 0x1b1d24, roughness: 0.45, metalness: 0.3, emissive: 0x0c0a14, emissiveIntensity: 1 }));
  const shine = new Mesh(mergeGeometries(chrome)!, new MeshStandardMaterial({ color: 0xd9dde4, roughness: 0.18, metalness: 1, emissive: 0x3a3e48, emissiveIntensity: 0.5 }));
  shell.name = shine.name = 'Boombox';

  const cones: BufferGeometry[] = [];
  for (const side of [1, -1]) for (const [y, r] of [[1.95, 1.62], [5.3, 1.62], [7.75, 0.66]] as const) cones.push(new PlaneGeometry(r * 2, r * 2).rotateY(Math.PI).translate(side * mid, y, -deep - 0.06));
  const speakers = new Mesh(mergeGeometries(cones)!, new ShaderMaterial({
    uniforms: { uTime: time },
    vertexShader: FLAT,
    fragmentShader: /* glsl */ `
      uniform float uTime;
      varying vec2 vUv;
      ${HUE}
      void main() {
        float beat = uTime * ${beat.toFixed(2)};
        float kick = exp(-fract(beat) * 4.0);
        vec2 p = (vUv - 0.5) * 2.0;
        float r = length(p);
        if (r > 1.0) discard;
        float aa = fwidth(r);
        // The cone comes forward on the beat: its rings spread.
        float q = r / (1.0 + 0.09 * kick);
        float slope = q < 0.3 ? q / 0.3 : 1.0 - (q - 0.3) / 0.6;
        float light = 0.5 + 0.5 * dot(normalize(p + 1e-4), normalize(vec2(-0.4, 0.9))) * (q < 0.3 ? 1.0 : -1.0);
        vec3 colour = vec3(0.018, 0.018, 0.024) + vec3(0.07, 0.07, 0.085) * light * (0.35 + 0.65 * slope);
        colour *= 0.82 + 0.18 * smoothstep(-0.2, 0.2, sin(q * 70.0) * (1.0 - smoothstep(0.02, 0.06, aa)));
        colour += vec3(0.16) * (1.0 - smoothstep(0.0, 0.03 + aa, abs(q - 0.3)));
        // Rubber edge, and a ring of light round it.
        colour *= 1.0 - 0.75 * (1.0 - smoothstep(0.0, 0.05 + aa, abs(q - 0.84)));
        float ring = 1.0 - smoothstep(0.02, 0.035 + aa, abs(r - 0.94));
        colour += hue(floor(beat) * 0.17 + 0.9) * (ring * (0.35 + 1.5 * kick) + 0.22 * kick * exp(-(1.0 - r) * 5.0));
        gl_FragColor = vec4(colour, 1.0);
        ${OUT}
      }`,
  }));
  speakers.name = 'BoomboxSpeakers';

  // Over the way in: two reels that turn, and bars beside them; below it a border of bulbs that runs inwards.
  const panel = new Mesh(new PlaneGeometry(gate * 2 - 0.3, high - lintel - 0.3).rotateY(Math.PI).translate(0, (high + lintel) / 2, -deep - 0.03), new ShaderMaterial({
    uniforms: { uTime: time, uName: { value: name() } },
    vertexShader: FLAT,
    fragmentShader: /* glsl */ `
      uniform float uTime;
      uniform sampler2D uName;
      varying vec2 vUv;
      float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
      ${HUE}
      float reel(vec2 p) {
        float r = length(p);
        float aa = fwidth(r);
        float a = atan(p.y, p.x) + uTime * 2.6;
        float teeth = step(0.62, fract(a / 6.2832 * 6.0));
        float hub = 1.0 - smoothstep(0.3, 0.3 + aa, r);
        float hole = (1.0 - smoothstep(0.2 - 0.07 * teeth, 0.2 - 0.07 * teeth + aa, r));
        return (1.0 - smoothstep(0.86, 0.86 + aa, r)) * mix(0.1 + 0.05 * sin(r * 60.0), 0.85 - 0.8 * hole, hub);
      }
      void main() {
        float beat = uTime * ${beat.toFixed(2)};
        float kick = exp(-fract(beat) * 3.2);
        vec2 p = vec2((vUv.x - 0.5) * ${(gate * 2 - 0.3).toFixed(2)}, (vUv.y - 0.5) * ${(high - lintel - 0.3).toFixed(2)});
        vec3 colour = vec3(0.008, 0.007, 0.014);
        vec3 pink = vec3(1.0, 0.12, 0.5);
        if (abs(p.x) < 3.0) {
          // The name, in neon.
          vec3 sign_ = texture2D(uName, vec2(p.x / 6.0 + 0.5, clamp(p.y / 2.1 + 0.5, 0.0, 1.0))).rgb;
          colour += sign_ * (1.35 + 0.75 * kick);
        } else {
          vec2 q = vec2(abs(p.x) - 4.2, p.y);
          colour += vec3(0.9, 0.85, 1.0) * reel(q / 1.02) * 0.55;
          colour += pink * (1.0 - smoothstep(0.03, 0.05 + fwidth(q.x), abs(length(q) - 1.02))) * (0.7 + kick);
        }
        gl_FragColor = vec4(colour, 1.0);
        ${OUT}
      }`,
  }));
  panel.name = 'BoomboxPanel';

  const bulbs: [number, number][] = [];
  const up = Math.round(lintel / 0.62);
  for (const side of [1, -1]) for (let k = 0; k < up; k++) bulbs.push([side * (gate + 0.3), 0.3 + k * 0.62]);
  const lamps = new InstancedMesh(new CylinderGeometry(0.13, 0.13, 0.12, 10).rotateX(Math.PI / 2), new MeshBasicMaterial({ color: 0xffffff }), bulbs.length * 4);
  const at = new Matrix4();
  const glow = new Color();
  let n = 0;
  // The same row of lamps four times, deeper and deeper in the wall of the gate.
  for (let d = 0; d < 4; d++) for (const [x, y] of bulbs) {
    lamps.setMatrixAt(n, at.makeTranslation(Math.sign(x) * (gate + (d === 0 ? 0.3 : 0.02)), y, d === 0 ? -deep - 0.04 : -deep + d * 0.8));
    lamps.setColorAt(n++, glow.setHSL((0.9 - y * 0.05 + d * 0.06) % 1, 1, 0.62).multiplyScalar(1.7));
  }
  lamps.name = 'BoomboxBulbs';
  group.add(shell, shine, speakers, panel, lamps);
  group.applyMatrix4(m);
  return group;
}

/** DISCO in neon. */
function name(): Picture {
  const canvas = document.createElement('canvas');
  canvas.width = 1024;
  canvas.height = 358;
  const g = canvas.getContext('2d')!;
  g.fillStyle = '#020104';
  g.fillRect(0, 0, 1024, 358);
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.font = 'italic 900 290px "Avenir Next Condensed", "Roboto Condensed", "Arial Narrow", Arial, sans-serif';
  g.lineJoin = 'round';
  for (const [width, colour, blur] of [[18, '#ff2fa8', 44], [7, '#ffd7f0', 12]] as const) {
    g.lineWidth = width;
    g.strokeStyle = colour;
    g.shadowColor = '#ff2fa8';
    g.shadowBlur = blur;
    g.strokeText('DISCO', 512, 190, 940);
  }
  return new Picture(canvas, SRGBColorSpace, 4);
}

/** From the last beat to the dark: planks and props over the road, until the rock takes over. */
export function pithead(track: KartTrack, time: { value: number }, beat: number): Group {
  const group = new Group();
  const from = Math.round(track.disco[1] / track.spacing);
  let to = from;
  while (track.py[to]! > -5.9) to++;
  const { wide, high, step } = HEAD;
  const shell = sweep(track, [[-wide, -0.5], [-wide, high - 1.2], [-wide + 1.2, high], [wide - 1.2, high], [wide, high - 1.2], [wide, -0.5]], from, to);
  const ups = [0, high - 0.7, high + 1, high + wide * 2 - 1.4, high + wide * 2 + 0.3, high * 2 + wide * 2 - 0.4];
  const way = shell.attributes.aWay!;
  for (let i = 0; i < way.count; i++) way.setX(i, ups[i % 6]!);
  const [a, b] = [track.disco[1], to * track.spacing];
  const walls = new Mesh(shell, new ShaderMaterial({
    side: 2,
    uniforms: { uTime: time },
    vertexShader: 'attribute vec3 aWay;\nvarying vec2 vAt;\nvoid main() { vAt = aWay.xy; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: /* glsl */ `
      uniform float uTime;
      varying vec2 vAt;
      float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
      float grain(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(hash(i), hash(i + vec2(1.0, 0.0)), f.x), mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), f.x), f.y); }
      ${HUE}
      void main() {
        // Planks along the road, black with coal the deeper it goes.
        float board = vAt.x / 0.32;
        float row = floor(board);
        float edge = min(fract(board), 1.0 - fract(board)) * 0.32;
        float gap = smoothstep(0.004, 0.02 + fwidth(vAt.x), edge);
        float deep = smoothstep(${a.toFixed(2)}, ${b.toFixed(2)}, vAt.y);
        float streak = 0.6 * grain(vec2(vAt.y * 1.1 + row * 7.0, vAt.x * 22.0)) + 0.4 * grain(vec2(vAt.y * 5.0 + row * 3.0, vAt.x * 55.0));
        vec3 wood = mix(vec3(0.2, 0.125, 0.065), vec3(0.42, 0.28, 0.15), hash(vec2(row, floor(vAt.y / 2.6)))) * (0.45 + 0.8 * streak) * (0.25 + 0.75 * gap);
        wood *= mix(1.0, 0.42, deep * grain(vAt * 0.7 + 3.0));
        if (gl_FrontFacing) {
          gl_FragColor = vec4(wood * 0.16, 1.0);
        } else {
          // A lamp at every frame, and the last of the disco on the first boards.
          float d = (fract((vAt.y - ${a.toFixed(2)}) / ${step.toFixed(2)}) - 0.5) * ${step.toFixed(2)};
          float top = ${(high + wide - 0.2).toFixed(2)};
          float lamp = 1.35 / (1.0 + 0.1 * (vAt.x - top) * (vAt.x - top) + 0.5 * (d * d - 0.4));
          float party = 1.0 - smoothstep(0.0, 9.0, vAt.y - ${a.toFixed(2)});
          float beat = uTime * ${beat.toFixed(2)};
          vec3 light = vec3(1.0, 0.56, 0.24) * lamp * mix(0.55, 1.0, deep) + hue(floor(beat) * 0.17 + 0.85) * party * (0.5 + 1.6 * exp(-fract(beat) * 3.2));
          gl_FragColor = vec4(wood * light, 1.0);
        }
        ${OUT}
      }`,
  }));
  walls.name = 'Pithead';

  // Props with a beam, leaning a little, and a bulb in a cage.
  const wood: BufferGeometry[] = [];
  const bulbs: Matrix4[] = [];
  const m = new Matrix4();
  for (let s = a + 0.15, k = 0; s < b; s += step, k++) {
    track.frame(s, 0, 0, m);
    const tilt = 0.035 * Math.sin(k * 2.7);
    for (const side of [1, -1]) {
      wood.push(new CylinderGeometry(0.2, 0.24, 5.9, 8).rotateZ(tilt).translate(side * (wide - 0.1), 2.5, 0).applyMatrix4(m));
      wood.push(new BoxGeometry(0.24, 1.9, 0.24).rotateZ(side * 0.8).translate(side * (wide - 0.75), 4.75, 0).applyMatrix4(m));
    }
    wood.push(new CylinderGeometry(0.24, 0.24, wide * 2, 8).rotateZ(Math.PI / 2 + tilt).translate(0, 5.5, 0).applyMatrix4(m));
    bulbs.push(m.clone().multiply(new Matrix4().makeTranslation(0, 4.95, 0)));
  }
  // Where the rock begins its roof is lower: heavy timbers close the step.
  let rock = from;
  while (track.py[rock]! > -5.3) rock++;
  track.frame(rock * track.spacing, 0, 0, m);
  for (let k = 0; k < 4; k++) wood.push(new BoxGeometry(wide * 2 + 0.6, 0.42, 0.4).rotateZ(0.01 * (k % 2 ? 1 : -1)).translate(0, 5 + k * 0.43, 0).applyMatrix4(m));
  const props = new Mesh(mergeGeometries(wood)!, new MeshStandardMaterial({ color: 0x6a4a2c, roughness: 0.9, emissive: 0x3a2009, emissiveIntensity: 0.55 }));
  props.name = 'PitheadProps';
  const lamps = new InstancedMesh(new CylinderGeometry(0.08, 0.14, 0.3, 8), new MeshBasicMaterial({ color: new Color(1, 0.72, 0.38).multiplyScalar(2.4) }), bulbs.length);
  const halos = new InstancedMesh(new PlaneGeometry(3, 3).rotateY(Math.PI), new ShaderMaterial({
    transparent: true, depthWrite: false, blending: AdditiveBlending,
    vertexShader: 'varying vec2 vUv;\nvoid main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * instanceMatrix * vec4(position, 1.0); }',
    fragmentShader: 'varying vec2 vUv;\nvoid main() { float r = length(vUv - 0.5) * 2.0; float k = max(0.0, 1.0 - r); gl_FragColor = vec4(vec3(1.0, 0.5, 0.18) * k * k * 0.3, 1.0); }',
  }), bulbs.length);
  bulbs.forEach((at, i) => {
    lamps.setMatrixAt(i, at);
    halos.setMatrixAt(i, at);
  });
  halos.renderOrder = 3;
  lamps.name = halos.name = 'PitheadLamps';
  group.add(walls, props, lamps, halos, mineSign(track));
  return group;
}

/** A board on two chains above the last tiles: what comes next, and how deep it is. */
function mineSign(track: KartTrack): Mesh {
  const canvas = document.createElement('canvas');
  canvas.width = 1024;
  canvas.height = 224;
  const g = canvas.getContext('2d')!;
  g.fillStyle = '#4a3119';
  g.fillRect(0, 0, 1024, 224);
  for (let k = 0; k < 90; k++) {
    g.strokeStyle = `rgb(${k % 2 ? '20 10 4' : '150 105 60'} / ${0.1 + 0.15 * Math.abs(Math.sin(k * 3.1))})`;
    g.lineWidth = 1 + (k % 3);
    g.beginPath();
    g.moveTo(0, k * 2.5 + 3 * Math.sin(k));
    g.bezierCurveTo(300, k * 2.5 + 5 * Math.sin(k * 1.7), 700, k * 2.5 - 5 * Math.sin(k * 2.3), 1024, k * 2.5);
    g.stroke();
  }
  g.fillStyle = '#1a0f06';
  for (const y of [72, 146]) g.fillRect(0, y, 1024, 4);
  g.fillStyle = '#ffc873';
  g.textBaseline = 'middle';
  g.font = '900 148px "Avenir Next Condensed", "Roboto Condensed", "Arial Narrow", Arial, sans-serif';
  g.textAlign = 'left';
  g.fillText('COAL MINE', 46, 120, 620);
  g.textAlign = 'right';
  g.fillText('28 m', 984, 120, 210);
  g.beginPath();
  g.moveTo(700, 78);
  g.lineTo(762, 78);
  g.lineTo(731, 156);
  g.fill();
  const spot = track.sample(track.disco[1] - 0.4, KartTrack.createSpot());
  const mesh = new Mesh(new PlaneGeometry(6, 1.31), new MeshBasicMaterial({ map: new Picture(canvas, SRGBColorSpace, 4), color: 0xd8d8d8 }));
  mesh.position.set(spot.x, spot.y + 4.4, spot.z);
  mesh.rotation.y = Math.atan2(-spot.tx, -spot.tz);
  mesh.rotation.z = MathUtils.degToRad(-1.6);
  mesh.name = 'MineSign';
  return mesh;
}
