import { BoxGeometry, Group, Mesh, MeshBasicMaterial, MeshStandardMaterial, PlaneGeometry } from 'three';
import { BOARD_GLSL, BRAND, sponsorBoards } from './SponsorBoards.ts';

/** One LED, metres. */
const PITCH = 0.03;
/** Dark strip between two logos, as a share of a board. */
const GAP = 0.05;
/** Metres per second. */
const SPEED = 1.5;
const ORDER = [
  BRAND.brace, BRAND.daddy, BRAND.stanceRacing, BRAND.kimchi, BRAND.flavieRacing, BRAND.hendrix, BRAND.stance, BRAND.flavie, BRAND.stanceWorks,
  BRAND.brace, BRAND.millbrooks, BRAND.stanceSpec, BRAND.flavieWorks, BRAND.carter, BRAND.stance08, BRAND.seoul, BRAND.flavieSpec, BRAND.popcorn,
] as const;

/** LED screen above the grid with the logos passing from right to left. Faces +Z, origin at the middle of its lower edge. */
export class LedScreen {
  readonly group = new Group();
  /** Boards that have passed; wraps after a full round. */
  private readonly passed = { value: 0 };

  /** Boards that pass in a second. */
  private readonly pace: number;

  constructor(width = 18.6, height = 1.8) {
    const material = new MeshBasicMaterial();
    material.name = 'LedScreen';
    const board = height * 4 * (1 + GAP);
    material.onBeforeCompile = (shader) => {
      Object.assign(shader.uniforms, { uBoards: { value: sponsorBoards().texture }, uPassed: this.passed, uOrder: { value: [...ORDER] } });
      shader.vertexShader = shader.vertexShader
        .replace('#include <common>', '#include <common>\nvarying vec2 vAt;')
        .replace('#include <begin_vertex>', `#include <begin_vertex>\nvAt = uv * vec2(${width.toFixed(2)}, ${height.toFixed(2)});`);
      shader.fragmentShader = shader.fragmentShader
        .replace('#include <common>', `#include <common>
          varying vec2 vAt;
          uniform float uPassed;
          uniform float uOrder[${ORDER.length}];
          ${BOARD_GLSL}`)
        .replace('#include <color_fragment>', /* glsl */ `
          // Close by every LED shows one colour of the picture; further away the dots melt together.
          vec2 dots = vAt / ${PITCH.toFixed(3)};
          float melt = smoothstep(0.25, 0.7, max(fwidth(dots.x), fwidth(dots.y)));
          vec2 at = mix((floor(dots) + 0.5) * ${PITCH.toFixed(3)}, vAt, melt);
          float run = at.x / ${board.toFixed(4)} + uPassed;
          vec2 p = vec2(fract(run) * ${(1 + GAP).toFixed(3)}, at.y / ${height.toFixed(2)});
          vec4 slope = vec4(dFdx(vAt), dFdy(vAt)) / vec4(${(height * 4).toFixed(2)}, ${height.toFixed(2)}, ${(height * 4).toFixed(2)}, ${height.toFixed(2)});
          vec3 picture = p.x < 1.0 ? boardColour(uOrder[int(mod(floor(run), ${ORDER.length.toFixed(1)}))], p, slope) : vec3(0.0);
          vec2 cell = fract(dots) - 0.5;
          float led = mix(1.75 * (1.0 - smoothstep(0.24, 0.46, length(cell))), 1.0, melt);
          diffuseColor.rgb = picture * 1.7 * led + vec3(0.006, 0.006, 0.008);`);
    };
    material.customProgramCacheKey = () => `led ${width} ${height}`;
    const screen = new Mesh(new PlaneGeometry(width, height), material);
    screen.position.set(0, height / 2 + 0.08, 0.14);
    const frame = new Mesh(new BoxGeometry(width + 0.3, height + 0.16, 0.26), new MeshStandardMaterial({ color: 0x101214, roughness: 0.5, metalness: 0.4 }));
    frame.position.y = height / 2 + 0.08;
    this.group.add(screen, frame);
    this.pace = SPEED / board;
  }

  update(dt: number): void {
    this.passed.value = (this.passed.value + dt * this.pace) % ORDER.length;
  }
}
