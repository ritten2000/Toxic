import type { Livery } from '../cars/Liveries.ts';

/** Those of the team who speak to the player. */
export type Speaker = 'boss' | 'engineer';

/** Everybody in the garage; the crew at the bench is out of focus. */
export type Member = Speaker | 'crew';

/** Ways they were drawn, side by side in one picture. */
const POSES: Readonly<Record<Member, number>> = { boss: 5, engineer: 5, crew: 2 };
/** Brightness of the yellow in the drawings, 0..255. */
const YELLOW = 248;

const sheets = new Map<Member, Promise<HTMLImageElement>>();

function sheet(who: Member): Promise<HTMLImageElement> {
  let found = sheets.get(who);
  if (!found) {
    const image = new Image();
    image.src = `${import.meta.env.BASE_URL}brand/${who}-full.webp`;
    found = image.decode().then(() => image);
    // Without a connection the next visit tries again.
    found.catch(() => sheets.delete(who));
    sheets.set(who, found);
  }
  return found;
}

/** What the team wears with a car. */
export interface TeamWear {
  readonly shirt: string;
  /** Shoulders, stripes and seams. */
  readonly trim: string;
}

const channels = (hex: string): readonly [number, number, number] => {
  const n = parseInt(hex.slice(1), 16);
  return [n >> 16, (n >> 8) & 255, n & 255];
};

/** The shirt has the colour of the car; the trim is its second colour if that is a bright one, otherwise its accent. */
export function teamWear({ coats }: Livery): TeamWear {
  const second = channels(coats.secondary.color);
  const vivid = Math.max(...second) - Math.min(...second) > 100;
  return { shirt: coats.body.color, trim: vivid ? coats.secondary.color : coats.accent.color };
}

/**
 * Where the shirt is in every drawing, as shares of its height and width: from the collar to the belt. On his knees the
 * engineer has his trousers beside his shirt, from `side` to the right and below `knee`.
 */
const SHIRTS: Readonly<Record<Member, readonly { readonly top: number; readonly belt: number; readonly side?: number; readonly knee?: number }[]>> = {
  engineer: [{ top: 0.2, belt: 0.49 }, { top: 0.2, belt: 0.49 }, { top: 0.2, belt: 0.49 }, { top: 0.2, belt: 0.49 }, { top: 0.535, belt: 0.765, side: 0.24, knee: 0.7 }],
  boss: [{ top: 0.19, belt: 0.462 }, { top: 0.19, belt: 0.458 }, { top: 0.19, belt: 0.46 }, { top: 0.365, belt: 0.632 }, { top: 0.19, belt: 0.46 }],
  crew: [{ top: 0.15, belt: 0.9 }, { top: 0.15, belt: 0.9 }],
};
/** Brightness of the blue cloth in full light, 0..255, and the least that a colour gets, so that a black car leaves its folds. */
const CLOTH = 45;
const LEAST = 38;

const bright = (r: number, g: number, b: number): number => 0.3 * r + 0.59 * g + 0.11 * b;

/** Draws one of them on the canvas in the clothes of the team: the blue cloth of the shirt and the yellow of the trim change colour, the rest stays as drawn. */
export async function drawPortrait(canvas: HTMLCanvasElement, who: Member, pose: number, wear: TeamWear): Promise<void> {
  const image = await sheet(who);
  const wide = image.naturalWidth / POSES[who];
  canvas.width = wide;
  canvas.height = image.naturalHeight;
  const g = canvas.getContext('2d', { willReadFrequently: true })!;
  g.drawImage(image, pose * wide, 0, wide, canvas.height, 0, 0, wide, canvas.height);
  const picture = g.getImageData(0, 0, canvas.width, canvas.height);
  const { data } = picture;
  const to = channels(wear.trim);
  const body = channels(wear.shirt);
  const lift = Math.max(1, LEAST / Math.max(1, bright(...body)));
  const { top, belt, side = 1, knee = 1 } = SHIRTS[who][pose]!;
  for (let i = 0; i < data.length; i += 4) {
    const [r, green, b] = [data[i]!, data[i + 1]!, data[i + 2]!];
    const y = i / 4 / wide / canvas.height;
    if (r < 90 && b > r && y > top && y < belt && data[i + 3]! > 0 && !(y > knee && ((i / 4) % wide) / wide > side)) {
      // Cloth is blue, however dark; straps, laptop and lines are grey or black.
      const blue = Math.min(1, Math.max(0, ((b - r) / b - 0.14) / 0.12));
      const level = Math.min(1.05, (bright(r, green, b) / CLOTH) * 0.9) * lift;
      for (let k = 0; k < 3; k++) data[i + k] = data[i + k]! * (1 - blue) + Math.min(255, body[k]! * level) * blue;
      continue;
    }
    // The mark on the tyre beside him tells the compound, not the team.
    if (side < 1 && ((i / 4) % wide) / wide > 0.46 && y > 0.6) continue;
    if (r < 60 || green < r * 0.68) continue;
    // Yellow has much red and green and little blue; skin has clearly less green, cloth and metal have no colour.
    const share = Math.min(1, Math.max(0, ((Math.min(r, green) - b) / r - 0.26) / 0.2)) * Math.min(1, (green / r - 0.68) / 0.06);
    if (share <= 0) continue;
    const level = Math.min(1.12, r / YELLOW);
    for (let k = 0; k < 3; k++) data[i + k] = data[i + k]! * (1 - share) + to[k]! * level * share;
  }
  g.putImageData(picture, 0, 0);
}
