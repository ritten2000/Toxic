import { Color, NoColorSpace } from 'three';
import { AssetManager } from '../core/AssetManager.ts';
import { Picture } from '../core/Picture.ts';
import { ART_RAILS } from '../track/SponsorBoards.ts';
import { ACCENTS, BRAND_RED } from './Decals.ts';
import { LIVERIES, LIVERY_IDS } from './Liveries.ts';

const SIZE = 1024;
/** Logos in the left half, one below the other; numbers of all cars in the right half, four to a row. */
const LOGO = [512, 128] as const;
const TILE = 128;
/** Rows of the cut-outs that opponents may carry; without the brand that has a number in it, which would look like a start number. */
const ROWS = [0, 1, 2, 4, 5, 8] as const;
const BRANDS = ROWS.length;

/** Sponsors and start numbers of the opponents in one picture, as masks: red contrasts with the paint, green is the brand's own colour, blue its red. */
export class RivalDecals {
  readonly texture: Picture;
  readonly accents: readonly Color[] = ROWS.map((row) => new Color(ACCENTS[ART_RAILS[row]]));

  constructor() {
    const [canvas, g] = AssetManager.canvas(SIZE, SIZE);
    g.fillStyle = '#000';
    g.fillRect(0, 0, SIZE, SIZE);
    g.fillStyle = '#f00';
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.font = 'italic 900 104px "Helvetica Neue", Arial, sans-serif';
    LIVERY_IDS.forEach((id, i) => g.fillText(String(LIVERIES[id].number), LOGO[0] + ((i % 4) + 0.47) * TILE, (Math.floor(i / 4) + 0.54) * TILE, TILE - 14));
    this.texture = new Picture(canvas, NoColorSpace, 8);
    const art = new Image();
    art.src = `${import.meta.env.BASE_URL}boards/decals.webp`;
    art.decode().then(() => {
      g.imageSmoothingQuality = 'high';
      ROWS.forEach((row, i) => g.drawImage(art, 0, row * 256, 1024, 256, 0, i * LOGO[1], ...LOGO));
      this.texture.refresh();
    }, () => console.warn('boards/decals.webp could not be loaded; the opponents drive without sponsors'));
  }
}

/**
 * Lettering of an opponent in the paint. Needs `vCar` (place on the car) and `vUp` (upward part of the normal). `car` is the row of
 * the livery; returns the colour in rgb and how much of it covers the paint in a.
 */
export const RIVAL_DECALS_GLSL = /* glsl */ `
  uniform sampler2D uMarks;
  uniform vec3 uBrands[${BRANDS}];
  const vec3 MARK_RED = vec3(${new Color(BRAND_RED).toArray().map((v) => v.toFixed(4)).join(', ')});
  vec4 rivalMark(float panel, float car, vec3 paint) {
    vec3 dx = dFdx(vCar), dy = dFdy(vCar);
    float side = vCar.x > 0.0 ? -1.0 : 1.0;
    float brand = mod(car * 2.0 + 1.0, ${BRANDS}.0);
    bool number = false;
    bool there = false;
    vec2 q = vec2(1.0);
    vec4 slope = vec4(0.0);
    if (panel < 0.5) {
      // Start number on the nose, for whoever looks from the front.
      there = number = vUp > 0.55 && abs(vCar.x) < 0.16;
      q = vec2(vCar.x / 0.25, (1.42 - vCar.z) / 0.36);
      slope = vec4(dx.x / 0.25, -dx.z / 0.36, dy.x / 0.25, -dy.z / 0.36);
    } else if (panel < 1.5) {
      there = vUp < 0.8;
      brand = mod(brand + 3.0, ${BRANDS}.0);
      float z = vCar.z + 0.94;
      q = vec2(side * z / 0.92, (vCar.y - 0.67 - 0.2 * z) / 0.23);
      slope = vec4(side * dx.z / 0.92, (dx.y - 0.2 * dx.z) / 0.23, side * dy.z / 0.92, (dy.y - 0.2 * dy.z) / 0.23);
    } else if (panel < 2.5) {
      there = vUp < 0.72 && abs(vCar.x) > 0.25;
      float z = vCar.z + 0.2;
      float size = 1.0 + 0.2 * z;
      q = vec2(side * z / 1.14, (vCar.y - 0.392 - 0.075 * z) / (0.285 * size));
      slope = vec4(side * dx.z / 1.14, (dx.y - 0.075 * dx.z) / (0.285 * size), side * dy.z / 1.14, (dy.y - 0.075 * dy.z) / (0.285 * size));
    } else if (panel > 3.5 && panel < 4.5 && vCar.z < -1.8) {
      there = number = abs(vCar.x) > 0.46;
      q = vec2(side * (vCar.z + 2.12) / 0.3, (vCar.y - 0.8) / 0.3);
      slope = vec4(side * dx.z, dx.y, side * dy.z, dy.y) / 0.3;
    } else if (panel > 2.5 && panel < 3.5 && vCar.z < -1.9) {
      there = vUp < 0.35;
      q = vec2(-vCar.x / 0.62, (vCar.y - 0.925) / 0.13);
      slope = vec4(-dx.x / 0.62, dx.y / 0.13, -dy.x / 0.62, dy.y / 0.13);
    }
    if (!there || max(abs(q.x), abs(q.y)) > 0.49) return vec4(0.0);
    vec2 size = number ? vec2(0.125) : vec2(0.5, 0.125);
    vec2 corner = number ? vec2(0.5 + 0.125 * mod(car, 4.0), 0.875 - 0.125 * floor(car / 4.0)) : vec2(0.0, 0.875 - 0.125 * brand);
    vec3 mask = textureGrad(uMarks, corner + (q + 0.5) * size, slope.xy * size, slope.zw * size).rgb;
    float sum = mask.r + mask.g + mask.b;
    vec3 ink = mix(vec3(0.84, 0.83, 0.79), vec3(0.012, 0.014, 0.018), smoothstep(0.16, 0.24, dot(paint, vec3(0.2126, 0.7152, 0.0722))));
    vec3 own = mix(ink, uBrands[int(brand + 0.5)], smoothstep(0.06, 0.2, distance(uBrands[int(brand + 0.5)], paint)));
    vec3 red = mix(ink, MARK_RED, smoothstep(0.1, 0.3, distance(MARK_RED, paint)));
    return vec4((ink * mask.r + own * mask.g + red * mask.b) / max(sum, 0.001), min(sum, 1.0));
  }`;
