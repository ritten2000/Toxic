import type { MeshStandardMaterial } from 'three';

/**
 * Hides the repetition of a ground texture: the same map, read again at larger and turned scales, shades it. Up close the
 * blades stay sharp, and from afar the meadow gets tufts, worn spots and dry patches instead of a grid.
 */
export function breakTiling<T extends MeshStandardMaterial>(material: T): T {
  material.onBeforeCompile = (shader) => {
    shader.fragmentShader = shader.fragmentShader.replace('#include <map_fragment>', /* glsl */ `#include <map_fragment>
      vec2 turned = mat2(0.8, 0.6, -0.6, 0.8) * vMapUv;
      vec3 broad = texture2D(map, turned * 0.17 + 0.31).rgb;
      vec3 field = texture2D(map, turned.yx * 0.031 + 0.77).rgb;
      float tuft = dot(broad, vec3(4.0)) * 0.5 + dot(field, vec3(4.0)) * 0.5;
      diffuseColor.rgb *= 0.66 + 0.5 * clamp(tuft, 0.2, 1.6);
      diffuseColor.rgb = mix(diffuseColor.rgb, diffuseColor.rgb * vec3(1.25, 1.05, 0.82), smoothstep(0.7, 1.4, dot(field, vec3(4.0))) * 0.6);`);
  };
  material.customProgramCacheKey = () => 'meadow';
  return material;
}
