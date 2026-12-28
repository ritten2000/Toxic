/** Paint finish. metalness, roughness and clearcoat run from 0 to 1; a low clearcoatRoughness gives sharp reflections. */
export interface Coat {
  readonly color: string;
  readonly metalness: number;
  readonly roughness: number;
  readonly clearcoat: number;
  readonly clearcoatRoughness: number;
  /** Metal flakes under the clear coat, 0 none to 1 full. Left out, it follows the metalness. */
  readonly flake?: number;
}

export type CoatName = 'body' | 'secondary' | 'accent' | 'detail';
/** Panels that carry canvas artwork on top of their base coat. */
export type ArtPanel = 'chassis' | 'engineCover' | 'sidepods';

/**
 * One stripe or field, painted on a canvas. Coordinates are metres on the car.
 * view 'side': [z, height]; view 'top': [z, distance from the centre line]. z runs from -2.3 (tail) to 2.9 (nose).
 * `width` draws the smooth curve through the points as a stripe, `fill` paints everything on one side of it.
 */
export interface Art {
  readonly panel: ArtPanel;
  readonly view: 'side' | 'top';
  readonly coat: CoatName;
  readonly points: readonly (readonly [number, number])[];
  readonly width?: number;
  readonly fill?: 'above' | 'below' | 'ahead' | 'behind';
}

export interface Livery {
  readonly name: string;
  readonly number: number;
  readonly numberInk: { readonly fill: string; readonly outline: string };
  readonly helmet: string;
  readonly coats: Readonly<Record<CoatName, Coat>>;
  /** Base coat of every painted part. */
  readonly panels: Readonly<Record<ArtPanel | 'wings' | 'endplates' | 'mirrors', CoatName>> & { readonly halo: CoatName | 'carbon' };
  readonly carbon: { readonly color: string; readonly roughness: number };
  readonly rims: { readonly color: string; readonly spokes: string };
  readonly art: readonly Art[];
  /** Earlier liveries draw their graphics in the shader instead: 0 spine, 1 slash, 2 lower split, 3 chevrons, 4 tail fade. */
  readonly pattern?: 0 | 1 | 2 | 3 | 4;
}

/** The earlier schemes share one finish for all colours; gloss 0 is satin, 1 is smooth and more metallic. */
function classic(
  name: string, body: string, secondary: string, accent: string, number: number, pattern: 0 | 1 | 2 | 3 | 4, gloss: number, helmet: string, darkNumber = false,
): Livery {
  const coat = (color: string): Coat => ({ color, metalness: 0.35 + 0.25 * gloss, roughness: 0.44 - 0.16 * gloss, clearcoat: 1, clearcoatRoughness: 0.05 });
  return {
    name, number, helmet, pattern,
    numberInk: darkNumber ? { fill: '#0d0e10', outline: '#f6f6f4' } : { fill: '#f6f6f4', outline: '#0d0e10' },
    coats: { body: coat(body), secondary: coat(secondary), accent: coat(accent), detail: coat(accent) },
    panels: { chassis: 'body', engineCover: 'body', sidepods: 'body', wings: 'body', endplates: 'body', mirrors: 'body', halo: 'carbon' },
    carbon: { color: '#15161a', roughness: 0.58 },
    rims: { color: '#1b1c1f', spokes: '#b9bcc0' },
    art: [],
  };
}

/**
 * Film tone mapping turns dark paint almost black. This lifts dark tints on screen and leaves light ones alone, so the
 * colours below can stay the exact design values. 1 switches the correction off.
 */
export const DARK_TINT_LIFT = 2.6;

/** Every livery in one place: edit colours, finishes and stripes here. The first three sit behind buttons 1, 2 and 3. */
export const LIVERIES = {
  nordicSlate: {
    name: 'Nordic Slate',
    number: 7,
    numberInk: { fill: '#E8E5DC', outline: '#2B333C' },
    helmet: '#E8E5DC',
    coats: {
      body: { color: '#2B333C', metalness: 0.35, roughness: 0.42, clearcoat: 0.3, clearcoatRoughness: 0.3 },
      secondary: { color: '#E8E5DC', metalness: 0, roughness: 0.35, clearcoat: 1, clearcoatRoughness: 0.04 },
      accent: { color: '#B8734E', metalness: 0.8, roughness: 0.25, clearcoat: 0.4, clearcoatRoughness: 0.1 },
      detail: { color: '#B8734E', metalness: 0.8, roughness: 0.25, clearcoat: 0.4, clearcoatRoughness: 0.1 },
    },
    panels: { chassis: 'body', engineCover: 'body', sidepods: 'secondary', wings: 'secondary', endplates: 'accent', mirrors: 'secondary', halo: 'accent' },
    carbon: { color: '#17191C', roughness: 0.65 },
    rims: { color: '#22252A', spokes: '#22252A' },
    art: [
      { panel: 'sidepods', view: 'side', coat: 'body', fill: 'below', points: [[0.75, 0.42], [0.2, 0.3], [-0.6, 0.235], [-1.8, 0.2]] },
      { panel: 'sidepods', view: 'side', coat: 'accent', width: 0.014, points: [[0.75, 0.42], [0.2, 0.3], [-0.6, 0.235], [-1.8, 0.2]] },
      { panel: 'chassis', view: 'top', coat: 'accent', width: 0.011, points: [[2.95, 0.05], [2.4, 0.105], [1.7, 0.145], [0.6, 0.24]] },
      { panel: 'engineCover', view: 'side', coat: 'accent', width: 0.012, points: [[-0.2, 0.78], [-0.8, 0.665], [-1.4, 0.5], [-2.2, 0.38]] },
    ],
  },
  britishRacingHeritage: {
    name: 'British Racing Heritage',
    number: 5,
    numberInk: { fill: '#143326', outline: '#DFD8C8' },
    helmet: '#DFD8C8',
    coats: {
      body: { color: '#143326', metalness: 0.6, roughness: 0.22, clearcoat: 1, clearcoatRoughness: 0.04 },
      secondary: { color: '#DFD8C8', metalness: 0, roughness: 0.35, clearcoat: 1, clearcoatRoughness: 0.04 },
      accent: { color: '#C4A974', metalness: 0.85, roughness: 0.28, clearcoat: 0.4, clearcoatRoughness: 0.1 },
      detail: { color: '#C4A974', metalness: 0.85, roughness: 0.28, clearcoat: 0.4, clearcoatRoughness: 0.1 },
    },
    panels: { chassis: 'body', engineCover: 'secondary', sidepods: 'body', wings: 'body', endplates: 'body', mirrors: 'secondary', halo: 'carbon' },
    carbon: { color: '#151718', roughness: 0.6 },
    rims: { color: '#8A7552', spokes: '#8A7552' },
    art: [
      { panel: 'chassis', view: 'side', coat: 'secondary', fill: 'ahead', points: [[2.3, 0.7], [2.3, 0.02]] },
      { panel: 'chassis', view: 'top', coat: 'secondary', fill: 'ahead', points: [[2.3, 0], [2.3, 0.4]] },
      { panel: 'chassis', view: 'side', coat: 'accent', width: 0.018, points: [[2.28, 0.7], [2.28, 0.02]] },
      { panel: 'chassis', view: 'top', coat: 'accent', width: 0.018, points: [[2.28, 0], [2.28, 0.4]] },
      { panel: 'chassis', view: 'side', coat: 'accent', width: 0.008, points: [[2.28, 0.36], [1.5, 0.43], [0.6, 0.47]] },
      { panel: 'sidepods', view: 'side', coat: 'accent', width: 0.009, points: [[0.75, 0.42], [0.2, 0.38], [-0.6, 0.31], [-1.8, 0.22]] },
      { panel: 'sidepods', view: 'side', coat: 'accent', width: 0.005, points: [[0.75, 0.4], [0.2, 0.36], [-0.6, 0.29], [-1.8, 0.2]] },
      { panel: 'engineCover', view: 'side', coat: 'body', fill: 'below', points: [[-0.2, 0.75], [-0.8, 0.64], [-1.4, 0.49], [-2.2, 0.38]] },
      { panel: 'engineCover', view: 'side', coat: 'accent', width: 0.01, points: [[-0.2, 0.75], [-0.8, 0.64], [-1.4, 0.49], [-2.2, 0.38]] },
    ],
  },
  monzaEspresso: {
    name: 'Monza Espresso',
    number: 28,
    numberInk: { fill: '#C8B598', outline: '#1A1B1E' },
    helmet: '#C8B598',
    coats: {
      body: { color: '#4A1C21', metalness: 0.55, roughness: 0.2, clearcoat: 1, clearcoatRoughness: 0.05 },
      secondary: { color: '#1A1B1E', metalness: 0.1, roughness: 0.55, clearcoat: 0.2, clearcoatRoughness: 0.3 },
      accent: { color: '#BFC4CA', metalness: 0.9, roughness: 0.2, clearcoat: 0.4, clearcoatRoughness: 0.08 },
      detail: { color: '#C8B598', metalness: 0.1, roughness: 0.35, clearcoat: 1, clearcoatRoughness: 0.05 },
    },
    panels: { chassis: 'body', engineCover: 'body', sidepods: 'body', wings: 'secondary', endplates: 'secondary', mirrors: 'secondary', halo: 'carbon' },
    carbon: { color: '#1A1B1E', roughness: 0.55 },
    rims: { color: '#8E949C', spokes: '#8E949C' },
    art: [
      { panel: 'chassis', view: 'top', coat: 'detail', width: 0.05, points: [[2.95, 0], [0.5, 0]] },
      { panel: 'chassis', view: 'top', coat: 'accent', width: 0.006, points: [[2.95, 0.036], [0.5, 0.036]] },
      { panel: 'sidepods', view: 'side', coat: 'secondary', fill: 'below', points: [[0.75, 0.2], [-1.8, 0.2]] },
      { panel: 'sidepods', view: 'side', coat: 'accent', width: 0.01, points: [[0.75, 0.2], [-1.8, 0.2]] },
      { panel: 'sidepods', view: 'side', coat: 'accent', width: 0.007, points: [[0.75, 0.5], [-1.8, 0.23]] },
      { panel: 'engineCover', view: 'side', coat: 'accent', width: 0.008, points: [[-0.2, 0.76], [-2.2, 0.4]] },
      { panel: 'engineCover', view: 'side', coat: 'detail', width: 0.018, points: [[-0.2, 0.735], [-2.2, 0.375]] },
    ],
  },
  scarlet: classic('Scarlet', '#c4060f', '#16161a', '#f5f1e6', 16, 2, 0.35, '#f5f1e6'),
  papaya: classic('Papaya', '#ff6a00', '#17191c', '#36b5e8', 4, 1, 0.9, '#d7f205'),
  midnight: classic('Midnight Bull', '#101c46', '#d4142a', '#f7b718', 1, 4, 0.12, '#f7b718'),
  arrow: classic('Silver Teal', '#a9b0b4', '#0b0d0f', '#00c9b1', 63, 4, 1, '#00c9b1'),
  racingGreen: classic('Racing Green', '#01493d', '#0a1f1a', '#c7e84a', 14, 0, 0.85, '#2b6fd6'),
  azure: classic('Azure Rose', '#0872d3', '#f472b8', '#f4f6f8', 10, 1, 0.8, '#f472b8'),
  grove: classic('Grove Blue', '#0a2fae', '#071338', '#62cbff', 23, 3, 0.9, '#ffffff'),
  polar: classic('Polar', '#eceef0', '#1a3fbf', '#e02331', 22, 0, 0.95, '#e02331', true),
  volt: classic('Volt', '#3fdc1c', '#0e0f10', '#f2f4f2', 27, 2, 0.7, '#0e0f10'),
  monochrome: classic('Monochrome', '#e9eaea', '#121314', '#d3121f', 31, 3, 0.25, '#d3121f', true),
} satisfies Record<string, Livery>;

export type LiveryId = keyof typeof LIVERIES;
export const LIVERY_IDS = Object.keys(LIVERIES) as LiveryId[];
/** Shown as buttons 1, 2 and 3 on screen. */
export const QUICK_LIVERIES: readonly LiveryId[] = ['nordicSlate', 'britishRacingHeritage', 'monzaEspresso'];

export function isLiveryId(value: unknown): value is LiveryId {
  return typeof value === 'string' && Object.hasOwn(LIVERIES, value);
}
