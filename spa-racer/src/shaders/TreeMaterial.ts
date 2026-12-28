import { DoubleSide, MeshDepthMaterial, MeshStandardMaterial, RGBADepthPacking, type IUniform, type Texture } from 'three';

/** Clock and wind for every tree, shared by all tree materials. */
export const TREE_WIND: { uTreeTime: IUniform<number>; uTreeGust: IUniform<number> } = { uTreeTime: { value: 0 }, uTreeGust: { value: 0.3 } };

/** Picks one of the trees in the atlas for each instance and lets the crown sway. */
function vertexParts(source: string, cells: readonly [number, number]): string {
  return source
    .replace('#include <common>', '#include <common>\nuniform float uTreeTime, uTreeGust;\nvarying vec3 vTree;')
    .replace('#include <uv_vertex>', /* glsl */ `#include <uv_vertex>
      #ifdef USE_INSTANCING
        vec2 treeRoot = instanceMatrix[3].xz;
      #else
        vec2 treeRoot = vec2(0.0);
      #endif
      float treePick = fract(sin(dot(floor(treeRoot * 4.0), vec2(12.9898, 78.233))) * 43758.5453);
      const vec2 treeCells = vec2(${cells[0]}.0, ${cells[1]}.0);
      float treeCell = floor(treePick * treeCells.x * treeCells.y * 0.9999);
      vTree = vec3(uv, treePick);
      vMapUv = (uv + vec2(mod(treeCell, treeCells.x), floor(treeCell / treeCells.x + 0.001))) / treeCells;`)
    .replace('#include <begin_vertex>', /* glsl */ `#include <begin_vertex>
      transformed.xz += uv.y * uv.y * (0.05 + 0.16 * uTreeGust) * vec2(sin(uTreeTime * 1.1 + treePick * 40.0 + treeRoot.x * 0.05), cos(uTreeTime * 0.9 + treePick * 31.0 + treeRoot.y * 0.05));`);
}

/** Small copies of a card lose their fine twigs in the mip levels; this gives the opacity back, so woods stay dense. */
const KEEP_COVER = /* glsl */ `
  vec2 cardTexel = vMapUv * vec2(textureSize(map, 0));
  float cardLevel = max(0.0, 0.5 * log2(max(dot(dFdx(cardTexel), dFdx(cardTexel)), dot(dFdy(cardTexel), dFdy(cardTexel)))));
  diffuseColor.a *= 1.0 + 0.16 * cardLevel;`;

/** Crossed-card foliage. `cells` is the number of columns and rows of trees in the map. */
export function createTreeMaterial(map: Texture, cells: readonly [number, number]): { material: MeshStandardMaterial; depth: MeshDepthMaterial } {
  const material = new MeshStandardMaterial({ map, alphaTest: 0.42, side: DoubleSide, roughness: 0.95 });
  material.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, TREE_WIND);
    shader.vertexShader = vertexParts(shader.vertexShader, cells);
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vTree;')
      .replace('#include <map_fragment>', /* glsl */ `#include <map_fragment>
        ${KEEP_COVER}
        // The foot of a tree stands in the shade of its neighbours; the crown catches the sky.
        diffuseColor.rgb *= mix(0.5, 1.18, smoothstep(0.02, 0.85, vTree.y));
        // No two trees have quite the same green.
        diffuseColor.rgb *= mix(vec3(0.84, 0.97, 1.05), vec3(1.2, 1.04, 0.8), fract(vTree.z * 17.3));`)
      // Leaves let the sun through: with the light behind it, a crown glows yellow-green, most of all at its thin edge.
      .replace('#include <lights_fragment_end>', /* glsl */ `#include <lights_fragment_end>
        #if NUM_DIR_LIGHTS > 0
          vec3 sunward = directionalLights[0].direction;
          float through = pow(saturate(dot(-normalize(vViewPosition), normalize(sunward + 0.25 * normal))), 5.0);
          // Light that is spread inside the crown shows from every side with the sun beyond it.
          float around = 0.22 * saturate(-dot(normal, sunward) * 0.6 + 0.4);
          vec2 fromCore = vec2((vTree.x - 0.5) * 2.0, (vTree.y - 0.55) * 1.6);
          float thin = 0.35 + 0.65 * smoothstep(0.1, 0.9, length(fromCore));
          // Bark is not green, so it stays opaque.
          float leaf = smoothstep(0.0, 0.25, (diffuseColor.g - diffuseColor.r) / max(diffuseColor.g, 1e-3));
          reflectedLight.directDiffuse += directionalLights[0].color * RECIPROCAL_PI * diffuseColor.rgb * vec3(1.35, 1.25, 0.4) * leaf * thin * (2.6 * through + around);
        #endif`)
      // Both faces of a card use the authored crown normal instead of flipping it.
      .replace('#include <normal_fragment_begin>', 'float faceDirection = 1.0;\nvec3 normal = normalize(vNormal);\nvec3 nonPerturbedNormal = normal;');
  };
  material.customProgramCacheKey = () => `tree${cells.join('x')}`;
  // The shadow has to show the same tree as the card itself.
  const depth = new MeshDepthMaterial({ map, alphaTest: 0.42, side: DoubleSide, depthPacking: RGBADepthPacking });
  depth.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, TREE_WIND);
    shader.vertexShader = vertexParts(shader.vertexShader, cells);
    shader.fragmentShader = shader.fragmentShader.replace('#include <map_fragment>', `#include <map_fragment>\n${KEEP_COVER}`);
  };
  depth.customProgramCacheKey = () => `treeDepth${cells.join('x')}`;
  return { material, depth };
}
