import {
  AdditiveBlending, BoxGeometry, BufferAttribute, BufferGeometry, Color, CylinderGeometry, MeshStandardMaterial, ShaderMaterial,
} from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { LIVERIES, LIVERY_IDS } from '../cars/Liveries.ts';
import { KIND } from './People.ts';
import { POSES, person } from './PitCrew.ts';
import { BOARD_GLSL, BRAND_COUNT, sponsorBoards } from './SponsorBoards.ts';

/** Length of one garage along the pit lane, metres. */
export const GARAGE = 8;
/** Floor of the terrace on top of the building, where the guests stand. */
export const TERRACE = 8.15;

interface Paint {
  colour: number;
  /** 0 keeps the colour, 1 takes the team's; 2 marks an advertising board, 3 ribbed steel cladding, 4 blockwork, 5 brick. */
  team?: number;
  /** Own light, 0..1. */
  glow?: number;
  /** Daylight that reaches this part, 0..1. */
  day?: number;
  /** 0 is matt, 1 is glass. */
  gloss?: number;
}

/** Vertex colours and the few numbers the shared material needs, so a whole garage is one draw call. */
function painted(source: BufferGeometry, p: Paint): BufferGeometry {
  const g = source.index ? source.toNonIndexed() : source;
  g.deleteAttribute('uv');
  const n = g.attributes.position!.count;
  const c = new Color(p.colour);
  const colour = new Float32Array(n * 3);
  const paint = new Float32Array(n * 4);
  for (let i = 0; i < n; i++) {
    colour.set([c.r, c.g, c.b], i * 3);
    paint.set([p.team ?? 0, p.glow ?? 0, p.day ?? 1, p.gloss ?? 0], i * 4);
  }
  g.setAttribute('color', new BufferAttribute(colour, 3));
  g.setAttribute('aPaint', new BufferAttribute(paint, 4));
  return g;
}

const box = (w: number, h: number, d: number, x: number, y: number, z: number, p: Paint): BufferGeometry => painted(new BoxGeometry(w, h, d).translate(x, y, z), p);

/** Grey steel of the upper floor. */
const CLADDING = 0x94948f;

/** A sheet `thick` by `deep` that slopes away from the building by `tilt`. */
const slope = (thick: number, deep: number, wide: number, x: number, y: number, z: number, tilt: number, p: Paint): BufferGeometry =>
  painted(new BoxGeometry(deep, thick, wide).rotateZ(-tilt).translate(x, y, z), p);

/** The triangle under the roof of the tent at one end of a bay. */
function gable(z: number): BufferGeometry {
  const g = new BufferGeometry();
  const [a, b, c] = [[-5.2, 10.5, z], [5.1, 10.5, z], [-0.05, 12.05, z]] as const;
  g.setAttribute('position', new BufferAttribute(new Float32Array([...a, ...b, ...c, ...a, ...c, ...b]), 3));
  g.setAttribute('uv', new BufferAttribute(new Float32Array(12), 2));
  g.computeVertexNormals();
  return painted(g, { colour: 0xe9eae7 });
}

/** Brick shaft that divides the front every few garages, the full height of the building. Local +X faces the pit lane. */
export function pitShaftGeometry(): BufferGeometry {
  return mergeGeometries([
    box(1.15, 8.3, 1.5, 4.72, 4.15, 0, { colour: 0x9a4526, team: 5 }),
    box(1.25, 0.12, 1.6, 4.72, 8.33, 0, { colour: 0xb7bbbd }),
    box(0.04, 2.1, 0.92, 5.3, 1.05, 0, { colour: 0x23272b, gloss: 0.4 }),
    box(0.05, 0.62, 1.2, 5.3, 5.8, 0, { colour: 0x1b2730, gloss: 0.9 }),
  ]);
}

/** Fence on top of the pit wall, 4 m: posts, clear screens and mesh above them; the mesh and the screens are drawn apart. */
export function pitFenceGeometry(): BufferGeometry {
  return mergeGeometries([
    box(0.09, 2.05, 0.09, 0, 2.02, -2, { colour: 0x555c61, gloss: 0.3 }),
    box(0.06, 0.06, 4, 0, 1.12, 0, { colour: 0x8b9195, gloss: 0.3 }),
    box(0.06, 0.06, 4, 0, 2.02, 0, { colour: 0x8b9195, gloss: 0.3 }),
    box(0.04, 0.04, 4, 0, 3.02, 0, { colour: 0x555c61, gloss: 0.3 }),
    box(0.05, 0.9, 0.04, 0, 1.57, 0, { colour: 0x8b9195, gloss: 0.3 }),
  ]);
}

/** Two people of the team who hang over the wall to see their car come by. Local +X faces the track. */
export function wallCrewGeometry(): BufferGeometry {
  return mergeGeometries([crew(-0.55, 0.12, 0.5, 0.25, 'rail', 1, false), crew(-0.52, 0.12, -0.45, -0.35, 'rail', 1, true)]);
}

/** A crew member in team overalls, standing at (x, y, z) and turned away from +X by `turn`. */
function crew(x: number, y: number, z: number, turn: number, pose: keyof typeof POSES, day: number, helmet = true): BufferGeometry {
  const body = person(POSES[pose], helmet);
  const shade = body.geometry.attributes.color!;
  const index = body.geometry.index!;
  const colour = new Float32Array(index.count * 3);
  const paint = new Float32Array(index.count * 4);
  const looks: Record<number, readonly [number, number, number]> = {
    [KIND.suit]: [0xffffff, 1, 0], [KIND.cap]: [0xffffff, 1, 0], [KIND.skin]: [0xffffff, 0, 0], [KIND.helmet]: [0xd9d8d2, 0, 0.45], [KIND.glass]: [0x101418, 0, 0.9],
  };
  const c = new Color();
  for (let i = 0; i < index.count; i++) {
    const v = index.getX(i);
    const [tone, team, gloss] = looks[body.kind[v]!] ?? [0x2a2c30, 0, 0];
    c.set(tone);
    colour.set([c.r * shade.getX(v), c.g * shade.getY(v), c.b * shade.getZ(v)], i * 3);
    paint.set([team, 0, day, gloss], i * 4);
  }
  const g = body.geometry.toNonIndexed();
  g.setAttribute('color', new BufferAttribute(colour, 3));
  g.setAttribute('aPaint', new BufferAttribute(paint, 4));
  return g.rotateY(turn).translate(x, y, z);
}

function tyreStack(x: number, z: number, height: number, day: number): BufferGeometry[] {
  return [
    painted(new CylinderGeometry(0.34, 0.34, height, 10).translate(x, height / 2, z), { colour: 0x131416, day }),
    painted(new CylinderGeometry(0.22, 0.22, 0.02, 10).translate(x, height + 0.01, z), { colour: 0xc09a34, day }),
  ];
}

/** A car on its stands, seen from the pit lane through the open door. */
function parkedCar(day: number): BufferGeometry[] {
  const wheel = (x: number, z: number): BufferGeometry => painted(new CylinderGeometry(0.34, 0.34, 0.34, 10).rotateX(Math.PI / 2).translate(x, 0.42, z), { colour: 0x101113, day });
  return [
    painted(new CylinderGeometry(0.14, 0.42, 2.3, 6).rotateZ(-Math.PI / 2).scale(1, 0.62, 1).translate(2.5, 0.52, 0), { colour: 0xffffff, team: 1, gloss: 0.6, day }),
    box(2.4, 0.5, 1.25, 0.2, 0.48, 0, { colour: 0xffffff, team: 1, gloss: 0.6, day }),
    box(1.5, 0.42, 0.42, -0.1, 0.92, 0, { colour: 0x17191c, gloss: 0.5, day }),
    box(0.4, 0.06, 1.75, 3.7, 0.26, 0, { colour: 0x17191c, gloss: 0.5, day }),
    box(0.35, 0.34, 0.95, -1.4, 0.98, 0, { colour: 0x17191c, gloss: 0.5, day }),
    wheel(2.4, 0.78), wheel(2.4, -0.78), wheel(-0.95, 0.76), wheel(-0.95, -0.76),
  ];
}

/** One garage with the hospitality floor above it. Local +X faces the pit lane. */
export function garageGeometry(detail: boolean): BufferGeometry {
  const half = GARAGE / 2;
  const wide = GARAGE + 0.02;
  const parts = [
    // Structure: slab, party wall, back of the building. The walls at both ends of a bay are the outside where the row stops.
    box(9.6, 0.34, wide, -0.1, 4.75, 0, { colour: 0xcfd2d2 }),
    box(9.4, 4.6, 0.3, -0.5, 2.3, half, { colour: 0xb9b2a2, team: 4, day: 0.8 }),
    box(9.4, 4.6, 0.12, -0.5, 2.3, -half + 0.05, { colour: 0xb9b2a2, team: 4, day: 0.8 }),
    ...[1, -1].map((end) => box(9.4, 3.4, 0.1, -0.45, 6.5, end * (half - 0.04), { colour: CLADDING, team: 3 })),
    box(0.3, 8.2, wide, -5, 4.1, 0, { colour: CLADDING, team: 3 }),
    // White panels at the back, with a band in the colour of the team.
    box(0.1, 4.6, wide, -2, 2.3, 0, { colour: 0xd9dcdc, day: 0.42 }),
    box(0.12, 0.9, wide, -1.98, 3.45, 0, { colour: 0xffffff, team: 1, day: 0.42 }),
    // Team fascia with a board, and pillars of blockwork between the doors.
    box(0.22, 0.98, wide, 4.72, 4.36, 0, { colour: 0xffffff, team: 1 }),
    box(0.06, 0.82, 3.28, 4.87, 4.36, 0, { colour: 0xffffff, team: 2 }),
    box(0.5, 3.9, 0.9, 4.45, 1.95, half, { colour: 0xb9b2a2, team: 4 }),
    // Rolled-up door.
    box(0.14, 0.62, wide, 4.3, 3.62, 0, { colour: 0x8f9599, day: 0.8 }),
    // First floor: a ribbon of windows, and steel cladding with a slatted sunshade over it.
    box(0.1, 1.75, wide, 4.5, 5.75, 0, { colour: 0x1b2730, gloss: 1 }),
    box(0.16, 0.14, wide, 4.6, 4.92, 0, { colour: 0x3c4146 }),
    box(9.3, 1.5, wide, 0.1, 7.35, 0, { colour: CLADDING, team: 3 }),
    slope(0.05, 1.5, wide, 5.5, 6.52, 0, -0.16, { colour: 0xd5d8d8, gloss: 0.25 }),
    // Terrace with a parapet, under a white tent on posts.
    box(9.2, 0.1, wide, -0.1, TERRACE - 0.04, 0, { colour: 0x8b8f91 }),
    box(0.12, 0.3, wide, 4.7, TERRACE + 0.13, 0, { colour: CLADDING, team: 3 }),
    box(0.07, 0.07, wide, 4.72, TERRACE + 1.05, 0, { colour: 0x5b6166, gloss: 0.4 }),
    box(0.1, 2.5, wide, -4.7, TERRACE + 1.25, 0, { colour: 0xe9eae7 }),
    slope(0.09, 5.5, wide, 2.55, 11.32, 0, 0.29, { colour: 0xf1f2ef, gloss: 0.2 }),
    slope(0.09, 5.5, wide, -2.65, 11.32, 0, -0.29, { colour: 0xf1f2ef, gloss: 0.2 }),
    box(0.1, 0.32, wide, 5.18, 10.42, 0, { colour: 0xe3e5e3 }),
    // Gable, seen where the row stops or steps down.
    ...[1, -1].map((end) => gable(end * (half - 0.02))),
    // Garage floor, painted and shiny.
    box(6.4, 0.05, wide, 1.3, 0.03, 0, { colour: 0x8b9094, day: 0.62, gloss: 0.55 }),
  ];
  if (!detail) return mergeGeometries(parts);
  const day = 0.6;
  for (let k = 0; k < 6; k++) parts.push(box(0.14, 1.75, 0.07, 4.55, 5.75, -half + (k * GARAGE) / 6 + 0.02, { colour: 0x2a2f34 }));
  // Arms and slats of the sunshade, posts of the rail and of the tent.
  for (let k = 0; k < 4; k++) parts.push(box(1.5, 0.07, 0.07, 5.45, 6.42, -half + 1 + k * 2, { colour: 0x8b9195 }));
  for (let k = 0; k < 4; k++) parts.push(box(0.05, 0.12, wide, 4.95 + k * 0.34, 6.66 - k * 0.055, 0, { colour: 0xeceeed }));
  for (let k = 0; k < 4; k++) parts.push(box(0.05, 1.0, 0.05, 4.72, TERRACE + 0.55, -half + 1 + k * 2, { colour: 0x5b6166 }));
  for (const z of [-half + 0.1, 0.05]) for (const x of [4.75, -4.6]) parts.push(box(0.13, 2.4, 0.13, x, TERRACE + 1.2, z, { colour: 0xdfe2e2 }));
  parts.push(box(9.4, 0.1, 0.1, 0, 10.5, 0.05, { colour: 0xdfe2e2 }), box(0.08, 0.05, wide, 4.72, TERRACE + 0.65, 0, { colour: 0x5b6166 }));
  for (let k = 0; k < 9; k++) parts.push(box(0.12, 0.03, wide, 4.31, 3.36 + k * 0.065, 0, { colour: k % 2 === 0 ? 0x5d6367 : 0xa5abae, day: 0.85 }));
  for (const x of [0, 2.6]) for (const z of [-2.2, 1.6]) parts.push(box(0.22, 0.05, 2.6, x, 4.13, z, { colour: 0xf2f7ff, glow: 1 }));
  // Work benches, drawers and screens along the party wall and the back.
  parts.push(
    box(2.6, 1.0, 0.6, -0.4, 0.5, 3.45, { colour: 0xffffff, team: 1, day }),
    box(2.7, 0.06, 0.66, -0.4, 1.03, 3.45, { colour: 0x2b2e32, day }),
    box(0.6, 1.5, 2.2, -1.6, 0.75, -2.4, { colour: 0x303439, day }),
    box(0.05, 0.55, 0.95, -1.9, 2.35, -0.7, { colour: 0x3f8fc4, glow: 0.55 }),
    box(0.05, 0.55, 0.95, -1.9, 2.35, 0.4, { colour: 0x49a37b, glow: 0.4 }),
    box(1.0, 0.5, 0.05, -0.3, 1.55, 3.6, { colour: 0x3f8fc4, glow: 0.5 }),
    ...parkedCar(day),
    ...tyreStack(3.5, 3.15, 1.3, 0.85), ...tyreStack(2.75, 3.25, 0.98, 0.75), ...tyreStack(3.6, -3.35, 0.98, 0.85),
    crew(0.9, 0.05, 1.55, 1.6, 'working', day), crew(4.15, 0.05, -2.35, -0.3, 'waiting', 0.95), crew(1.5, 0.05, -1.75, -1.5, 'crossed', day, false),
  );
  return mergeGeometries(parts);
}

/** Command post on the pit wall: a desk under a canopy, with the engineers looking out over the track. Local +X faces the track. */
export function pitStandGeometry(): BufferGeometry {
  const parts = [
    box(1.25, 0.35, 4.6, 0, 0.17, 0, { colour: 0x3a3f45 }),
    box(0.5, 0.08, 4.4, 0.36, 1.2, 0, { colour: 0x2a2d31 }),
    box(0.05, 0.85, 4.4, 0.56, 0.78, 0, { colour: 0xffffff, team: 1 }),
    box(1.6, 0.12, 4.9, -0.05, 2.75, 0, { colour: 0xffffff, team: 1 }),
    box(0.05, 0.34, 4.9, 0.76, 2.62, 0, { colour: 0xffffff, team: 1 }),
  ];
  for (const z of [-2.3, 2.3]) parts.push(box(0.08, 2.4, 0.08, 0.5, 1.55, z, { colour: 0xb4babd }), box(0.08, 2.4, 0.08, -0.6, 1.55, z, { colour: 0xb4babd }));
  for (const z of [-1.5, 0, 1.5]) {
    parts.push(
      box(0.05, 0.44, 0.76, 0.42, 1.52, z, { colour: 0x24272b }),
      box(0.02, 0.38, 0.7, 0.385, 1.52, z, { colour: 0x4a92bd, glow: 0.6 }),
      box(0.34, 0.06, 0.36, -0.3, 0.77, z, { colour: 0x22252a }),
      crew(-0.28, 0.34, z, 0, 'seated', 0.85, false),
    );
  }
  return mergeGeometries(parts);
}

/** Colour of a garage or stand: two garages next to each other belong to one team, in the order of the liveries. */
export function teamColour(index: number): Color {
  return new Color(LIVERIES[LIVERY_IDS[index % LIVERY_IDS.length]!].coats.body.color);
}

/** Interior mapping: a box room behind every window, found by following the view ray to the first wall it meets. */
const ROOM_GLSL = /* glsl */ `
  vec3 roomBehind(vec3 spot, vec3 ray, float shop) {
    const vec3 size = vec3(4.2, 1.8, 4.0);
    const float ground = 4.88;
    vec3 d = normalize(ray);
    d += vec3(lessThan(abs(d), vec3(1e-4))) * 1e-4;
    // Place inside the room: x runs inwards from the glass, y up from the floor, z along the pit lane.
    float number = floor(spot.z / size.z);
    vec3 p = vec3(0.0, spot.y - ground, spot.z - number * size.z);
    d.x = max(-d.x, 1e-3);
    vec3 t = (mix(vec3(0.0), size, step(0.0, d)) - p) / d;
    float hit = min(t.x, min(t.y, t.z));
    vec3 at = p + d * hit;
    float tone = fract(sin((shop * 17.0 + number) * 12.9898) * 43758.5453);
    vec3 wall = mix(vec3(0.62, 0.56, 0.47), vec3(0.4, 0.47, 0.52), tone);
    vec3 c;
    if (hit == t.y) {
      vec2 lamp = abs(fract(at.xz * vec2(0.48, 0.5)) - 0.5);
      c = d.y > 0.0 ? mix(vec3(0.6, 0.57, 0.52), vec3(2.6, 2.2, 1.6), step(max(lamp.x, lamp.y), 0.13)) : vec3(0.2, 0.15, 0.11);
    } else if (hit == t.x) {
      // A framed picture on the back wall and a bar in front of it.
      vec2 frame = abs(vec2(at.z - 2.0, at.y - 1.15)) - vec2(0.8, 0.36);
      c = max(frame.x, frame.y) < 0.0 ? mix(vec3(0.5, 0.1, 0.08), vec3(0.1, 0.25, 0.42), fract(tone * 7.0)) : wall;
      if (at.y < 0.95 && abs(at.z - 2.0) < 1.6) c = vec3(0.16, 0.1, 0.07);
    } else c = wall * 0.8;
    // Darker away from the window, and in the corners.
    vec3 corner = min(at, size - at);
    return c * (1.0 - 0.1 * at.x) * (0.65 + 0.35 * smoothstep(0.0, 0.5, corner.y + step(0.0, -abs(hit - t.y))));
  }`;

/** In dark weather the lamps in the garages are what lights them: how dark it is outside and how wet the ground, 0..1. */
export const PIT_LAMPS = { uDusk: { value: 0 }, uDamp: { value: 0 } };

/** Light of the garages that falls out over the ground in front of the doors. `uv` holds metres from the doors and along the lane. */
export function createPitGlow(): ShaderMaterial {
  return new ShaderMaterial({
    uniforms: PIT_LAMPS, transparent: true, depthWrite: false, blending: AdditiveBlending, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -8,
    vertexShader: /* glsl */ `
      varying vec2 vAt;
      varying vec3 vSight;
      void main() {
        vAt = uv;
        vec4 spot = modelMatrix * vec4(position, 1.0);
        vSight = spot.xyz - cameraPosition;
        gl_Position = projectionMatrix * viewMatrix * spot;
      }`,
    fragmentShader: /* glsl */ `
      uniform float uDusk, uDamp;
      varying vec2 vAt;
      varying vec3 vSight;
      float grain(vec2 p) { return fract(sin(dot(floor(p), vec2(12.9898, 78.233))) * 43758.5453); }
      void main() {
        // Open doors between the pillars; further out the light of neighbours runs together.
        float across = abs(fract(vAt.y / ${GARAGE.toFixed(2)}) - 0.5) * 2.0;
        float door = 1.0 - smoothstep(0.86 - 0.05 * vAt.x, 0.94 + 0.06 * vAt.x, across);
        float fall = 1.0 - smoothstep(0.0, 7.5, vAt.x);
        float far = length(vSight);
        // A wet floor mirrors it, most of all at a flat angle, broken up by the relief of the concrete.
        float flatness = pow(1.0 - min(1.0, abs(vSight.y) / far), 3.0);
        float broken = 0.75 + 0.25 * mix(grain(vAt * vec2(5.0, 14.0)), 0.5, smoothstep(8.0, 30.0, far));
        float light = door * fall * fall * (0.05 + uDamp * (0.05 + 0.24 * flatness) * broken);
        gl_FragColor = vec4(vec3(1.0, 0.86, 0.66) * light * uDusk * exp(-far * 0.006), 1.0);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
  });
}

/** One material for all of it. */
export function createPitMaterial(): MeshStandardMaterial {
  const material = new MeshStandardMaterial({ roughness: 0.72, metalness: 0.02, vertexColors: true });
  material.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, { uBoards: { value: sponsorBoards().texture } }, PIT_LAMPS);
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', '#include <common>\nattribute vec4 aPaint;\nflat varying vec4 vPaint;\nvarying vec3 vSpot, vRay, vFace;\nflat varying float vShop;')
      // The instance colour is the team; it must not tint walls, floors and tyres.
      .replace('#include <color_vertex>', /* glsl */ `
        vColor = vec4(color.rgb, 1.0);
        #ifdef USE_INSTANCING_COLOR
          if (aPaint.x > 0.5 && aPaint.x < 1.5) vColor.rgb *= instanceColor.rgb;
        #endif
        vPaint = aPaint;
        vSpot = position;
        vFace = normal;
        vShop = 0.0;
        vRay = vec3(-1.0, 0.0, 0.0);
        #ifdef USE_INSTANCING
          // View ray in the frame of the building, for the rooms behind the windows.
          vRay = ((modelMatrix * instanceMatrix * vec4(position, 1.0)).xyz - cameraPosition) * mat3(instanceMatrix);
          vShop = fract(sin(dot(floor(instanceMatrix[3].xz), vec2(12.9898, 78.233))) * 43758.5453);
        #endif`);
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', `#include <common>\nflat varying vec4 vPaint;\nvarying vec3 vSpot, vRay, vFace;\nflat varying float vShop;\nuniform float uDusk;\n${ROOM_GLSL}\n${BOARD_GLSL}`)
      .replace('#include <color_fragment>', /* glsl */ `#include <color_fragment>
        vec2 signAt = vec2(0.5 - vSpot.z / 3.28, (vSpot.y - 3.95) / 0.82);
        vec4 signSlope = vec4(dFdx(signAt), dFdy(signAt));
        if (vPaint.x > 1.5 && vPaint.x < 2.5) diffuseColor.rgb = boardColour(floor(vShop * ${(BRAND_COUNT - 0.001).toFixed(3)}), signAt, signSlope);
        // The hospitality windows look into furnished rooms.
        float window = step(0.95, vPaint.w) * step(4.6, vSpot.y);
        vec3 room = window > 0.5 ? roomBehind(vSpot, vRay, vShop) : vec3(0.0);
        diffuseColor.rgb = mix(diffuseColor.rgb, room * 0.4, window);
        // Walls of ribbed steel, large blocks or bricks, drawn as long as they are larger than a pixel.
        float ribs = 0.0;
        vec2 wall = vec2(abs(vFace.x) > 0.5 ? vSpot.z : vSpot.x, vSpot.y);
        if (vPaint.x > 2.5) {
          float fine = max(fwidth(wall.x), fwidth(wall.y));
          if (vPaint.x < 3.5) {
            float wave = vSpot.y / 0.15;
            float clear = 1.0 - smoothstep(0.02, 0.08, fine);
            ribs = cos(wave * 6.2831853) * clear * step(abs(vFace.y), 0.5);
            diffuseColor.rgb *= 1.0 + 0.28 * sin(wave * 6.2831853) * clear;
            // Sheets of four metres.
            diffuseColor.rgb *= 1.0 - 0.35 * (1.0 - smoothstep(0.01, 0.01 + fine, abs(fract(wall.x / 4.0 + 0.25) - 0.5) * 4.0));
          } else {
            vec2 unit = vPaint.x < 4.5 ? vec2(0.4, 0.2) : vec2(0.22, 0.075);
            vec2 q = wall / unit;
            q.x += 0.5 * mod(floor(q.y), 2.0);
            vec2 seam = (0.5 - abs(fract(q) - 0.5)) * unit;
            float mortar = 1.0 - smoothstep(0.006, 0.008 + fine, min(seam.x, seam.y));
            float tone = fract(sin(dot(floor(q), vec2(12.9898, 78.233))) * 43758.5453);
            float clear = 1.0 - smoothstep(0.3, 0.9, fine / unit.y);
            diffuseColor.rgb *= mix(1.0, (0.86 + 0.28 * tone) * (1.0 - 0.38 * mortar), clear);
          }
        }
        // Rain and exhaust leave the light walls a little uneven.
        diffuseColor.rgb *= 0.93 + 0.07 * sin(vSpot.z * 2.1 + sin(vSpot.y * 1.3 + vShop * 20.0) * 1.5) * sin(vSpot.x * 1.7 + 1.0);`)
      .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor = mix(roughnessFactor, 0.07, vPaint.w);')
      .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
totalEmissiveRadiance += diffuseColor.rgb * vPaint.y * 1.7 + room * window * 0.5;
        // Two rows of lamps in the ceiling of a garage: strongest right under them, weak on what faces down.
        if (vPaint.z < 0.99 && vSpot.y < 4.6 && vSpot.x < 4.45) {
          vec2 row = vec2(min(abs(vSpot.x), abs(vSpot.x - 2.6)), min(abs(vSpot.z + 2.2), abs(vSpot.z - 1.6)));
          float under = 1.0 / (1.0 + 0.22 * dot(row, row) + 0.05 * (4.1 - vSpot.y) * (4.1 - vSpot.y));
          totalEmissiveRadiance += diffuseColor.rgb * vec3(1.0, 0.93, 0.82) * under * (0.62 + 0.38 * vFace.y) * (0.2 + 0.75 * uDusk);
        }`)
      .replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\nnormal = normalize(normal + mat3(viewMatrix) * vec3(0.0, 0.42 * ribs, 0.0));')
      .replace('#include <aomap_fragment>', /* glsl */ `
        // Little of the sky reaches the back of a garage.
        reflectedLight.indirectDiffuse *= vPaint.z * vPaint.z;
        reflectedLight.indirectSpecular *= vPaint.z;`);
  };
  material.customProgramCacheKey = () => 'pit';
  return material;
}
