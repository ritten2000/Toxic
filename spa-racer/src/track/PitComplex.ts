import {
  BoxGeometry, BufferAttribute, Color, CylinderGeometry, MeshStandardMaterial, type BufferGeometry,
} from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { LIVERIES, LIVERY_IDS } from '../cars/Liveries.ts';
import { KIND } from './People.ts';
import { POSES, person } from './PitCrew.ts';
import { BOARD_GLSL, BRAND_COUNT, sponsorBoards } from './SponsorBoards.ts';

/** Length of one garage along the pit lane, metres. */
export const GARAGE = 8;

interface Paint {
  colour: number;
  /** 0 keeps the colour, 1 takes the team's; 2 marks an advertising board. */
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
    // Structure: slab, party wall, back of the building.
    box(9.6, 0.34, wide, -0.1, 4.35, 0, { colour: 0xcfd2d2 }),
    box(10, 4.2, 0.3, -0.4, 2.1, half, { colour: 0xc6c9ca, day: 0.8 }),
    // Both ends of every bay are closed, so the last one is too.
    box(9.6, 4.2, 0.12, -0.5, 2.1, -half + 0.05, { colour: 0xc6c9ca, day: 0.8 }),
    box(7.9, 2.7, 0.1, -1.05, 5.85, half - 0.05, { colour: 0xd2d5d5 }),
    box(7.9, 2.7, 0.1, -1.05, 5.85, -half + 0.05, { colour: 0xd2d5d5 }),
    box(0.3, 8.6, wide, -5, 4.3, 0, { colour: 0xb9bdbf }),
    box(0.1, 4.2, wide, -2, 2.1, 0, { colour: 0xffffff, team: 1, day: 0.42 }),
    box(0.12, 1.1, wide, -1.98, 3.3, 0, { colour: 0xd9dcdc, day: 0.42 }),
    // Team fascia with a board, and pillars that stand proud of the doors.
    box(0.22, 0.98, wide, 4.72, 4.36, 0, { colour: 0xffffff, team: 1 }),
    box(0.06, 0.82, 3.28, 4.87, 4.36, 0, { colour: 0xffffff, team: 2 }),
    box(0.5, 4.0, 0.62, 4.45, 2.0, half, { colour: 0xe6e7e5 }),
    box(0.52, 0.5, 0.64, 4.45, 0.25, half, { colour: 0x2a2d31 }),
    // Rolled-up door.
    box(0.14, 0.62, wide, 4.3, 3.62, 0, { colour: 0x8f9599, day: 0.8 }),
    // Hospitality floor: glass behind a balcony, under a roof that sticks out.
    box(0.1, 2.5, wide, 2.9, 5.85, 0, { colour: 0x1b2730, gloss: 1 }),
    box(5.2, 0.05, wide, 0.2, 7.0, 0, { colour: 0xfff0d8, glow: 0.22 }),
    box(9.9, 0.3, wide, 0.2, 7.3, 0, { colour: 0xe4e6e5 }),
    box(0.16, 0.46, wide, 5.15, 7.3, 0, { colour: 0x3a4047 }),
    box(0.05, 0.62, wide, 4.72, 5.35, 0, { colour: 0x8fa4ae, gloss: 0.9 }),
    box(0.08, 0.06, wide, 4.72, 5.72, 0, { colour: 0xb9bfc3, gloss: 0.4 }),
    // Garage floor, painted and shiny.
    box(6.4, 0.05, wide, 1.3, 0.03, 0, { colour: 0x8b9094, day: 0.62, gloss: 0.55 }),
  ];
  if (!detail) return mergeGeometries(parts);
  const day = 0.6;
  for (let k = 0; k < 6; k++) parts.push(box(0.16, 2.5, 0.07, 2.96, 5.85, -half + (k * GARAGE) / 6 + 0.02, { colour: 0xc3c8ca }));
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
    // Guests at the rail and machines on the roof.
    crew(4.4, 4.52, 1.3, 0.2, 'rail', 0.9, false), crew(4.36, 4.52, -0.9, -0.4, 'rail', 0.9, false),
    box(1.7, 0.9, 2.2, -2.2, 7.9, 1.2, { colour: 0xaab0b3 }),
    box(1.2, 0.5, 1.2, -2.0, 7.7, -2.1, { colour: 0x8f9599 }),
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
    const vec3 size = vec3(4.2, 2.45, 4.0);
    const float ground = 4.55;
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
      vec2 frame = abs(vec2(at.z - 2.0, at.y - 1.55)) - vec2(0.8, 0.42);
      c = max(frame.x, frame.y) < 0.0 ? mix(vec3(0.5, 0.1, 0.08), vec3(0.1, 0.25, 0.42), fract(tone * 7.0)) : wall;
      if (at.y < 0.95 && abs(at.z - 2.0) < 1.6) c = vec3(0.16, 0.1, 0.07);
    } else c = wall * 0.8;
    // Darker away from the window, and in the corners.
    vec3 corner = min(at, size - at);
    return c * (1.0 - 0.1 * at.x) * (0.65 + 0.35 * smoothstep(0.0, 0.5, corner.y + step(0.0, -abs(hit - t.y))));
  }`;

/** One material for all of it. */
export function createPitMaterial(): MeshStandardMaterial {
  const material = new MeshStandardMaterial({ roughness: 0.72, metalness: 0.02, vertexColors: true });
  material.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, { uBoards: { value: sponsorBoards().texture } });
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', '#include <common>\nattribute vec4 aPaint;\nflat varying vec4 vPaint;\nvarying vec3 vSpot, vRay;\nflat varying float vShop;')
      // The instance colour is the team; it must not tint walls, floors and tyres.
      .replace('#include <color_vertex>', /* glsl */ `
        vColor = vec4(color.rgb, 1.0);
        #ifdef USE_INSTANCING_COLOR
          if (aPaint.x > 0.5 && aPaint.x < 1.5) vColor.rgb *= instanceColor.rgb;
        #endif
        vPaint = aPaint;
        vSpot = position;
        vShop = 0.0;
        vRay = vec3(-1.0, 0.0, 0.0);
        #ifdef USE_INSTANCING
          // View ray in the frame of the building, for the rooms behind the windows.
          vRay = ((modelMatrix * instanceMatrix * vec4(position, 1.0)).xyz - cameraPosition) * mat3(instanceMatrix);
          vShop = fract(sin(dot(floor(instanceMatrix[3].xz), vec2(12.9898, 78.233))) * 43758.5453);
        #endif`);
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', `#include <common>\nflat varying vec4 vPaint;\nvarying vec3 vSpot, vRay;\nflat varying float vShop;\n${ROOM_GLSL}\n${BOARD_GLSL}`)
      .replace('#include <color_fragment>', /* glsl */ `#include <color_fragment>
        vec2 signAt = vec2(0.5 - vSpot.z / 3.28, (vSpot.y - 3.95) / 0.82);
        vec4 signSlope = vec4(dFdx(signAt), dFdy(signAt));
        if (vPaint.x > 1.5) diffuseColor.rgb = boardColour(floor(vShop * ${(BRAND_COUNT - 0.001).toFixed(3)}), signAt, signSlope);
        // The hospitality windows look into furnished rooms.
        float window = step(0.95, vPaint.w) * step(4.6, vSpot.y) * step(vSpot.x, 3.2);
        vec3 room = window > 0.5 ? roomBehind(vSpot, vRay, vShop) : vec3(0.0);
        diffuseColor.rgb = mix(diffuseColor.rgb, room * 0.4, window);
        // Rain and exhaust leave the light walls a little uneven.
        diffuseColor.rgb *= 0.93 + 0.07 * sin(vSpot.z * 2.1 + sin(vSpot.y * 1.3 + vShop * 20.0) * 1.5) * sin(vSpot.x * 1.7 + 1.0);`)
      .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor = mix(roughnessFactor, 0.07, vPaint.w);')
      .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance += diffuseColor.rgb * vPaint.y * 1.7 + room * window * 0.5;')
      .replace('#include <aomap_fragment>', /* glsl */ `
        // Little of the sky reaches the back of a garage.
        reflectedLight.indirectDiffuse *= vPaint.z * vPaint.z;
        reflectedLight.indirectSpecular *= vPaint.z;`);
  };
  material.customProgramCacheKey = () => 'pit';
  return material;
}
