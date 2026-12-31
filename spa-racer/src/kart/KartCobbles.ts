import { DataTexture, RepeatWrapping, type Texture } from 'three';
import { loadPicture } from './KartKid.ts';

/**
 * Real cobbles: "Parking area in Antwerp Belgium" by wimwouters, CC BY 4.0, a scan of a strip of road. Its stones were laid
 * again as a carpet without seams by blender/bake_kasseien.py and blender/weave_kasseien.py.
 */
export const COBBLES_CREDIT = { title: 'Parking area in Antwerp Belgium', author: 'wimwouters', url: 'https://sketchfab.com/3d-models/parking-area-in-antwerp-belgium-036f11046b344a5b817251355b9f8b61', licence: 'https://creativecommons.org/licenses/by/4.0/' } as const;

/** `setts(at)` gives the colour of the stones at a place in metres, with the rows along X; `settsRelief` their slopes and height. Needs BUMP_GLSL. */
export const COBBLES_GLSL = /* glsl */ `
  uniform sampler2D uSetts, uSettsHigh;
  const vec2 SETTS = vec2(3.6, 4.9);
  vec3 setts(vec2 at) { return texture2D(uSetts, at / SETTS).rgb; }
  vec3 settsRelief(vec2 at) { return relief(uSettsHigh, at / SETTS); }`;

/** One plain dot, for as long as the picture is on its way, and for good when it never comes. */
function plain(value: number): DataTexture {
  const dot = new DataTexture(new Uint8Array([value, value, value, 255]), 1, 1);
  dot.needsUpdate = true;
  return dot;
}

export class KartCobbles {
  private readonly colour: { value: Texture } = { value: plain(50) };
  private readonly high: { value: Texture } = { value: plain(128) };

  constructor() {
    for (const [name, colour, into] of [['kasseien', true, this.colour], ['kasseien-height', false, this.high]] as const) {
      void loadPicture(name, colour).then((picture) => {
        if (!picture) return;
        picture.wrapS = picture.wrapT = RepeatWrapping;
        into.value.dispose();
        into.value = picture;
      });
    }
  }

  uniforms(): Record<string, { value: Texture }> {
    return { uSetts: this.colour, uSettsHigh: this.high };
  }
}
