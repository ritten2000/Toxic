import { Color } from 'three';
import { FEEL } from './KartFeel.ts';
import type { Zone } from './KartLight.ts';

interface Look {
  /** Tint of what lies in the shade and of what is in the light; 1, 1, 1 changes nothing. */
  readonly shade: readonly [number, number, number];
  readonly light: readonly [number, number, number];
  readonly contrast: number;
  readonly colour: number;
}

const DAY: Look = { shade: [0.94, 0.99, 1.08], light: [1.04, 1, 0.94], contrast: 1.07, colour: 1.05 };
/** Every world has a film stock of its own. */
const LOOKS: Partial<Record<Zone, Look>> = {
  hall: { shade: [0.93, 0.95, 1.1], light: [1.03, 1, 0.97], contrast: 1.06, colour: 1.05 },
  disco: { shade: [1.05, 0.9, 1.15], light: [1, 0.98, 1.05], contrast: 1.06, colour: 1.12 },
  mine: { shade: [0.95, 0.98, 1.06], light: [1.08, 1, 0.88], contrast: 1.03, colour: 0.98 },
  // Sodium and steel: teal in the dark, amber in the light.
  harbour: { shade: [0.84, 1, 1.14], light: [1.09, 1, 0.86], contrast: 1.03, colour: 1.07 },
  wood: { shade: [0.94, 1.03, 0.95], light: [1.07, 1.01, 0.87], contrast: 1.1, colour: 1.04 },
  // Ink on paper: nothing but black and white, and a kart that is all the brighter for it.
  comic: { shade: [1, 1, 1], light: [1.01, 1, 0.985], contrast: 1.08, colour: 1.22 },
  ink: { shade: [1, 1, 1], light: [1.01, 1, 0.985], contrast: 1.08, colour: 1.22 },
  golden: { shade: [0.93, 0.98, 1.1], light: [1.07, 1, 0.89], contrast: 1.09, colour: 1.05 },
  dusk: { shade: [0.88, 0.96, 1.16], light: [1.08, 1, 0.88], contrast: 1.06, colour: 1.05 },
  arcade: { shade: [1, 0.98, 1], light: [1.05, 1, 0.92], contrast: 1.07, colour: 1.05 },
  // Painted, a little too clear to be true.
  park: { shade: [0.9, 1, 1.12], light: [1.04, 1.01, 0.94], contrast: 1.12, colour: 1.12 },
  fair: { shade: [0.9, 0.93, 1.18], light: [1.08, 0.99, 0.9], contrast: 1.14, colour: 1.12 },
  booth: { shade: [1.06, 0.93, 0.98], light: [1.08, 1, 0.88], contrast: 1.1, colour: 1.1 },
  scooters: { shade: [0.94, 0.92, 1.2], light: [1.02, 0.99, 1.04], contrast: 1.13, colour: 1.16 },
  fry: { shade: [1.03, 0.97, 0.94], light: [1.09, 1, 0.86], contrast: 1.08, colour: 1.08 },
  sweet: { shade: [1.04, 0.97, 0.95], light: [1.07, 1, 0.88], contrast: 1.09, colour: 1.06 },
  dream: { shade: [1, 0.9, 1.16], light: [1.04, 0.98, 1.05], contrast: 1.05, colour: 1.12 },
};

/** The colours of the film, which change slowly from one world to the next. */
export class KartGrade {
  readonly shade = new Color(1, 1, 1);
  readonly light = new Color(1, 1, 1);
  contrast = 1;
  colour = 1;
  private fresh = true;

  update(dt: number, zone: Zone, cut: boolean): void {
    const look = LOOKS[zone] ?? DAY;
    const k = cut || this.fresh ? 1 : 1 - Math.exp(-dt * 2.2);
    this.fresh = false;
    const much = FEEL.grade;
    const ease = (from: number, to: number): number => from + (1 + (to - 1) * much - from) * k;
    const { shade, light } = this;
    shade.setRGB(ease(shade.r, look.shade[0]), ease(shade.g, look.shade[1]), ease(shade.b, look.shade[2]));
    light.setRGB(ease(light.r, look.light[0]), ease(light.g, look.light[1]), ease(light.b, look.light[2]));
    this.contrast = ease(this.contrast, look.contrast);
    this.colour = ease(this.colour, look.colour);
  }
}
