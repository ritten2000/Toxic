import { Float32BufferAttribute, type BufferGeometry, type MeshStandardMaterial } from 'three';

/** Share of open sky per vertex, baked into the model by tools/bake_shade.py. */
const NAME = '_ao';

export const OCCLUSION_GLSL = {
  vertexHead: `attribute float ${NAME};\nvarying float vOpen;`,
  // A flat side above the ground sees 0.7 of the light at most; that counts as fully open.
  vertexBody: `vOpen = min(${NAME} * 1.4, 1.0);`,
  fragmentHead: 'varying float vOpen;',
  /** Takes the place of the ambient occlusion map. */
  apply: /* glsl */ `
    {
      float open = saturate(vOpen);
      float seen = saturate(dot(normal, normalize(vViewPosition)));
      float mirrorOpen = saturate(pow(seen + open, exp2(-16.0 * material.roughness - 1.0)) - 1.0 + open);
      reflectedLight.indirectDiffuse *= open;
      reflectedLight.indirectSpecular *= mirrorOpen;
      reflectedLight.directDiffuse *= mix(1.0, open, 0.35);
      reflectedLight.directSpecular *= mix(1.0, open, 0.5);
      #ifdef USE_CLEARCOAT
        clearcoatSpecularIndirect *= mix(open, 1.0, 0.25);
      #endif
    }`,
} as const;

/** Gives a part without baked shade an even one, since a missing attribute would read as black. */
export function openAir(geometry: BufferGeometry, share = 1): void {
  if (geometry.attributes[NAME]) return;
  const count = geometry.attributes.position!.count;
  geometry.setAttribute(NAME, new Float32BufferAttribute(new Float32Array(count).fill(share), 1));
}

/** Darkens hollows and gaps in a material, on top of whatever it already changes in its shader. */
export function occlude(material: MeshStandardMaterial): void {
  const before = material.onBeforeCompile;
  const key = `${material.customProgramCacheKey()}|occluded`;
  material.onBeforeCompile = (shader, renderer) => {
    before.call(material, shader, renderer);
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', `#include <common>\n${OCCLUSION_GLSL.vertexHead}`)
      .replace('#include <begin_vertex>', `#include <begin_vertex>\n${OCCLUSION_GLSL.vertexBody}`);
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', `#include <common>\n${OCCLUSION_GLSL.fragmentHead}`)
      .replace('#include <aomap_fragment>', OCCLUSION_GLSL.apply);
  };
  material.customProgramCacheKey = () => key;
}
