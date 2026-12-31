import type { BufferGeometry, DataTexture } from 'three';
import { BufferAttribute, Color, InstancedMesh, Matrix4, Mesh, MeshBasicMaterial, MeshStandardMaterial, SphereGeometry, type Vector3 } from 'three';
import { weather } from '../shaders/Weather.ts';
import type { SignKit } from '../track/SignKit.ts';
import { createSignMaterial } from '../track/SponsorBoards.ts';
import { KartTrack } from './KartTrack.ts';
import { BUMP_GLSL } from './Sweep.ts';

/** What everything that is built along the road outside has in common. */
export class Roadside {
  readonly track: KartTrack;
  private readonly signs = weather(createSignMaterial(), { splash: 0.4, dirt: 0.5 });

  constructor(track: KartTrack) {
    this.track = track;
  }

  site(kit: SignKit, name: string): Mesh {
    const mesh = new Mesh(kit.build(), this.signs);
    mesh.name = name;
    mesh.receiveShadow = true;
    return mesh;
  }

  /** Is there road within `reach` metres of this spot, lower than `under`? Road between `but` does not count. */
  road(x: number, z: number, reach: number, under = 99, but?: readonly [number, number]): boolean {
    const { px, py, pz, count } = this.track;
    for (let i = 0; i < count; i += 2) if (py[i]! > -1 && py[i]! < under && (px[i]! - x) ** 2 + (pz[i]! - z) ** 2 < reach * reach && !(but && this.track.within(but, i * this.track.spacing))) return true;
    return false;
  }

  /** Places beside a stretch: every `step` metres, `out` metres from the middle, facing the road. */
  *beside([from, to]: readonly [number, number], step: number, out: number): Generator<{ m: Matrix4; x: number; z: number; side: number; s: number }> {
    const spot = KartTrack.createSpot();
    for (let s = from; s < to; s += step) {
      for (const side of [1, -1]) {
        this.track.sample(s, spot);
        const x = spot.x - spot.tz * out * side;
        const z = spot.z + spot.tx * out * side;
        // Z of the matrix looks back at the road.
        const m = new Matrix4().makeRotationY(Math.atan2(spot.tz * side, -spot.tx * side)).setPosition(x, 0, z);
        yield { m, x, z, side, s };
      }
    }
  }

  /** Small lamps, each in its own colour. */
  bulbs(places: readonly Vector3[], size: number, colour: (i: number) => Color): InstancedMesh {
    const mesh = new InstancedMesh(new SphereGeometry(size, 6, 5), new MeshBasicMaterial(), places.length);
    const m = new Matrix4();
    places.forEach((p, i) => {
      mesh.setMatrixAt(i, m.makeTranslation(p.x, p.y, p.z));
      mesh.setColorAt(i, colour(i));
    });
    mesh.name = 'Bulbs';
    return mesh;
  }
}

/** One colour for a whole shape. */
export function paint(g: BufferGeometry, colour: number): BufferGeometry {
  const rgb = new Float32Array(g.attributes.position!.count * 3);
  const c = new Color(colour);
  for (let i = 0; i < rgb.length; i += 3) c.toArray(rgb, i);
  return g.setAttribute('color', new BufferAttribute(rgb, 3));
}

/** Dark water with a ripple; a pond has a shore of its own and expects the uv of a circle. */
export function createWater(grain: DataTexture, time: { value: number }, kind: 'pond' | 'canal'): MeshStandardMaterial {
  const water = new MeshStandardMaterial({ color: 0x0c2a33, roughness: 0.3, metalness: 0, envMapIntensity: 0.1 });
  water.onBeforeCompile = (shader) => {
    shader.uniforms.uGrain = { value: grain };
    shader.uniforms.uTime = time;
    shader.vertexShader = shader.vertexShader.replace('#include <common>', '#include <common>\nvarying vec2 vPond, vRim;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvPond = position.xz;\nvRim = uv * 2.0 - 1.0;');
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', `#include <common>\nuniform sampler2D uGrain;\nuniform float uTime;\nvarying vec2 vPond, vRim;\n${BUMP_GLSL}`)
      .replace('#include <map_fragment>', /* glsl */ `
        float shore = ${kind === 'pond' ? 'length(vRim)' : '0.5'} + 0.05 * (texture2D(uGrain, vPond * 0.012).r - 0.5) * 2.0;
        if (shore > 0.99) discard;
        vec3 ripple = relief(uGrain, vPond * 0.045 + uTime * vec2(0.011, 0.007)) + relief(uGrain, vPond * 0.1 - uTime * vec2(0.013, -0.009));
        diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.24, 0.2, 0.13), smoothstep(0.93, 0.99, shore));`)
      .replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\nnormal = embossed(-vViewPosition, normal, ripple.xy * 0.12);')
      .replace('#include <emissivemap_fragment>', /* glsl */ `#include <emissivemap_fragment>
        // The evening sky lies in it, more so far away.
        float glance = pow(1.0 - clamp(dot(normalize(vViewPosition), normal), 0.0, 1.0), 3.0);
        totalEmissiveRadiance += (0.03 + ${kind === 'pond' ? '0.42' : '0.26'} * glance) * mix(vec3(0.26, 0.4, 0.58), vec3(0.8, 0.62, 0.5), glance * 0.6) * (0.75 + 0.3 * ripple.z) * step(shore, 0.96);`);
  };
  water.customProgramCacheKey = () => `water-${kind}`;
  return water;
}
