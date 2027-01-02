import { formatTime } from '../physics/LapTiming.ts';
import { icon } from '../ui/icons.ts';
import { buildPedal, buildSteer } from '../ui/TouchControls.ts';
import type { KartAction, KartControls } from './KartControls.ts';
import type { KartRace } from './KartRace.ts';
import type { KartTrack } from './KartTrack.ts';

/** Metres of the plan that are shown. */
const MAP = { wide: 210, high: 110 } as const;
const SVG = 'http://www.w3.org/2000/svg';

function el(tag: string, className: string, parent: HTMLElement, text = ''): HTMLElement {
  const made = document.createElement(tag);
  if (className) made.className = className;
  made.textContent = text;
  parent.appendChild(made);
  return made;
}

/** Text that only touches the page when it changes. */
class Field {
  private shown = '';
  private readonly node: HTMLElement;

  constructor(node: HTMLElement) {
    this.node = node;
  }

  set(text: string): void {
    if (text === this.shown) return;
    this.shown = this.node.textContent = text;
  }
}

/** Frameless readouts, the plan of the track and the controls for thumbs. */
export class KartHud {
  readonly root: HTMLElement;
  private readonly place: Field;
  private readonly lap: Field;
  private readonly time: Field;
  private readonly best: Field;
  private readonly speed: Field;
  /** The gauge drawn in ink, only to be seen in the comic book. */
  private readonly arc: SVGPathElement;
  private readonly notice: Field;
  private readonly map: SVGSVGElement;
  private readonly seen = { x: NaN, z: NaN };
  private readonly dots: readonly SVGCircleElement[];
  /** Seconds behind the ghost, or ahead of it with a minus. */
  private readonly gap: HTMLElement;
  private readonly ghost: SVGCircleElement;
  private readonly slide: HTMLElement;
  private readonly flip: HTMLElement;
  private readonly fire: HTMLElement;
  /** What has been shot together, and how much of the bear that is. */
  private readonly tally: HTMLElement;
  private readonly points: Field;
  private readonly part: HTMLElement;
  private readonly coins: Field;
  private readonly purse: HTMLElement;
  /** The names of people elsewhere, over their karts. */
  private readonly tags: readonly HTMLElement[];
  private message = 0;
  private level = -1;

  constructor(app: HTMLElement, track: KartTrack, controls: KartControls, colours: readonly string[], act: (action: KartAction) => void) {
    this.root = el('div', 'hud kart-hud', app);
    this.root.hidden = true;

    const svg = document.createElementNS(SVG, 'svg');
    svg.setAttribute('class', 'kart-map');
    this.map = svg;
    const world = document.createElementNS(SVG, 'g');
    const line = (from: number, to: number, className: string): void => {
      const path = document.createElementNS(SVG, 'path');
      let d = '';
      for (let i = from; i <= to; i += 3) d += `${d ? 'L' : 'M'}${track.px[i % track.count]!.toFixed(1)} ${track.pz[i % track.count]!.toFixed(1)}`;
      path.setAttribute('d', d);
      path.setAttribute('class', className);
      world.appendChild(path);
    };
    // What lies under the ground goes first and stays faint.
    const at = (s: number): number => Math.round(s / track.spacing);
    line(at(track.shaft[0]), at(track.climb[1]), 'deep');
    line(0, at(track.shaft[0]), 'way');
    line(at(track.climb[1]), track.count, 'way');
    // The bridge is drawn over what passes below it.
    let a = 0;
    while (track.py[a]! < 3.4) a++;
    let b = a;
    while (track.py[b]! > 3.4) b++;
    line(a, b, 'gap');
    line(a - 3, b + 3, 'way');
    this.dots = colours.map((colour, i) => {
      const dot = document.createElementNS(SVG, 'circle');
      dot.setAttribute('r', i === 0 ? '7' : '4.6');
      dot.setAttribute('fill', i === 0 ? '#f4c327' : colour);
      return dot;
    });
    this.ghost = document.createElementNS(SVG, 'circle');
    this.ghost.setAttribute('r', '5');
    this.ghost.setAttribute('fill', '#bfe9ff');
    this.ghost.style.display = 'none';
    world.appendChild(this.ghost);
    for (const dot of [...this.dots].reverse()) world.appendChild(dot);
    svg.appendChild(world);
    this.root.appendChild(svg);

    this.tags = colours.map(() => el('span', 'kart-tag', this.root));
    const left = el('div', 'kart-left', this.root);
    this.place = new Field(el('b', 'kart-place', left));
    this.lap = new Field(el('span', 'kart-lap', left));
    const timing = el('div', 'kart-times', this.root);
    this.time = new Field(el('b', '', timing));
    this.purse = el('div', 'kart-coins', this.root);
    el('i', '', this.purse);
    this.coins = new Field(el('b', '', this.purse));
    this.best = new Field(el('span', '', timing));
    this.gap = el('em', 'kart-gap', timing);
    const speed = el('div', 'kart-speed', this.root);
    this.speed = new Field(el('b', '', speed));
    el('span', '', speed, ' km/h');
    const gauge = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    gauge.setAttribute('viewBox', '0 0 120 66');
    gauge.setAttribute('class', 'kart-gauge');
    gauge.setAttribute('aria-hidden', 'true');
    gauge.innerHTML = '<path class="rim" d="M10 60A50 50 0 0 1 110 60"/><path class="red" d="M95 25A50 50 0 0 1 110 60"/><path class="now" pathLength="100" d="M10 60A50 50 0 0 1 110 60"/>';
    this.arc = gauge.querySelector<SVGPathElement>('.now')!;
    speed.prepend(gauge);
    this.slide = el('i', 'kart-slide', this.root);
    this.notice = new Field(el('div', 'notice', this.root));
    this.tally = el('div', 'kart-tally', this.root);
    this.tally.innerHTML = '<svg viewBox="0 0 48 48" aria-hidden="true"><circle cx="11" cy="12" r="7"/><circle cx="37" cy="12" r="7"/><circle cx="24" cy="26" r="17"/><ellipse class="snout" cx="24" cy="32" rx="8" ry="6"/><circle class="eye" cx="17" cy="23" r="2.4"/><circle class="eye" cx="31" cy="23" r="2.4"/><circle class="eye" cx="24" cy="29.5" r="2.6"/></svg>';
    this.points = new Field(el('b', '', this.tally));
    this.part = el('i', '', el('span', '', this.tally));

    const touch = el('div', 'touch', this.root);
    buildSteer(touch, controls.touch);
    buildPedal(touch, 'brake', 'Brake', controls.touch);
    buildPedal(touch, 'throttle', 'Throttle', controls.touch);
    // In the air, where both thumbs find it: over the pedals, large, and gone again when it is too late.
    this.flip = el('button', 'kart-flip', this.root);
    this.flip.innerHTML = '<svg viewBox="0 0 48 48" aria-hidden="true"><path d="M39 27a15.5 15.5 0 1 1-3.2-12.6"/><path d="M37.6 5.6v9.8h-9.8"/></svg><b>Backflip</b>';
    this.flip.addEventListener('pointerdown', (e) => {
      e.preventDefault();
      controls.flip = true;
      this.offer(false);
    });
    this.fire = el('button', 'kart-flip kart-fire', this.root);
    this.fire.innerHTML = '<svg viewBox="0 0 48 48" aria-hidden="true"><circle cx="24" cy="24" r="15"/><path d="M24 3v12M24 33v12M3 24h12M33 24h12"/></svg><b>Shoot</b>';
    this.fire.addEventListener('pointerdown', (e) => {
      e.preventDefault();
      this.fire.setPointerCapture(e.pointerId);
      controls.fire = true;
    });
    for (const end of ['pointerup', 'pointercancel', 'lostpointercapture'] as const) this.fire.addEventListener(end, () => (controls.fire = false));
    const tools = el('div', 'tools kart-tools', this.root);
    // In practice one tap leads back; a race is not thrown away that easily and has it in the pause.
    const menu = el('button', 'kart-menu', tools, 'Menu');
    menu.addEventListener('click', () => act('menu'));
    for (const [name, label] of [['camera', 'Change camera'], ['pause', 'Pause']] as const) {
      const b = document.createElement('button');
      b.innerHTML = icon(name);
      b.setAttribute('aria-label', label);
      b.addEventListener('click', () => {
        b.blur();
        act(name);
      });
      tools.appendChild(b);
    }
  }

  /** Shows or hides the button for a backflip. */
  offer(on: boolean): void {
    this.flip.classList.toggle('up', on);
  }

  /** Shows or hides the trigger. */
  arm(on: boolean): void {
    this.fire.classList.toggle('up', on);
  }

  /** The points of the shooting gallery, for as long as one is in it. */
  count(on: boolean, points: number, enough: number): void {
    this.tally.classList.toggle('up', on);
    if (!on) return;
    this.points.set(`${points} / ${enough}`);
    this.part.style.transform = `scaleX(${Math.min(1, points / enough)})`;
    this.tally.classList.toggle('won', points >= enough);
  }

  /** Colours on the plan, and names over the karts of people elsewhere; no names against the computer. */
  people(colours: readonly string[], names: readonly string[]): void {
    this.dots.forEach((dot, i) => i > 0 && dot.setAttribute('fill', colours[i]!));
    this.tags.forEach((tag, i) => {
      tag.textContent = names[i] ?? '';
      tag.style.opacity = '0';
    });
  }

  /** Puts a name at a place on the screen, in pixels; `strength` 0 hides it. */
  tag(i: number, x: number, y: number, strength: number): void {
    const { style } = this.tags[i]!;
    style.opacity = strength.toFixed(2);
    if (strength > 0) style.transform = `translate(${x.toFixed(1)}px, ${y.toFixed(1)}px) translate(-50%, -100%)`;
  }

  say(text: string, seconds: number): void {
    this.notice.set(text);
    this.message = seconds;
  }

  /** Coins of this race; the number jumps when one is added. */
  coin(count: number): void {
    this.coins.set(String(count));
    if (count > 0) this.purse.animate([{ transform: 'scale(1.35)' }, { transform: 'scale(1)' }], 180);
  }

  /** `gap` is null when there is no ghost to compare with; `at` is where it drives, if it still does. */
  chase(gap: number | null, at: { readonly x: number; readonly z: number } | null): void {
    const text = gap === null ? '' : `${gap < 0 ? '−' : '+'}${Math.abs(gap).toFixed(2)}`;
    if (this.gap.textContent !== text) this.gap.textContent = text;
    this.gap.classList.toggle('ahead', gap !== null && gap < 0);
    this.ghost.style.display = at ? '' : 'none';
    if (!at) return;
    this.ghost.setAttribute('cx', at.x.toFixed(1));
    this.ghost.setAttribute('cy', at.z.toFixed(1));
  }

  update(dt: number, race: KartRace, record: number): void {
    const kart = race.karts[0]!;
    this.message -= dt;
    if (this.message <= 0) this.notice.set('');
    const practice = race.rules.laps === 0;
    this.root.classList.toggle('practice', practice);
    this.place.set(practice ? 'Practice' : `P${race.position}`);
    this.lap.set(practice ? `Lap ${race.lap}` : `Lap ${Math.min(race.lap, race.rules.laps)}/${race.rules.laps}`);
    this.time.set(race.phase === 'grid' ? '' : formatTime(race.lapTime));
    const best = Math.min(race.best, record);
    this.best.set(Number.isFinite(best) ? `Best ${formatTime(best)}` : '');
    this.speed.set(String(Math.round(kart.speed * 3.6)));
    this.arc.style.strokeDashoffset = String(100 - Math.round(Math.min(1, kart.speed / 33) * 50) * 2);
    race.karts.forEach((k, i) => {
      const dot = this.dots[i]!;
      dot.style.display = i < race.field ? '' : 'none';
      dot.setAttribute('cx', k.x.toFixed(1));
      dot.setAttribute('cy', k.z.toFixed(1));
    });
    // The plan is far larger than the phone: it shows what lies round the player.
    const { seen } = this;
    if (!(Math.hypot(kart.x - seen.x, kart.z - seen.z) < 1.5)) {
      [seen.x, seen.z] = [kart.x, kart.z];
      this.map.setAttribute('viewBox', `${(kart.x - MAP.wide / 2).toFixed(1)} ${(kart.z - MAP.high / 2).toFixed(1)} ${MAP.wide} ${MAP.high}`);
    }
    const level = kart.sliding !== 0 ? kart.level : -1;
    if (level !== this.level) {
      this.level = level;
      this.slide.dataset.level = String(level);
    }
  }
}
