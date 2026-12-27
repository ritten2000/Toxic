import { cornerAdvice, cornerArrow, type CornerTip } from '../track/CornerGuide.ts';
import { DRS_ZONES, SECTOR_ENDS, SpaSpline } from '../track/SpaSpline.ts';
import { Sheet } from './Sheet.ts';

const NS = 'http://www.w3.org/2000/svg';

function node(parent: SVGElement, tag: string, attributes: Readonly<Record<string, string | number>>, text = ''): SVGElement {
  const e = document.createElementNS(NS, tag);
  for (const [k, v] of Object.entries(attributes)) e.setAttribute(k, String(v));
  if (text) e.textContent = text;
  parent.appendChild(e);
  return e;
}

/** Large plan of the circuit with the corners, braking zones, DRS zones and sectors, and the advice for every corner. */
export function openMapSheet(parent: HTMLElement, spline: SpaSpline, guide: readonly CornerTip[], s: number, closed: () => void): void {
  const sheet = new Sheet(parent, 'Circuit');
  sheet.form.className = 'plan';
  const f = SpaSpline.createFrame();
  const at = (d: number, side = 0): readonly [number, number] => {
    spline.sample(d, f);
    return [f.x - f.tz * side, f.z + f.tx * side];
  };
  const line = (from: number, length: number): string => {
    let d = '';
    for (let i = 0; i <= length; i += Math.min(10, Math.max(1, length - i))) d += `${i === 0 ? 'M' : 'L'}${at(from + i).map((v) => v.toFixed(0)).join(' ')}`;
    return d;
  };

  const svg = document.createElementNS(NS, 'svg');
  svg.setAttribute('role', 'img');
  svg.setAttribute('aria-label', 'Plan of the circuit');
  const outline = node(svg, 'path', { class: 'track', d: `${line(0, spline.length)}Z` }) as SVGPathElement;
  for (const [from, to] of DRS_ZONES) node(svg, 'path', { class: 'drs', d: line(from, spline.wrap(to - from)) });
  for (const tip of guide) if (tip.brakeAt !== null) node(svg, 'path', { class: 'brake', d: line(tip.brakeAt, Math.max(20, spline.wrap(tip.apex - tip.brakeAt))) });
  for (const [d, kind] of [[0, 'start'], [SECTOR_ENDS[0], 'sector'], [SECTOR_ENDS[1], 'sector']] as const) {
    const [x1, y1] = at(d, -46);
    const [x2, y2] = at(d, 46);
    node(svg, 'line', { class: `line-${kind}`, x1, y1, x2, y2 });
  }
  for (const tip of guide) {
    // The number stands on whichever side of the bend is clear of the road.
    const room = (side: number): number => {
      const [px, py] = at(tip.apex, side * 96);
      let least = Infinity;
      for (let i = 0; i < spline.count; i += 5) least = Math.min(least, Math.hypot(spline.px[i]! - px, spline.pz[i]! - py));
      return least;
    };
    const [x, y] = at(tip.apex, room(tip.side) > room(-tip.side) + 5 ? tip.side * 96 : -tip.side * 96);
    node(svg, 'text', { x, y }, String(tip.number));
  }
  const [cx, cy] = at(s);
  node(svg, 'circle', { cx, cy, r: 30 });

  const list = document.createElement('ol');
  for (const tip of guide) {
    const row = document.createElement('li');
    row.innerHTML = `<svg class="icon" viewBox="0 0 24 24" aria-hidden="true"${tip.side < 0 ? ' style="transform:scaleX(-1)"' : ''}><path d="${cornerArrow(tip)}"/></svg>`;
    const name = document.createElement('b');
    name.textContent = `${tip.number}  ${tip.name}`;
    const advice = document.createElement('span');
    advice.textContent = `${tip.side < 0 ? 'Left' : 'Right'}. ${cornerAdvice(tip)}`;
    row.append(name, advice);
    list.appendChild(row);
  }
  const legend = document.createElement('p');
  legend.className = 'legend';
  for (const [kind, label] of [['brake', 'Braking'], ['drs', 'DRS'], ['start', 'Start'], ['sector', 'Sector'], ['you', 'You']] as const) {
    const item = document.createElement('span');
    item.className = `key-${kind}`;
    item.textContent = label;
    legend.appendChild(item);
  }
  const left = document.createElement('div');
  left.append(svg, legend);
  const right = document.createElement('div');
  right.className = 'corners';
  right.appendChild(list);
  sheet.form.append(left, right);

  const leave = (): void => {
    sheet.close();
    closed();
  };
  sheet.onDismiss = leave;
  sheet.buttons({ label: 'Close', primary: true, run: leave });
  const box = outline.getBBox();
  svg.setAttribute('viewBox', `${box.x - 150} ${box.y - 130} ${box.width + 300} ${box.height + 260}`);
}
