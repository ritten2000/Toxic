import { MathUtils, type Matrix4 } from 'three';
import { KartBridge } from './KartBridge.ts';
import { roughness } from './KartRough.ts';

/** The hall: half its length and width, and the height of the roof, metres. */
export const HALL = { x: 61, z: 41, roof: 13 } as const;
/** Sideways grip of the slicks. */
export const GRIP = 2.25;
/** Half the width of the track between the barriers. */
export const HALF_WIDTH = 4.5;
/** Floor of the coal mine, metres. */
export const MINE = -28;

/**
 * Middle of the track in driving order: x, z, height, and how far the road leans, as its rise per metre to the right.
 * Through the hall, over the bridge and through the disco, down the shaft into the mine, up again and out through the
 * roof, and then the long way round outside, up to the foot of the looping.
 */
type Plan = readonly (readonly [number, number, number, number?])[];
/** Middle and radius of the corkscrew, its turns and how much one turn climbs. */
export const TOWER = { x: -46, z: 104, r: 15.5, turns: 3, rise: 5.1 } as const;
/** Middle and radius of the wooden road round the belfry of Bruges, its turns, how much one climbs and where it starts. */
export const BELFRY = { x: 57, z: 160.5, r: 14.6, turns: 1.5, rise: 8, foot: 0.85 } as const;
/** The rolls over the lake, one to each side: where they start and end, the level stretch between them, how high the road lies there, how far their axis is above it, and the share of the length of one over which it builds up. */
export const ROLL = { x: 234, z: -8, end: 126, rest: 16, up: 2.6, r: 5.2, ease: 0.27 } as const;
/** The gallery of Brussels, entered to the west: from and to where it stands, its middle, the stretch that turns round the road, and the axis of that. */
export const ARCADE = { from: -108, to: -237, z: 170, half: 8, wall: 11.2, vault: 5.2, drum: [-120.9, -146.7], axis: 4.6 } as const;
/** In it the road turns over: half way round, on under the roof, and the other half. The same measures as those over the lake. */
export const FLIP = { x: -160, z: ARCADE.z, end: -222, rest: 13, up: 2.3, r: 5.2, ease: 0.27 } as const;
/** The hill of the arts: how high its top is. */
export const MOUNT = { high: 14 } as const;
/** The nine sprouts beyond the gallery, a cube on its point: the middle of the lowest, that the road goes through, how far their middles are apart, their size, and the tunnel. */
export const SPROUTS = { x: -290, z: ARCADE.z, edge: 34, r: 9, up: 7.6, hole: 6.3, floor: 2.9 } as const;
/** The lip of the ramp on the clay: where it is, and how high. */
export const HOOP = { x: -131, z: 297, up: 4.9 } as const;
/** The ride of the fair: where its dive goes down, and the radius of the bend below it. */
export const RIDE = { x: -105, r: 14 } as const;
/** The Flemish fair beyond it: the lanes of the shooting gallery and of the doughnuts, which run along Z, and of the bumper cars, along X; where the doughnuts lie under the road. */
export const FOOR = { x: -207, z: -112, home: -76, shoot: [58, -84], floor: [-170, -20], balls: [-16, 0, 16, 32], sugar: 52 } as const;
/** Half the width of the floor of the bumper cars, and the metres over which the road gets that wide. */
const ARENA = { half: 11, ease: 9 } as const;
/** Half a turn round (x, z) that leans: where it begins, seen from the middle, and how far it goes, degrees; then how high its middle rises and how steep it is there. */
function berm(x: number, z: number, r: number, from: number, turn: number, high: number, lean: number): Plan {
  return [0, 1, 2, 3, 4].map((k) => {
    const a = MathUtils.degToRad(from + (turn * k) / 4);
    const much = [0.3, 0.9, 1, 0.9, 0.3][k]!;
    return [x + Math.cos(a) * r, z + Math.sin(a) * r, high * much, lean * much];
  });
}
const PLAN: Plan = [
  [-30, -31, 0], [-10, -31, 0], [12, -31, 0], [32, -31, 0],
  // Up the ramp round the far end, then over the bridge.
  [47, -27, 0.3], [53, -15, 1.4], [49, -3, 2.7], [37, 1.5, 3.9], [22, 1, 4.6], [3, 0, 4.7],
  // Down the big drop to the left end.
  [-13, -0.5, 4.2], [-28, -1, 1.7], [-41, 0.5, 0.25], [-51, 8, 0], [-52, 20, 0], [-44, 29, 0],
  // The rollers of the disco along the back wall.
  [-31, 32, 0.15], [-23, 32, 1.5], [-15, 32, 0.1], [-7, 32, 1.6], [1, 32, 0.1], [10, 32, 1.7], [19, 32, 0.2], [26, 32, 0],
  // The shaft.
  [34, 32, -1.4], [42, 32, -5.6], [52, 32, -11.8], [64, 32, -19.2], [74, 32, -24.6], [84, 32, -27.5], [96, 32, MINE],
  // Round the mine: west, a loop over the trestle, and to the foot of the climb.
  [111, 31, MINE], [124, 25, MINE], [130, 13, MINE], [125, 0, MINE], [111, -5, -27], [94, -3, -25.4], [77, 5, -27.4], [60, 9, MINE], [44, 4, MINE], [28, -1, -26], [12, 1, -27.7], [-6, 5, MINE], [-22, 5, MINE],
  [-36, 11, MINE], [-40, 23, -27.6], [-31, 34, -25.6], [-14, 38, -23.4], [5, 38.5, -21.8], [18, 38, -21.4], [27, 34, -21.4], [29.5, 28, -21.4], [25, 21.5, -21.4], [13, 19, -21.4], [-6, 19, -21.2], [-24, 20, -21.2], [-41, 19, -21.4], [-58, 16, -23.4], [-70, 6, -26.4], [-73, -6, MINE], [-64, -14.5, MINE], [-50, -15.5, MINE],
  // Sharply up, through the floor of the hall and out through its roof.
  [-32, -15.5, -27.6], [-21, -15.5, -24.4], [-8, -15.5, -17.4], [6, -15.5, -8.8], [20, -15.5, -0.2], [32, -15.5, 7.2], [39, -15.5, 10.9], [45, -15.5, 13.2],
  // Nothing but air, and the landing.
  [52, -15.5, 10.4], [62, -15.5, 8], [72, -15.5, 8], [80, -15.5, 8.6], [95, -15.5, 6.6], [110, -15.5, 4.2], [122, -15.5, 2.6],
  // The leaning bend.
  [135, -15.5, 2, 0.12], [149, -21, 2.2, 0.42], [156, -36, 2.3, 0.42], [149, -51, 2.2, 0.42], [135, -57, 1.8, 0.14],
  // Between the containers, and over one of them.
  [120, -58, 0.5], [105, -61, 0], [91, -67, 0], [77, -62, 0], [63, -69, 0], [51, -78, 0], [50, -92, 0], [60, -103, 0], [75, -104, 0], [89, -97, 0], [103, -104, 0], [118, -106, 0], [134, -103, 0.2], [149, -102, 2.4], [162, -102, 0.3], [178, -104, 0],
  [196, -108, 0], [214, -107, 0], [229, -99, 0], [237, -85, 0], [236, -68, 0], [228, -53, 0], [226, -37, 0],
  // Over the lake on planks: all the way over sideways, a moment level, and over again to the other side.
  [230.5, -27, 0.8], [ROLL.x, -17, 2.2], [ROLL.x, ROLL.z, ROLL.up],
  [ROLL.x, ROLL.end, ROLL.up], [ROLL.x, 134, 2.55],
  // The hills of the wood.
  [237, 144.5, 1.1], [242, 156, 1.9], [241, 167, 0.1], [237, 183, 2.2], [239, 200, 0.1], [241, 217, 0], [239, 233, 2], [230, 248, 0.1], [215, 259, 0], [199, 265, 1.9], [183, 263, 0.1], [167, 266, 2.2], [151, 271, 0.1], [135, 267, 0], [120, 259, 0], [104, 258, 1.9], [88, 264, 0.1], [72, 272, 0], [56, 273, 2.3], [40, 269, 0.1], [24, 262, 0], [8, 261, 1.8], [-8, 259, 0.1], [-23, 250, 0],
  // Over the clay: humps, round a leaning bend of earth, a double hump, round the other way, and off a ramp through the wheel of the giant bicycle.
  [-38, 242, 0], [-50, 244.5, 0], [-60, 245, 0.1], [-67, 245, 1.05], [-74, 245, 0.1], [-81, 245, 1.15], [-88, 245, 0.1], [-95, 245, 1.15], [-102, 245, 0.1], [-110, 245, 0.25, 0.12],
  ...berm(-118, 258, 13, -90, -180, 2.7, 0.55),
  [-110.5, 271, 0.15, 0.08], [-104, 271, 1], [-97, 271, 0.1], [-89, 271, 0.25, -0.1],
  ...berm(-82, 284, 13, -90, 180, 2.7, -0.55),
  [-91, 297, 0.2, -0.1], [-103, 297, 0], [-112, 297, 0.05], [HOOP.x + 14, HOOP.z, 0.6], [HOOP.x + 7, HOOP.z, 2.5], [HOOP.x, HOOP.z, HOOP.up], [HOOP.x - 7, HOOP.z, 2], [HOOP.x - 15, HOOP.z, 1.4], [HOOP.x - 24, HOOP.z, 2], [HOOP.x - 36, HOOP.z, 1], [HOOP.x - 46, HOOP.z, 0.1], [-187, 297, 0.2, -0.08],
  // Round the far end, and back in a string of leaning bends.
  ...berm(-198, 277, 20, 90, 180, 2.6, -0.42),
  [-188, 255.5, 1.5, -0.3], [-179, 249.5, 1.9, -0.38], [-173.5, 240.5, 1.5, 0], [-167.5, 231, 1.9, 0.38], [-158, 225, 1.5, 0.3], [-147, 223, 0.15, 0.06], [-139.5, 222.5, 1.2], [-132, 222, 0.1], [-122, 219.5, 1, -0.24], [-112, 213.5, 1.1, 0], [-101.5, 210, 1.4, 0.3], [-91, 213, 1.3, 0.22], [-81, 217, 1.3, -0.2], [-70, 215, 1.3, -0.2], [-59, 212, 0.9, 0.1], [-48, 214.5, 1, 0.3], [-37, 223, 1, 0.3], [-26, 232, 0.4, 0.05], [-13, 236.5, 0],
  // Through the comic book: along three lines of it, as one reads, with a leaning bend at the end of the first two.
  [1, 238, 0], [14, 240, 0], [28, 237, 0.1], [40, 236.5, 1.2], [52, 238, 0.1], [66, 241, 0], [80, 238, 1.4], [94, 236.5, 0.1], [108, 239, 0], [124, 239, 0.3, 0.08],
  ...berm(140, 226, 12, 90, -180, 2.5, 0.55),
  [124, 213, 0.3, 0.08], [111, 214.5, 0.1], [102, 215.3, 1.1], [93, 214.5, 0.1], [84, 213, 1.1], [75, 212, 0.1], [62, 214, 0], [48, 215.5, 1.5], [34, 213.5, 0], [22, 213, 0.3, -0.08],
  ...berm(6, 202, 12, 90, 180, 2.5, -0.55),
  [20, 190, 0.3, -0.08], [33, 192, 0], [45, 195, 1.2], [56, 193, 0.1], [67, 191, 1.2], [78, 191, 0.1], [92, 194, 0], [106, 192, 1.6], [120, 189, 0], [134, 186, 1.5], [148, 183, 0.4], [161, 184, 0.2],
  // Up and round over the hill, and straight down to the gate of Bruges.
  [177, 188, 2.6], [193, 191, 5.2], [208, 189, 7.4], [219, 179, 8.8], [222, 165, 9], [217, 152, 8.4], [206, 144.5, 7], [193, 142, 4.7], [181, 141.2, 2.2], [171, 141, 0.5],
  // Through Bruges: round its belfry on a wooden road, down over the roofs, over the canal and over a roof.
  [162, 141, 0], [152, 141, 0], [141, 141.5, 0], [130, 142.8, 0], [118, 144.2, 0], [105, 145.3, 0], [92, 145.8, 0], [80, 145.9, 0], [68, 145.9, 0.1],
  ...Array.from({ length: BELFRY.turns * 8 + 1 }, (_, k): readonly [number, number, number, number] => {
    const a = (k / 8) * Math.PI * 2;
    return [BELFRY.x - Math.sin(a) * BELFRY.r, BELFRY.z - Math.cos(a) * BELFRY.r, BELFRY.foot + (k / 8) * BELFRY.rise, 0.14];
  }),
  [70, 175.3, 13.1], [84, 175.3, 12.6], [97, 175.2, 13.1], [110, 175, 13.1], [123, 172.5, 13], [133, 165, 12.6], [137.5, 154, 10], [137.8, 143, 6], [136.5, 131, 3], [136, 120, 1.5], [133.5, 110, 0.6], [126, 103.8, 0], [115, 103, 0], [105.5, 111, 1], [100.5, 122, 1], [94, 131.5, 0], [86, 134.8, 0], [78, 135, 1.9], [69.5, 135, 0.1],
  // Round the market square of Brussels.
  [57, 133, 0], [48, 124, 0], [42, 113, 0], [31, 104.5, 0], [16, 103, 0], [5, 106.5, 0], [-0.5, 116, 0], [-2.2, 128, 0], [-3.8, 140, 0], [-7, 151.5, 0], [-16, 159, 0],
  // The avenue behind it, straight on to the gallery.
  [-28, 165, 0], [-42, 169, 0], [-56, ARCADE.z, 0], [-72, ARCADE.z, 0], [-88, ARCADE.z, 0], [-104, ARCADE.z, 0],
  // Through the gallery, and once over in it.
  [-120, ARCADE.z, 0], [-134, ARCADE.z, 0], [-145, ARCADE.z, 0.1], [-151.5, ARCADE.z, 1.4], [-156, ARCADE.z, 2.2], [FLIP.x, FLIP.z, FLIP.up],
  [FLIP.end, FLIP.z, FLIP.up], [-226, ARCADE.z, 2.2], [-230.5, ARCADE.z, 1.4], [-237, ARCADE.z, 0.1], [-250, ARCADE.z, 0], [-265, ARCADE.z, 0],
  // Through the lowest of the sprouts.
  [-278, SPROUTS.z, 0], [SPROUTS.x, SPROUTS.z, 0], [-302, SPROUTS.z, 0], [-314, SPROUTS.z, 0],
  // Up the hill of the arts, and the long way down through its gardens to the painting.
  [-328, 169.5, 0.4], [-341, 165.5, 2.2], [-350, 155.5, 5], [-351.5, 143, 8], [-345, 131.5, 10.9], [-334, 124.5, 13.1], [-321, 121.5, MOUNT.high], [-309, 121, 13.6], [-295, 121, 11.6], [-279, 121, 9], [-263, 121, 6.4], [-248, 121, 3.9], [-236, 121, 1.9], [-224, 121, 0.4], [-212, 120.8, 0],
  // Through the fair, which is a roller coaster: up the lift, over the top, down the dive and round its leaning bend.
  [-201, 121, 0.1], [-191, 123, 1.2], [-180, 125.5, 4.3], [-168, 127, 8.4], [-156, 127.5, 12.5], [-145, 127.5, 15.8], [-134, 127, 17.7], [-122, 124.5, 18.3, 0.12], [-111.5, 117.5, 18.3, 0.2], [RIDE.x, 107.5, 17, 0.08],
  [RIDE.x, 98, 12.4], [RIDE.x, 88, 6], [RIDE.x, 78, 1.5], [RIDE.x, 69, 0.2, 0.08],
  ...berm(RIDE.x - RIDE.r, 58, RIDE.r, 0, -180, 3, 0.56),
  // Under the horses, and out below the top of the dive.
  [RIDE.x - RIDE.r * 2, 68, 0.1, 0.04], [RIDE.x - RIDE.r * 2, 80, 0], [RIDE.x - RIDE.r * 2, 92, 0], [-136, 101.5, 0], [-144, 107.5, 0], [-155, 109, 0.1], [-166, 108, 1.3], [-176, 106, 0.1],
  // The Flemish fair: through the shooting gallery, over the floor of the bumper cars, and across the doughnuts.
  [-187, 102, 0], [-197, 94.5, 0], [-204, 84, 0], [FOOR.x, 72, 0], [FOOR.x, 56, 0], [FOOR.x, 36, 0], [FOOR.x, 14, 0], [FOOR.x, -8, 0], [FOOR.x, -30, 0], [FOOR.x, -52, 0], [FOOR.x, -72, 0], [FOOR.x, -88, 0], [-204.5, -100, 0], [-197, -108.5, 0], [-184, FOOR.z, 0],
  ...Array.from({ length: 9 }, (_, k): Plan[number] => [-170 + k * 18.75, FOOR.z, 0]),
  // Back along the other side of it, in the company of those who would not stay on their floor.
  [-8, -109.5, 0], [0.5, -101.5, 0], [1.5, -91, 0], [-6, -81, 0], [-20, -77, 0], [-38, -76.5, 0], [-54, -74.5, 0], [-67, -67, 0], [-74.5, -54.5, 0], [FOOR.home, -42, 0], [FOOR.home, -32, 0], [FOOR.home, -24, 0],
  ...FOOR.balls.flatMap((z): Plan => [[FOOR.home, z - 4.2, 1], [FOOR.home, z, 2], [FOOR.home, z + 4.2, 1], [FOOR.home, z + 8, 0]]),
  [FOOR.home, 54, 0], [-74, 66, 0], [-69, 77, 0], [-60, 85.5, 0],
  // Up the corkscrew and down the slide.
  ...Array.from({ length: TOWER.turns * 8 + 1 }, (_, k): readonly [number, number, number, number] => {
    const a = (k / 8) * Math.PI * 2;
    return [TOWER.x + Math.sin(a) * TOWER.r, TOWER.z - Math.cos(a) * TOWER.r, 0.25 + (k / 8) * TOWER.rise, -0.16];
  }),
  [-32, 87, 15.4], [-18, 84, 12.8], [-2, 82, 7.4], [13, 80, 2.5], [26, 78.5, 0.1],
  // Waffletown: uphill through a leaning bend, level through the iron, and down again.
  [39, 78, 0.1], [52, 74, 0.8, 0.13], [61, 64, 1.3, 0.09], [70, 54, 2.1], [83, 50, 2.2], [96, 54, 2.1], [104, 65, 1.3, 0.09], [112, 77, 0.8, 0.13], [123, 85, 0.3, 0.04], [135, 87, 0], [150, 88.2, 0], [165, 88, 0.5, 0.08], [178, 84, 1.2, 0.2], [185.5, 74, 1.5, 0.26], [182.5, 63, 1.2, 0.2], [171, 58, 0.5, 0.08], [157, 60, 0], [143, 63.5, 0],
  // In the other world: round and up, over the town that is no longer there, and down through a wide leaning bend to the looping.
  [131, 62, 0.4, -0.08], [121, 57, 1.4, -0.26], [117.5, 49, 2.4, -0.32], [122.5, 41.5, 3.6, -0.26], [134, 39.8, 4.7, -0.08], [150, 43, 5.7], [167, 49.5, 6.6, 0.04], [181, 50, 6.4, 0.24], [188, 41, 5.2, 0.4], [183, 32, 3.6, 0.36], [171, 29.6, 1.9, 0.16], [158, 31, 0.6], [147, 31, 0.1], [138, 31, 0], [130, 31, 0],
];

/** From the way out of the looping: in by the door and back to the start. The first point is where the looping ends. */
const HOME: Plan = [
  [NaN, 18.5, 0], [100, 18.5, 0], [88, 18.5, 0], [74, 18.5, 0], [61, 18.5, 0], [48, 18, 0],
  // Inside again: a jump, and down under the bridge.
  [42, 17, 0.1], [34, 16, 1.5], [25, 16, 0.2], [13, 16, 0], [4.5, 12, 0], [1, 3, 0], [0, -7, 0],
  // Through the bubble tunnel and back.
  [-6, -14.5, 0], [-17, -16, 0], [-31, -15, 0], [-43, -14, 0], [-50.5, -16.5, 0], [-53, -23, 0], [-50, -29, 0], [-41, -31.3, 0],
];

const STEP = 0.5;

/** Sharpest curve of the looping, 1/m, the share of its length over which that builds up, and how far the way out lies to the right of the way in. */
const LOOP = { curve: 1 / 8.6, ease: 0.27, aside: PLAN[PLAN.length - 1]![1] - HOME[0]![1] } as const;

/** The looping seen from the side, for equal steps along it: ahead, up, to the right, how far the road is turned upwards and how far aside. */
function looping(): { readonly length: number; readonly at: readonly (readonly [number, number, number, number, number])[] } {
  const length = (Math.PI * 2) / (LOOP.curve * (1 - LOOP.ease));
  const n = 800;
  const at: [number, number, number, number, number][] = [];
  let [ahead, up, pitch] = [0, 0, 0];
  for (let i = 0; i <= n; i++) {
    const t = i / n;
    const aside = Math.asin((LOOP.aside * 6 * t * (1 - t)) / length);
    at.push([ahead, up, LOOP.aside * t * t * (3 - 2 * t), pitch, aside]);
    const h = length / n;
    const middle = Math.min(1, Math.min(t + 0.5 / n, 1 - t - 0.5 / n) / LOOP.ease);
    const next = pitch + LOOP.curve * middle * h;
    ahead += Math.cos((pitch + next) / 2) * Math.cos(aside) * h;
    up += Math.sin((pitch + next) / 2) * Math.cos(aside) * h;
    pitch = next;
  }
  return { length, at };
}

/**
 * The rolls, for equal steps ahead: metres along the road, ahead, up, to the right, how far the road is turned upwards, how
 * far it runs aside and how far it leans. The road goes round a level axis above it, with the karts on the inside: `first`
 * radians, a rest, and `then` radians.
 */
function rolling({ r, ease, rest }: { readonly r: number; readonly ease: number; readonly rest: number }, whole: number, first: number, then: number): readonly (readonly number[])[] {
  const long = (whole - rest) / 2;
  const n = 1280;
  const h = whole / n;
  const most = 1 / (long * (1 - ease));
  const at: number[][] = [];
  let [along, turn, lean] = [0, 0, 0];
  /** How fast the road turns, `x` metres ahead. */
  const rateAt = (x: number): number => {
    const near = Math.min(x, whole - x) / long;
    return near >= 1 ? 0 : (x < whole / 2 ? first : then) * most * Math.min(1, Math.min(near, 1 - near) / ease);
  };
  for (let i = 0; i <= n; i++) {
    const rate = rateAt(i * h);
    const [c, s] = [Math.cos(turn), Math.sin(turn)];
    const long_ = Math.hypot(1, r * rate);
    const aside = Math.asin((r * rate * c) / long_);
    const pitch = Math.atan2(r * rate * s, 1);
    const want = Math.atan2(Math.cos(aside) * s + Math.sin(aside) * Math.sin(pitch) * c, Math.cos(pitch) * c);
    lean += Math.atan2(Math.sin(want - lean), Math.cos(want - lean));
    at.push([along, i * h, r * (1 - c), r * s, pitch, aside, lean]);
    const next = rateAt((i + 0.5) * h);
    turn += next * h;
    along += Math.hypot(1, r * next) * h;
  }
  return at;
}

export interface KartSpot {
  x: number;
  y: number;
  z: number;
  /** Unit vector along the track, flat. */
  tx: number;
  tz: number;
  /** Rise per metre. */
  slope: number;
  /** Rise per metre to the right. */
  bank: number;
  /** Bend of the road, 1/m, positive to the right. */
  bend: number;
  /** Distance of the line to follow from the middle, positive to the right. */
  line: number;
}

/** Where a kart is: metres from the start and metres right of the middle. */
export interface KartPlace {
  s: number;
  lat: number;
}

const at3 = (p0: number, p1: number, p2: number, p3: number, t: number): number =>
  0.5 * (2 * p1 + (p2 - p0) * t + (2 * p0 - 5 * p1 + 4 * p2 - p3) * t * t + (3 * p1 - p0 - 3 * p2 + p3) * t * t * t);

/** The circuit as evenly spaced samples. Right of the middle is (-tz, tx), as on the big circuit. */
export class KartTrack {
  readonly count: number;
  readonly spacing: number;
  readonly length: number;
  readonly px: Float32Array;
  readonly py: Float32Array;
  readonly pz: Float32Array;
  readonly tx: Float32Array;
  readonly tz: Float32Array;
  readonly slope: Float32Array;
  readonly bank: Float32Array;
  readonly bend: Float32Array;
  readonly line: Float32Array;
  /** In the looping and the roll: how far the road is turned upwards, how far it runs aside and how far it leans, radians. Elsewhere 0. */
  readonly pitch: Float32Array;
  readonly aside: Float32Array;
  readonly lean: Float32Array;
  /** Speed that the grip allows along the line, m/s, for a driver who uses all of it. */
  readonly pace: Float32Array;
  /** The stretch under the arches of the tunnel. */
  readonly tunnel: readonly [number, number];
  readonly disco: readonly [number, number];
  /** From the mouth in the floor of the hall to the bottom, and from there up to the floor of the hall again. */
  readonly shaft: readonly [number, number];
  readonly climb: readonly [number, number];
  /** Without road: from the lip under the roof to the landing. */
  readonly air: readonly [number, number];
  /** The part of the jump where nothing is built; what lies after it is the ramp to land on. */
  readonly gap: readonly [number, number];
  /**
   * The looping. There the way along the track is measured along the road itself and `tx`, `tz` keep the direction in which
   * it was entered; `frame` tells how the road really lies.
   */
  readonly loop: readonly [number, number];
  /** The rolls over the lake with the level stretch between them; they are measured in the same way. */
  readonly roll: readonly [number, number];
  readonly calm: readonly [number, number];
  /** The road turning over in the gallery, and the stretch of it that lies upside down. */
  readonly flip: readonly [number, number];
  readonly over: readonly [number, number];
  /** What the track passes outside, in driving order. */
  readonly yard: readonly [number, number];
  /** In the port: the gate of containers, the drawbridge, the timber ramp over the stack, and the middle of the crane. */
  readonly gate: number;
  readonly bridge: KartBridge;
  readonly stack: readonly [number, number];
  readonly crane: number;
  /** The arch before the tunnel of containers. */
  readonly arch: number;
  /** The city gate of Bruges, the wooden road up round its belfry, and from there down over the roofs. */
  readonly port: number;
  readonly belfry: readonly [number, number];
  readonly drop: readonly [number, number];
  /** Where curtains of lace hang over the road. */
  readonly lace: readonly number[];
  /** All curtains: those of the wooden road and the one in the painting. */
  readonly curtains: readonly number[];
  /** The painting at the end of Brussels that one drives through. */
  readonly portal: number;
  /** The gallery of Brussels, the part of it that turns round the road, and the tunnel through the lowest sprout. */
  readonly arcade: readonly [number, number];
  readonly drum: readonly [number, number];
  readonly sprouts: readonly [number, number];
  /** The hill of the arts from foot to foot, and the top of its road. */
  readonly mount: readonly [number, number];
  readonly summit: number;
  readonly lake: readonly [number, number];
  readonly wood: readonly [number, number];
  /** Humps and leaning bends of earth, and the lip of the ramp there. */
  readonly clay: readonly [number, number];
  readonly hoop: number;
  /** The comic book that one drives through. */
  readonly comic: readonly [number, number];
  /** Where its white pages change into the black one, and that into the coloured one: each time just after the leaning bend. */
  readonly pages: readonly [number, number];
  readonly town: readonly [number, number];
  /** Part of the town: round the market square of Brussels. */
  readonly square: readonly [number, number];
  /** The street of Bruges where it is night, in the middle of the day. */
  readonly dusk: readonly [number, number];
  /** The ridge of the roof that the road goes over, the chip stand, the painting on the road and the fountain. */
  readonly roof: number;
  readonly frites: number;
  readonly canvas: number;
  readonly pis: number;
  readonly fair: readonly [number, number];
  /** The Flemish fair: the shooting gallery, the floor of the bumper cars, the doughnuts, and the cloud of sugar at the end. */
  readonly shoot: readonly [number, number];
  readonly floor: readonly [number, number];
  readonly balls: readonly [number, number];
  readonly sugar: number;
  /** Parts of it: the lift, the dive, the leaning bend below it, and the middle of the merry-go-round. */
  readonly lift: readonly [number, number];
  readonly dive: readonly [number, number];
  readonly swing: readonly [number, number];
  readonly merry: number;
  readonly tower: readonly [number, number];
  readonly waffles: readonly [number, number];
  /** The square before the gate of Waffletown, that the road comes down to. */
  readonly court: readonly [number, number];
  /** Part of it: the middle of the waffle iron. */
  readonly iron: number;
  /** Part of it: the child that has the road for lunch. */
  readonly kid: number;
  /** The back of its throat: there another world begins, up to the door of the hall. */
  readonly throat: number;
  /** Pools of caramel that push: way along the track, metres beside the middle. */
  readonly syrup: readonly (readonly [number, number])[];
  /** Plates that push: way along the track, metres beside the middle. */
  readonly plates: readonly (readonly [number, number])[];
  /** Where the track comes back through the door. */
  readonly door: number;

  constructor() {
    const ring = looping();
    const [mount, exit] = [PLAN[PLAN.length - 1]!, ring.at[ring.at.length - 1]!];
    const home = HOME.map((p, i): Plan[number] => (i === 0 ? [mount[0] - exit[0], p[1], p[2]] : p));
    const plan = [...PLAN, ...home];
    const n = plan.length;
    const gate = PLAN.length - 1;
    const fine: number[][] = [];
    // Metres along the track; flat, except in the looping.
    const along = [0];
    const add = (p: number[], step?: number): void => {
      const last = fine[fine.length - 1];
      if (last) along.push(along[along.length - 1]! + (step ?? Math.hypot(p[0]! - last[0]!, p[1]! - last[1]!)));
      fine.push(p);
    };
    let entry = 0;
    // Over the lake it is entered towards +Z, so the right is towards smaller x; in the gallery towards -X, with the right towards smaller z.
    const rolls = [
      { at: rolling(ROLL, ROLL.end - ROLL.z, Math.PI * 2, -Math.PI * 2), start: PLAN.findIndex(([x, z]) => x === ROLL.x && z === ROLL.z), lie: (ahead: number, right: number, up: number) => [ROLL.x - right, ROLL.z + ahead, ROLL.up + up], from: 0 },
      { at: rolling(FLIP, FLIP.x - FLIP.end, Math.PI, Math.PI), start: PLAN.findIndex(([x, z]) => x === FLIP.x && z === FLIP.z), lie: (ahead: number, right: number, up: number) => [FLIP.x - ahead, FLIP.z - right, FLIP.up + up], from: 0 },
    ];
    for (let i = 0; i < n; i++) {
      if (i === gate) {
        // It is entered to the west, so the right is towards smaller z.
        ring.at.forEach(([ahead, up, right, pitch, aside], k) => {
          if (k === 0) entry = along[along.length - 1]! + Math.hypot(mount[0] - fine[fine.length - 1]![0]!, mount[1] - fine[fine.length - 1]![1]!);
          if (k < ring.at.length - 1) add([mount[0] - ahead, mount[1] - right, up, 0, pitch, aside, 0], k === 0 ? undefined : ring.length / (ring.at.length - 1));
        });
        // The first point of the way home closes it.
        along.push(along[along.length - 1]! + ring.length / (ring.at.length - 1));
        fine.push([home[0]![0], home[0]![1], 0, 0, 0, 0, 0]);
        continue;
      }
      const roll = rolls.find(({ start }) => start === i);
      if (roll) {
        // The next point of the plan closes it.
        roll.at.forEach(([far, ahead, up, right, pitch, aside, lean], k) => {
          if (k === roll.at.length - 1) return;
          add([...roll.lie(ahead!, right!, up!), 0, pitch!, aside!, lean!], k === 0 ? undefined : far! - roll.at[k - 1]![0]!);
          if (k === 0) roll.from = along[along.length - 1]!;
        });
        continue;
      }
      const [b, c] = [plan[i]!, plan[(i + 1) % n]!];
      const beyond = (p: Plan[number], q: Plan[number]): Plan[number] => [2 * p[0] - q[0], 2 * p[1] - q[1], p[2]];
      const a = i === gate + 1 || rolls.some(({ start }) => i === start + 1) ? beyond(b, c) : plan[(i + n - 1) % n]!;
      const d = i === gate - 1 || rolls.some(({ start }) => i === start - 1) ? beyond(c, b) : plan[(i + 2) % n]!;
      for (let k = i === gate + 1 ? 1 : 0; k < 40; k++) {
        const t = k / 40;
        const flat = b[2] >= 0 && c[2] >= 0;
        add([at3(a[0], b[0], c[0], d[0], t), at3(a[1], b[1], c[1], d[1], t), Math.max(flat ? 0 : MINE, at3(a[2], b[2], c[2], d[2], t)), MathUtils.lerp(b[3] ?? 0, c[3] ?? 0, t), 0, 0, 0]);
      }
    }
    add(fine[0]!);
    this.length = along[along.length - 1]!;
    this.loop = [entry, entry + ring.length];
    const [lake, hall] = rolls.map(({ at, from }): [number, number] => [from, from + at[at.length - 1]![0]!]) as [[number, number], [number, number]];
    /** The stretch between the two halves, where the road does not turn. */
    const still = ([a, b]: readonly [number, number], rest: number): [number, number] => [(a + b - rest) / 2, (a + b + rest) / 2];
    [this.roll, this.flip] = [lake, hall];
    [this.calm, this.over] = [still(lake, ROLL.rest), still(hall, FLIP.rest)];
    this.count = Math.round(this.length / STEP);
    this.spacing = this.length / this.count;
    const make = (): Float32Array => new Float32Array(this.count);
    [this.px, this.py, this.pz, this.tx, this.tz, this.slope, this.bank, this.bend, this.line, this.pace, this.pitch, this.aside, this.lean] = Array.from({ length: 13 }, make) as [Float32Array, Float32Array, Float32Array, Float32Array, Float32Array, Float32Array, Float32Array, Float32Array, Float32Array, Float32Array, Float32Array, Float32Array, Float32Array];
    for (let i = 0, k = 0; i < this.count; i++) {
      const s = i * this.spacing;
      while (along[k + 1]! < s) k++;
      const t = (s - along[k]!) / (along[k + 1]! - along[k]!);
      const [from, to] = [fine[k]!, fine[k + 1]!];
      [this.px, this.pz, this.py, this.bank, this.pitch, this.aside, this.lean].forEach((values, v) => (values[i] = MathUtils.lerp(from[v]!, to[v]!, t)));
      // At its end the road has turned all the way round, which is the same as not at all.
      if (from[4]! > 6 && to[4] === 0) this.pitch[i] = from[4]!;
      if (from[6]! > 6 && to[6] === 0) this.lean[i] = from[6]!;
    }
    // Round off what is left of the corners between the points of the plan.
    for (const values of [this.px, this.pz, this.py]) this.smooth(values, 5, 3);
    this.smooth(this.bank, 9, 3);
    // A leaning road on the clay and in the fair never digs its low side into the ground.
    for (let i = 0; i < this.count; i++) if (((this.px[i]! < -48 && this.pz[i]! > 196) || (this.px[i]! > -60 && this.px[i]! < 156 && this.pz[i]! > 186 && this.pz[i]! < 242) || (this.px[i]! < -96 && this.px[i]! > -206 && this.pz[i]! > 40 && this.pz[i]! < 130))) this.py[i] = Math.max(this.py[i]!, Math.abs(this.bank[i]!) * (HALF_WIDTH + 0.4) + 0.03);
    for (let i = 0; i < this.count; i++) {
      if (this.looped(i)) {
        // Those over the lake go to +Z, the other one and the looping to -X.
        if (this.within(this.roll, i * this.spacing)) this.tz[i] = 1;
        else this.tx[i] = -1;
        continue;
      }
      const a = this.wrapIndex(i - 1);
      const b = this.wrapIndex(i + 1);
      const dx = this.px[b]! - this.px[a]!;
      const dz = this.pz[b]! - this.pz[a]!;
      const d = Math.hypot(dx, dz);
      this.tx[i] = dx / d;
      this.tz[i] = dz / d;
      this.slope[i] = (this.py[b]! - this.py[a]!) / d;
    }
    for (let i = 0; i < this.count; i++) {
      const [a, b] = [this.wrapIndex(i - 4), this.wrapIndex(i + 4)];
      this.bend[i] = (this.tx[a]! * this.tz[b]! - this.tz[a]! * this.tx[b]!) / (8 * this.spacing);
    }
    this.smooth(this.bend, 4, 2);
    const first = (from: number, is: (i: number) => boolean): number => {
      let i = from;
      while (!is(i)) i++;
      return i;
    };
    const { px, py, slope, spacing } = this;
    const mouth = first(0, (i) => py[i]! < -0.25);
    const bottom = first(mouth, (i) => py[i]! < MINE + 0.4);
    const top = first(bottom, (i) => py[i]! > 0);
    let foot = top;
    while (py[foot]! > MINE + 0.4) foot--;
    // The lip is where the ramp starts to round off.
    const lip = first(first(top, (i) => py[i]! > 11), (i) => slope[i]! < 0.36);
    const landing = first(lip, (i) => px[i]! > 80);
    this.shaft = [mouth * spacing, bottom * spacing];
    this.climb = [foot * spacing, top * spacing];
    this.air = [lip * spacing, landing * spacing];
    this.gap = [lip * spacing, first(lip, (i) => px[i]! > 68) * spacing];
    this.plates = [[this.climb[0] + 15, -2.2], [this.climb[0] + 33, 2.2], [this.climb[1] + 1, 0], [this.loop[0] - 26, 0], [this.loop[0] - 8, 0]];
    this.door = first(Math.ceil(this.loop[1] / spacing), (i) => px[i]! < HALL.x) * spacing;
    const spot = (x: number, z: number): number => this.nearest(x, z);
    this.yard = [spot(120, -58), spot(228, -53)];
    this.gate = spot(89, -66);
    this.bridge = new KartBridge(spot(107.4, -105));
    this.stack = [spot(131, -103.6), spot(164.5, -102.2)];
    this.crane = spot(187.5, -106.4);
    this.arch = this.yard[1] - 31;
    this.lake = [spot(230.5, -27), spot(234, 135)];
    this.wood = [spot(236, 141), spot(-41, 243)];
    this.clay = [this.wood[1], spot(-46, 193)];
    this.hoop = this.nearest(HOOP.x, HOOP.z, HOOP.up);
    this.comic = [spot(-4, 237.6), this.nearest(165, 184.6, 0.8)];
    this.pages = [spot(122, 213), spot(24, 190)];
    this.town = [spot(163, 141), spot(-212, 120.8)];
    this.port = this.town[0] - 6;
    this.belfry = [spot(BELFRY.x + 14, BELFRY.z - BELFRY.r), this.nearest(BELFRY.x, BELFRY.z + BELFRY.r, BELFRY.foot + BELFRY.turns * BELFRY.rise)];
    this.drop = [this.belfry[1], spot(130, 106.5)];
    this.lace = [22, 46, 75, 91, 105, 119].map((far) => this.belfry[1] + far);
    this.square = [spot(62, 134.6), spot(-6, 149)];
    this.dusk = [spot(130, 106.5), spot(107.5, 109)];
    this.roof = this.nearest(78, 135, 1.9);
    this.frites = spot(121, 102.7);
    this.canvas = spot(19, 103.8);
    this.pis = spot(-3.4, 137);
    this.portal = this.town[1] - 1.5;
    this.curtains = [...this.lace, this.portal - 0.6];
    this.arcade = [spot(ARCADE.from, ARCADE.z), spot(ARCADE.to, ARCADE.z)];
    this.drum = [spot(ARCADE.drum[0], ARCADE.z), spot(ARCADE.drum[1], ARCADE.z)];
    this.sprouts = [spot(SPROUTS.x + SPROUTS.r + 1.4, SPROUTS.z), spot(SPROUTS.x - SPROUTS.r - 1.4, SPROUTS.z)];
    this.mount = [spot(-322, 170), spot(-227, 121)];
    this.summit = spot(-321, 121.5);
    this.fair = [this.portal + 3, spot(-187, 102)];
    this.shoot = [spot(FOOR.x, FOOR.shoot[0]), spot(FOOR.x, FOOR.shoot[1])];
    this.floor = [spot(FOOR.floor[0], FOOR.z), spot(FOOR.floor[1], FOOR.z)];
    this.balls = [spot(FOOR.home, -24), spot(FOOR.home, 41)];
    this.sugar = spot(FOOR.home, FOOR.sugar);
    this.lift = [spot(-196, 122), this.nearest(-134, 127, 17.7)];
    this.dive = [this.nearest(RIDE.x, 107.5, 17), spot(RIDE.x, 69)];
    this.swing = [this.dive[1], spot(RIDE.x - RIDE.r * 2, 68)];
    this.merry = spot(RIDE.x - RIDE.r * 2, 80);
    this.tower = [spot(-60, 85.5), spot(26, 78.5)];
    this.waffles = [spot(32, 78.5), spot(142, 63.8)];
    this.court = [spot(-14, 83.5), this.waffles[0]];
    this.iron = spot(83, 50);
    this.kid = this.waffles[1] - 5;
    this.throat = this.kid + 0.8;
    this.syrup = [[this.iron - 17, 0.6], [this.waffles[1] - 17, -1]];
    this.findLine();
    this.findPace();
    this.tunnel = [this.nearest(-13, -16), this.nearest(-39, -14.8)];
    this.disco = [this.nearest(-35, 31.5), this.nearest(24, 32)];
  }

  wrap(s: number): number {
    const r = s % this.length;
    return r < 0 ? r + this.length : r;
  }

  private wrapIndex(i: number): number {
    return ((i % this.count) + this.count) % this.count;
  }

  private smooth(values: Float32Array, reach: number, times: number): void {
    for (let pass = 0; pass < times; pass++) {
      const from = values.slice();
      for (let i = 0; i < this.count; i++) {
        // The looping and the roll are right as they are.
        if (this.looped(i)) continue;
        let sum = 0;
        for (let k = -reach; k <= reach; k++) {
          const at = this.wrapIndex(i + k);
          // The road runs straight into them: a sample in there is replaced by the mirror image of the one on this side.
          sum += this.looped(at) ? 2 * from[i]! - from[this.wrapIndex(i - k)]! : from[at]!;
        }
        values[i] = sum / (reach * 2 + 1);
      }
    }
  }

  looped(i: number): boolean {
    const s = i * this.spacing;
    return (s >= this.loop[0] && s <= this.loop[1]) || (s >= this.roll[0] && s <= this.roll[1]) || (s >= this.flip[0] && s <= this.flip[1]);
  }

  /** Does the road carry the karts round here, in the looping or the rolls? `before` and `after` move the ends, metres. */
  round(s: number, before = 0, after = 0): boolean {
    return this.within([this.loop[0] + before, this.loop[1] + after], s) || this.within([this.roll[0] + before, this.roll[1] + after], s) || this.within([this.flip[0] + before, this.flip[1] + after], s);
  }

  /** Half the width between the barriers: everywhere the same, but the floor of the bumper cars is a hall full of room. */
  half(s: number): number {
    if (!this.within(this.floor, s)) return HALF_WIDTH;
    const t = Math.min(1, Math.min(s - this.floor[0], this.floor[1] - s) / ARENA.ease);
    return HALF_WIDTH + (ARENA.half - HALF_WIDTH) * t * t * (3 - 2 * t);
  }

  /** Is this place between two others, in driving order? */
  within([from, to]: readonly [number, number], s: number): boolean {
    return this.wrap(s - from) < this.wrap(to - from);
  }

  /** Way along the track of the spot nearest to a point, on the ground when no height is given. */
  nearest(x: number, z: number, y = 0): number {
    let best = 0;
    let least = Infinity;
    for (let i = 0; i < this.count; i++) {
      const d = (this.px[i]! - x) ** 2 + (this.pz[i]! - z) ** 2 + (this.py[i]! - y) ** 2;
      if (d < least) [least, best] = [d, i];
    }
    return best * this.spacing;
  }

  /** Pulls a string through the track: every point moves to where the path bends least. */
  private findLine(): void {
    const { count: n, line } = this;
    const room = HALF_WIDTH - 1.05;
    const h = 8;
    for (let pass = 0; pass < 900; pass++) {
      for (let i = pass % 2; i < n; i += 2) {
        if (this.looped(i)) continue;
        const a = this.wrapIndex(i - h);
        const b = this.wrapIndex(i + h);
        const x = (this.px[a]! - this.tz[a]! * line[a]! + this.px[b]! - this.tz[b]! * line[b]!) / 2 - this.px[i]!;
        const z = (this.pz[a]! + this.tx[a]! * line[a]! + this.pz[b]! + this.tx[b]! * line[b]!) / 2 - this.pz[i]!;
        const want = -x * this.tz[i]! + z * this.tx[i]!;
        line[i] = MathUtils.clamp(line[i]! + (want - line[i]!) * 0.6, -room, room);
      }
    }
    this.smooth(line, 4, 2);
  }

  /** The speed a corner allows, then backwards through the braking. */
  private findPace(): void {
    const { count: n, pace, line } = this;
    const x = (i: number): number => this.px[this.wrapIndex(i)]! - this.tz[this.wrapIndex(i)]! * line[this.wrapIndex(i)]!;
    const z = (i: number): number => this.pz[this.wrapIndex(i)]! + this.tx[this.wrapIndex(i)]! * line[this.wrapIndex(i)]!;
    const h = 5;
    for (let i = 0; i < n; i++) {
      pace[i] = 34;
      if (this.looped(i)) continue;
      const [ax, az, bx, bz] = [x(i) - x(i - h), z(i) - z(i - h), x(i + h) - x(i), z(i + h) - z(i)];
      const la = Math.hypot(ax, az);
      const lb = Math.hypot(bx, bz);
      const k = Math.abs(Math.asin(MathUtils.clamp((ax * bz - az * bx) / (la * lb), -1, 1))) / ((la + lb) / 2);
      pace[i] = Math.min(34, Math.sqrt(((GRIP * (0.93 - 0.08 * roughness(this, i * this.spacing)) + Math.abs(this.bank[i]!) * 0.8) * 9.81) / Math.max(k, 1e-4)));
    }
    for (let pass = 0; pass < 2; pass++) {
      for (let i = n - 1; i >= 0; i--) if (!this.looped(i)) pace[i] = Math.min(pace[i]!, Math.sqrt(pace[(i + 1) % n]! ** 2 + 2 * Math.max(3, 7 + 9.81 * this.slope[i]! * 0.8) * this.spacing));
    }
  }

  static createSpot(): KartSpot {
    return { x: 0, y: 0, z: 0, tx: 0, tz: 1, slope: 0, bank: 0, bend: 0, line: 0 };
  }

  sample(s: number, out: KartSpot): KartSpot {
    const f = this.wrap(s) / this.spacing;
    const i = Math.floor(f) % this.count;
    const j = (i + 1) % this.count;
    const t = f - Math.floor(f);
    out.x = this.px[i]! + (this.px[j]! - this.px[i]!) * t;
    out.y = this.py[i]! + (this.py[j]! - this.py[i]!) * t;
    out.z = this.pz[i]! + (this.pz[j]! - this.pz[i]!) * t;
    const tx = this.tx[i]! + (this.tx[j]! - this.tx[i]!) * t;
    const tz = this.tz[i]! + (this.tz[j]! - this.tz[i]!) * t;
    const d = Math.hypot(tx, tz);
    out.tx = tx / d;
    out.tz = tz / d;
    out.slope = this.slope[i]! + (this.slope[j]! - this.slope[i]!) * t;
    out.bank = this.bank[i]! + (this.bank[j]! - this.bank[i]!) * t;
    out.bend = this.bend[i]! + (this.bend[j]! - this.bend[i]!) * t;
    out.line = this.line[i]! + (this.line[j]! - this.line[i]!) * t;
    return out;
  }

  /** How the road lies `lat` metres beside the middle and `up` above it: X to the left, Y away from the road, Z ahead. */
  frame(s: number, lat: number, up: number, out: Matrix4): Matrix4 {
    const f = this.wrap(s) / this.spacing;
    const i = Math.floor(f) % this.count;
    const j = (i + 1) % this.count;
    const t = f - Math.floor(f);
    const mix = (v: Float32Array): number => v[i]! + (v[j]! - v[i]!) * t;
    let [tx, tz] = [mix(this.tx), mix(this.tz)];
    const d = Math.hypot(tx, tz);
    [tx, tz] = [tx / d, tz / d];
    // A slope is a road that is turned upwards a little.
    const inside = this.looped(i);
    const pitch = inside ? (this.looped(j) ? mix(this.pitch) : this.pitch[i]!) : Math.atan(mix(this.slope));
    const aside = inside ? mix(this.aside) : 0;
    const lean = inside ? (this.looped(j) ? mix(this.lean) : this.lean[i]!) : Math.atan(mix(this.bank));
    const [cp, sp, ca, sa] = [Math.cos(pitch), Math.sin(pitch), Math.cos(aside), Math.sin(aside)];
    // Ahead, and to the right.
    const [ax, ay, az] = [tx * cp * ca - tz * sa, sp * ca, tz * cp * ca + tx * sa];
    let [rx, ry, rz] = [-tz * ca - tx * cp * sa, -sp * sa, tx * ca - tz * cp * sa];
    const [ux, uy, uz] = [-tx * sp, cp, -tz * sp];
    const [cl, sl] = [Math.cos(lean), Math.sin(lean)];
    const [vx, vy, vz] = [ux * cl - rx * sl, uy * cl - ry * sl, uz * cl - rz * sl];
    [rx, ry, rz] = [rx * cl + ux * sl, ry * cl + uy * sl, rz * cl + uz * sl];
    const x = mix(this.px) + rx * lat + vx * up;
    const y = mix(this.py) + ry * lat + vy * up;
    const z = mix(this.pz) + rz * lat + vz * up;
    return out.set(-rx, vx, ax, x, -ry, vy, ay, y, -rz, vz, az, z, 0, 0, 0, 1);
  }

  /**
   * Follows a point that was at `place` a moment ago. It looks only close to there: where the track crosses itself, the
   * nearest piece may be the one on the other floor.
   */
  follow(x: number, z: number, place: KartPlace): KartPlace {
    let i = Math.round(this.wrap(place.s) / this.spacing) % this.count;
    const gap = (k: number): number => (this.px[k]! - x) ** 2 + (this.pz[k]! - z) ** 2;
    let least = gap(i);
    for (let moved = 0; moved < 24; moved++) {
      const next = this.wrapIndex(i + 1);
      const back = this.wrapIndex(i - 1);
      const a = gap(next);
      const b = gap(back);
      if (a >= least && b >= least) break;
      i = a < b ? next : back;
      least = Math.min(a, b);
    }
    const dx = x - this.px[i]!;
    const dz = z - this.pz[i]!;
    place.s = this.wrap(i * this.spacing + dx * this.tx[i]! + dz * this.tz[i]!);
    place.lat = -dx * this.tz[i]! + dz * this.tx[i]!;
    return place;
  }

  /** Signed way from `a` to `b` by the shortest side, metres. */
  between(a: number, b: number): number {
    const d = this.wrap(b - a);
    return d > this.length / 2 ? d - this.length : d;
  }
}
