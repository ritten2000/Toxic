import type { BufferGeometry, MeshStandardMaterial as Standard } from 'three';
import { DoubleSide, Group, Matrix4, Mesh, MeshStandardMaterial, Vector3 } from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { Noise, WORLD_SEED } from '../core/Noise.ts';
import { loadSculpture, type Sculpture } from './KartKid.ts';
import { HALLS } from './KartBelfry.ts';
import { BELFRY } from './KartTrack.ts';
import { SHADE_GLSL, SHADED_GLSL, type KartShade } from './KartShade.ts';

/** Kinds of houses in the file. */
const KINDS = 13;
/** Half the way through the gate, and where its towers stand, metres. */
export const PORT = { half: 5.7, deep: 5.9, tower: 11.4, round: 6.8 } as const;

/** What the owner's drawings look like in the light of the evening. */
function painted(source: Standard, shade: KartShade, glow: number, bricks = false): MeshStandardMaterial {
  const { map } = source;
  if (map) map.anisotropy = 8;
  const material = new MeshStandardMaterial({ map, roughness: 0.82, side: DoubleSide });
  // The drawing has its own shade in it already.
  material.color.setScalar(1.45);
  material.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, shade.uniforms());
    shader.vertexShader = shader.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vAt;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvAt = (modelMatrix * vec4(position, 1.0)).xyz;');
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', `#include <common>\nvarying vec3 vAt;\n${SHADE_GLSL}`)
      // One rides close past the tower: there the drawing is too coarse, and bricks take over from it.
      .replace('#include <map_fragment>', bricks ? /* glsl */ `#include <map_fragment>
        vec3 wall_ = abs(cross(dFdx(vAt), dFdy(vAt)));
        wall_ /= max(length(wall_), 1e-9);
        vec2 on_ = vec2(wall_.x > wall_.z ? vAt.z : vAt.x, vAt.y) / vec2(0.46, 0.15);
        float row_ = floor(on_.y);
        on_.x += 0.5 * mod(row_, 2.0);
        vec2 in_ = abs(fract(on_) - 0.5);
        vec2 soft_ = fwidth(on_) + 0.03;
        float joint_ = max(smoothstep(0.47 - soft_.x * 0.5, 0.49, in_.x), smoothstep(0.43 - soft_.y, 0.47, in_.y));
        float tone_ = fract(sin(dot(vec2(floor(on_.x), row_), vec2(12.99, 78.23))) * 43758.5);
        float near_ = (1.0 - smoothstep(0.25, 0.8, max(soft_.x * 2.0, soft_.y))) * (1.0 - smoothstep(0.5, 0.8, wall_.y));
        // Not on glass and shutters.
        near_ *= smoothstep(0.05, 0.16, dot(diffuseColor.rgb, vec3(0.33)));
        diffuseColor.rgb *= mix(1.0, (0.8 + 0.42 * tone_) * (1.0 - 0.34 * joint_), near_);` : '#include <map_fragment>')
      // A step away from the wall, or every wall would lie in its own shadow.
      .replace('#include <lights_fragment_end>', `float lit_ = sunlit(vAt + inverseTransformDirection(normal, viewMatrix) * 1.3);\n${SHADED_GLSL}`)
      .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>\ntotalEmissiveRadiance += diffuseColor.rgb * ${glow > 0 ? `vec3(1.0, 0.66, 0.3) * ${glow.toFixed(2)}` : 'vec3(0.05)'};`);
  };
  material.customProgramCacheKey = () => `bruges-${glow}-${bricks}`;
  return material;
}

async function parts(name: Sculpture): Promise<ReadonlyMap<string, Mesh<BufferGeometry, Standard>>> {
  const found = new Map<string, Mesh<BufferGeometry, Standard>>();
  (await loadSculpture(name))?.traverse((o) => {
    if (o instanceof Mesh && o.material instanceof MeshStandardMaterial) found.set(o.name, o as Mesh<BufferGeometry, Standard>);
  });
  return found;
}

/** Puts one house of the drawings on every plot. They are laid together, so a street is two things to draw. */
async function street(group: Group, plots: readonly Matrix4[], shade: KartShade, instead: () => void): Promise<void> {
  const found = await parts('bruggehuizen');
  const first = found.get('Huis_0');
  if (!first) {
    instead();
    return;
  }
  const noise = new Noise(WORLD_SEED + 977);
  const [walls, lamps]: [BufferGeometry[], BufferGeometry[]] = [[], []];
  const [size, v] = [new Matrix4(), new Vector3()];
  // The last three kinds, so that nobody lives next to his double.
  const last: number[] = [];
  plots.forEach((m, i) => {
    let kind = Math.floor(noise.hash(i * 5) * KINDS) % KINDS;
    while (last.includes(kind)) kind = (kind + 5) % KINDS;
    last.push(kind);
    if (last.length > 4) last.shift();
    size.makeScale(1, 0.92 + 0.17 * noise.hash(i * 5 + 1), 1).setPosition(v.set(0, 0, 0));
    for (const [end, list] of [['', walls], ['_Lit', lamps]] as const) {
      const part = found.get(`Huis_${kind}${end}`);
      if (part) list.push(part.geometry.clone().applyMatrix4(size).applyMatrix4(m));
    }
  });
  for (const [list, glow, name] of [[walls, 0, 'Bruges'], [lamps, 0.85, 'BrugesLit']] as const) {
    const shape = mergeGeometries([...list]);
    shape.computeVertexNormals();
    const mesh = new Mesh(shape, painted(first.material, shade, glow));
    mesh.receiveShadow = true;
    mesh.name = name;
    group.add(mesh);
  }
}

/** The gate that everybody drives through to get into Bruges. Without its file there is no gate. */
async function port(group: Group, m: Matrix4, shade: KartShade): Promise<void> {
  const part = (await parts('bruggepoort')).get('Poort');
  if (!part) return;
  const shape = part.geometry.applyMatrix4(m);
  shape.computeVertexNormals();
  const mesh = new Mesh(shape, painted(part.material, shade, 0));
  mesh.receiveShadow = true;
  mesh.name = 'BrugesGate';
  group.add(mesh);
}

/** The belfry inside its wooden road, and the halls beside it. */
async function belfry(group: Group, shade: KartShade): Promise<void> {
  const found = await parts('bruggebelfort');
  for (const [name, { x, z }, size] of [['Belfort', BELFRY, 1], ['Hallen', HALLS, HALLS.size]] as const) {
    const part = found.get(name);
    if (!part) continue;
    const shape = part.geometry.scale(size, size, size).rotateY(Math.PI).translate(x, 0, z);
    shape.computeVertexNormals();
    const mesh = new Mesh(shape, painted(part.material, shade, 0, true));
    mesh.receiveShadow = true;
    mesh.name = name;
    group.add(mesh);
  }
}

/** Bruges after the owner's drawings. `gate` stands on the road with +Z towards whoever is coming. */
export function buildBruges(gate: Matrix4, plots: readonly Matrix4[], shade: KartShade, instead: () => void): Group {
  const group = new Group();
  const spot = new Vector3();
  const around = (points: readonly (readonly [number, number])[]): (readonly [number, number])[] => points.map(([x, z]) => {
    spot.set(x, 0, z).applyMatrix4(gate);
    return [spot.x, spot.z] as const;
  });
  const { half, deep, tower, round } = PORT;
  for (const side of [-1, 1]) {
    shade.cast(around(Array.from({ length: 12 }, (_, k) => [side * tower + Math.sin((k / 6) * Math.PI) * round, Math.cos((k / 6) * Math.PI) * round] as const)), 0, 13);
    shade.cast(around([[side * half, -deep], [side * (half + 2.6), -deep], [side * (half + 2.6), deep], [side * half, deep]]), 0, 15);
  }
  shade.cast(around([[-half - 2, -deep], [half + 2, -deep], [half + 2, deep], [-half - 2, deep]]), 8.8, 15);
  shade.cast(around([[-half - 2, -0.4], [half + 2, -0.4], [half + 2, 0.4], [-half - 2, 0.4]]), 15, 22.4);
  void port(group, gate, shade);
  void belfry(group, shade);
  void street(group, plots, shade, instead);
  return group;
}
