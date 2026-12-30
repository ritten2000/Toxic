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

/** The colour that the team wears with this car: its accent, or the second colour where that would be lost on dark blue. */
export function teamColour({ coats }: Livery): string {
  const light = (hex: string): number => {
    const n = parseInt(hex.slice(1), 16);
    return 0.3 * (n >> 16) + 0.59 * ((n >> 8) & 255) + 0.11 * (n & 255);
  };
  return light(coats.accent.color) > 70 ? coats.accent.color : light(coats.secondary.color) > 70 ? coats.secondary.color : '#e8c33a';
}

/** Draws one of them on the canvas, with the yellow of the clothes in the colour of the team. Skin and dark blue stay as drawn. */
export async function drawPortrait(canvas: HTMLCanvasElement, who: Member, pose: number, colour: string): Promise<void> {
  const image = await sheet(who);
  const wide = image.naturalWidth / POSES[who];
  canvas.width = wide;
  canvas.height = image.naturalHeight;
  const g = canvas.getContext('2d', { willReadFrequently: true })!;
  g.drawImage(image, pose * wide, 0, wide, canvas.height, 0, 0, wide, canvas.height);
  const picture = g.getImageData(0, 0, canvas.width, canvas.height);
  const { data } = picture;
  const n = parseInt(colour.slice(1), 16);
  const to = [n >> 16, (n >> 8) & 255, n & 255] as const;
  for (let i = 0; i < data.length; i += 4) {
    const [r, green, b] = [data[i]!, data[i + 1]!, data[i + 2]!];
    if (r < 60 || green < r * 0.68) continue;
    // Yellow has much red and green and little blue; skin has clearly less green, cloth and metal have no colour.
    const share = Math.min(1, Math.max(0, ((Math.min(r, green) - b) / r - 0.26) / 0.2)) * Math.min(1, (green / r - 0.68) / 0.06);
    if (share <= 0) continue;
    const level = Math.min(1.12, r / YELLOW);
    for (let k = 0; k < 3; k++) data[i + k] = data[i + k]! * (1 - share) + to[k]! * level * share;
  }
  g.putImageData(picture, 0, 0);
}
