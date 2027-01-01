import { Color, DirectionalLight, FogExp2, HemisphereLight, MathUtils, SpotLight, Vector3, type Matrix4, type Scene, type Texture } from 'three';
import { SUN } from './KartOutside.ts';
import { KartHarbour } from './KartHarbour.ts';
import type { MineLight } from './KartMineLight.ts';
import type { KartTrack } from './KartTrack.ts';

export type Zone = 'hall' | 'disco' | 'mine' | 'harbour' | 'outside' | 'wood' | 'comic' | 'ink' | 'ring' | 'sweet' | 'golden' | 'fair' | 'dusk' | 'dream' | 'arcade' | 'park' | 'booth' | 'scooters' | 'fry';

interface Mood {
  /** Light from all sides, straight light, reflections, the lamp on the kart, and the haze with its colour. */
  readonly soft: number;
  readonly sun: number;
  readonly shine: number;
  readonly lamp: number;
  readonly haze: number;
  readonly air: number;
}

/** The evening: a low warm sun, a cool sky, what the setts throw back, and the haze between them. */
const EVENING = { sun: 0xffd2a1, sky: 0xa9c4e2, ground: 0x5c493c } as const;
const HAZE = 0xdcc7a8;
/** The air on the other side of the painting: a blue evening. */
export const FAIR_AIR = { colour: 0x1c2848, haze: 0.0045 } as const;

const MOODS: Record<Zone, Mood> = {
  hall: { soft: 0.42, sun: 1.7, shine: 0.7, lamp: 7, haze: 0.0016, air: 0x0c0d16 },
  disco: { soft: 0.1, sun: 0.05, shine: 0.16, lamp: 26, haze: 0.004, air: 0x08040e },
  // Never quite black: the road has to be readable.
  mine: { soft: 0.12, sun: 0.05, shine: 0.1, lamp: 60, haze: 0.009, air: 0x07080b },
  // Sodium lamps and floodlights, and the moon behind them.
  harbour: { soft: 0.2, sun: 0.35, shine: 0.14, lamp: 16, haze: 0.0026, air: 0x141a26 },
  // Upside down the light has to come from below.
  ring: { soft: 2, sun: 4, shine: 0.85, lamp: 10, haze: 0.004, air: HAZE },
  // Even light on white paper, so that the colours of the kart are flat and clear.
  comic: { soft: 2.35, sun: 0.4, shine: 0.3, lamp: 0, haze: 0.005, air: 0xd9d4c6 },
  // The black page: the kart stays as clear, and what is far off goes into the dark.
  ink: { soft: 1.7, sun: 0.5, shine: 0.3, lamp: 0, haze: 0.007, air: 0x06070b },
  // The haze of a kitchen, vanilla in a low sun.
  sweet: { soft: 0.8, sun: 4.2, shine: 0.42, lamp: 0, haze: 0.005, air: HAZE },
  // The last hour of the afternoon in Bruges and Brussels.
  golden: { soft: 0.85, sun: 4, shine: 0.42, lamp: 0, haze: 0.005, air: HAZE },
  // Under the glass of the gallery the sun is soft, and the shops shine.
  arcade: { soft: 1.35, sun: 0.9, shine: 0.5, lamp: 5, haze: 0.0018, air: HAZE },
  // Clear air in the park and on the hill of the arts: the city has to be seen from there.
  park: { soft: 0.85, sun: 4, shine: 0.42, lamp: 0, haze: 0.0013, air: HAZE },
  // Behind the painting it is night down here, full of lamps, and above it the sky stays a bright day.
  fair: { soft: 0.3, sun: 0.05, shine: 0.1, lamp: 9, haze: FAIR_AIR.haze, air: FAIR_AIR.colour },
  // A stall full of red cloth and bulbs; a hall of neon; and the warm steam of a fryer.
  booth: { soft: 0.85, sun: 0.25, shine: 0.16, lamp: 6, haze: 0.0035, air: 0x2a1018 },
  scooters: { soft: 0.6, sun: 0.12, shine: 0.16, lamp: 8, haze: 0.003, air: 0x12143a },
  fry: { soft: 0.95, sun: 0.9, shine: 0.22, lamp: 6, haze: 0.0055, air: 0x5a3a24 },
  // Night in the street, while the sky above it stays a bright day.
  dusk: { soft: 0.42, sun: 0.1, shine: 0.22, lamp: 14, haze: 0.003, air: 0x4d5a70 },
  // The night on the other side of the child: violet from all sides, so that the road stays clear.
  dream: { soft: 1.35, sun: 2.4, shine: 0.45, lamp: 14, haze: 0.0022, air: 0x2a0f38 },
  // Shade of the trees, with a low sun that comes in between them.
  wood: { soft: 0.95, sun: 3.4, shine: 0.55, lamp: 0, haze: 0.0105, air: 0xb9a878 },
  outside: { soft: 0.95, sun: 3.6, shine: 0.45, lamp: 0, haze: 0.005, air: HAZE },
};

/** Is it night here, with the lamps of the fair? */
export const isFair = (zone: Zone): boolean => zone === 'fair' || zone === 'booth' || zone === 'scooters' || zone === 'fry';

/** The light goes along with the player: lamps in the hall, near darkness in disco and mine, evening sun outside. */
export class KartLight {
  zone: Zone = 'hall';
  /** Set while the player is in the other world. */
  dream = false;
  /** How much of the golden hour there is here, 0..1, for the film. */
  warm = 0;
  private hall: Texture | null = null;
  private room: Texture | null = null;
  readonly sun = new DirectionalLight(0xfff1dc, 2.1);
  readonly soft = new HemisphereLight(0xe9f0f7, 0x5a5148, 0.6);
  private readonly lamp = new SpotLight(0xfff0d8, 0, 60, 0.52, 0.75, 1.15);
  readonly fog = new FogExp2(0x23262b, 0.001);
  private readonly way = new Vector3(0.16, 0.97, 0.2);
  private readonly goal = new Vector3();
  private readonly air = new Color();
  private readonly at = new Vector3();
  private readonly scene: Scene;
  private readonly track: KartTrack;
  private readonly mine: MineLight;
  private readonly port: KartHarbour;
  private readonly lit = new Color();

  constructor(scene: Scene, track: KartTrack, shadowMap: number, mine: MineLight, port: KartHarbour) {
    this.port = port;
    this.mine = mine;
    this.scene = scene;
    this.track = track;
    const { sun } = this;
    sun.castShadow = true;
    sun.shadow.mapSize.setScalar(shadowMap);
    Object.assign(sun.shadow.camera, { left: -15, right: 15, top: 15, bottom: -15, near: 1, far: 42 });
    sun.shadow.bias = -0.0006;
    sun.shadow.normalBias = 0.02;
    sun.shadow.intensity = 0.72;
    sun.shadow.radius = 3.4;
    scene.fog = this.fog;
    scene.background = new Color(0x15181c);
    scene.add(this.soft, sun, sun.target, this.lamp, this.lamp.target);
  }

  /** What shines mirrors the lamps of the hall inside, and a soft warm room outside. */
  reflect(hall: Texture, room: Texture): void {
    this.hall = hall;
    this.room = room;
  }

  static at(track: KartTrack, s: number): Zone {
    if (track.within(track.disco, s)) return 'disco';
    if (track.within([track.shaft[0] + 9, track.climb[1] - 7], s)) return 'mine';
    if (track.within([track.air[0] - 3, KartHarbour.tunnel(track)[1] - 4], s)) return 'harbour';
    if (track.within([track.loop[0] + 14, track.loop[1] - 14], s)) return 'ring';
    if (track.within(track.pages, s)) return 'ink';
    if (track.within([track.comic[0] + 1, track.comic[1] + 3], s)) return 'comic';
    if (track.within([track.clay[0] + 14, track.comic[0] - 20], s)) return 'outside';
    if (track.within([track.wood[0] - 6, track.wood[1] + 4], s)) return 'wood';
    if (track.within([track.court[0] - 18, track.waffles[1]], s)) return 'sweet';
    if (track.within(track.dusk, s)) return 'dusk';
    if (track.within([track.portal, track.fair[1]], s)) return 'fair';
    if (track.within([track.shoot[0] - 1, track.shoot[1] + 3], s)) return 'booth';
    if (track.within([track.floor[0] + 2, track.balls[0] - 14], s)) return 'scooters';
    if (track.within([track.balls[0] - 14, track.sugar], s)) return 'fry';
    if (track.within([track.fair[1], track.balls[0]], s)) return 'fair';
    if (track.within([track.arcade[0], track.arcade[1] - 3], s)) return 'arcade';
    if (track.within([track.arcade[1] - 3, track.portal], s)) return 'park';
    if (track.within([track.town[0] - 70, track.town[1]], s)) return 'golden';
    if (track.within([track.air[0] - 3, track.door + 3], s)) return 'outside';
    return 'hall';
  }

  /** `frame` is the kart of the player as drawn; `cut` jumps to the light of the place at once. */
  update(dt: number, s: number, course: number, frame: Matrix4, cut: boolean): void {
    this.zone = this.dream ? 'dream' : KartLight.at(this.track, s);
    const mood = MOODS[this.zone];
    const k = cut ? 1 : 1 - Math.exp(-dt * (this.zone === 'sweet' || this.zone === 'golden' || this.zone === 'park' || this.zone === 'wood' ? 1.6 : 5));
    const { sun, soft, lamp, fog, scene, at, way } = this;
    // Night falls while the player is under the ground, and the day breaks in the tunnel of containers.
    const { night } = this.port;
    const dawn = KartHarbour.tunnel(this.track);
    const dark = !this.dream && s > this.track.climb[0] && s < dawn[0] + 16 ? 1 : 0;
    night.value = cut ? dark : MathUtils.clamp(night.value + Math.sign(dark - night.value) * dt * 0.9, 0, 1);
    // Down in the mine and at night the karts take the colour of the lamps they pass.
    let level = mood.soft;
    const lamps = this.zone === 'mine' ? this.mine : this.zone === 'harbour' ? this.port.light : null;
    if (lamps) {
      at.setFromMatrixPosition(frame);
      const { sum } = lamps.at(at.x, at.y + 0.8, at.z, false);
      const much = Math.max(sum.x, sum.y, sum.z);
      level += 0.55 * Math.min(2.2, much);
      this.lit.setRGB(sum.x, sum.y, sum.z).multiplyScalar(1 / Math.max(0.01, much)).lerp(this.air.setHex(0xffffff), 0.25);
    }
    soft.intensity += (level - soft.intensity) * k;
    sun.intensity += (mood.sun - sun.intensity) * k;
    lamp.intensity += (mood.lamp - lamp.intensity) * k;
    fog.density += (mood.haze - fog.density) * k;
    fog.color.lerp(this.air.setHex(mood.air), k);
    (scene.background as Color).copy(fog.color).multiplyScalar(0.6);
    const fair = isFair(this.zone);
    const evening = this.zone === 'park' || this.zone === 'arcade' || this.zone === 'sweet' || this.zone === 'golden' || this.zone === 'outside' || this.zone === 'ring' || this.zone === 'wood';
    this.warm += ((evening ? 1 : this.zone === 'hall' || this.zone === 'dusk' || fair ? 0.3 : 0) - this.warm) * k;
    // One picture for the other only while hardly anything mirrors it.
    const wanted = this.zone === 'hall' || this.zone === 'disco' || this.zone === 'mine' ? this.hall : this.room;
    const swap = wanted !== null && scene.environment !== wanted;
    if (swap && (cut || scene.environmentIntensity < 0.24)) scene.environment = wanted;
    scene.environmentIntensity = MathUtils.lerp(scene.environmentIntensity, swap && !cut ? 0.1 : mood.shine, swap && !cut ? 1 - Math.exp(-dt * 7) : k);
    const outside = evening || this.zone === 'dusk' || fair || this.zone === 'harbour' || this.dream;
    // Cool light from the sky, and from below what the setts throw back.
    if (lamps) soft.color.lerp(this.lit, k);
    else soft.color.lerp(this.air.setHex(this.dream ? 0xb9a6ff : this.zone === 'booth' ? 0xffd9b0 : this.zone === 'scooters' ? 0xc4b4ff : this.zone === 'fry' ? 0xffdcae : this.zone === 'fair' ? 0xa9b6ee : evening ? EVENING.sky : 0xe9f0f7), k);
    soft.groundColor.lerp(this.air.setHex(this.dream ? 0x8a62b8 : this.zone === 'comic' || this.zone === 'ink' ? 0xe9dfc8 : this.zone === 'scooters' ? 0x6a3f9a : this.zone === 'booth' ? 0x9c3a2c : this.zone === 'fry' ? 0xa86a34 : this.zone === 'fair' ? 0x8a5a3a : evening ? EVENING.ground : 0x5a5148), k);
    sun.color.lerp(this.air.setHex(this.dream ? 0xffc2dc : this.zone === 'harbour' ? 0x9fb9ff : outside ? EVENING.sun : 0xfff1dc), k);
    way.lerp(outside ? SUN : this.goal.set(0.16, 0.97, 0.2), k).normalize();

    lamp.position.set(0, 0.95, 0.5).applyMatrix4(frame);
    lamp.target.position.set(0, 0.1, 9).applyMatrix4(frame);
    // Whole texels of the shadow map, so its edges do not crawl.
    at.setFromMatrixPosition(frame);
    const grid = 30 / sun.shadow.mapSize.x;
    at.set(Math.round((at.x + Math.sin(course) * 5) / grid) * grid, Math.round(at.y / 0.5) * 0.5, Math.round((at.z + Math.cos(course) * 5) / grid) * grid);
    sun.target.position.copy(at);
    sun.position.copy(at).addScaledVector(way, 20);
  }
}
