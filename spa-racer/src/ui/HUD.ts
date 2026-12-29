import { BOSS_MOODS, MOODS, type Line } from '../race/Engineer.ts';
import { VERSION } from '../core/Updates.ts';
import { formatTime, type LapTiming } from '../physics/LapTiming.ts';
import { DRS_ARM, type VehiclePhysics } from '../physics/VehiclePhysics.ts';
import { pedalPressure, type InputManager } from '../controls/InputManager.ts';
import { SpaSpline } from '../track/SpaSpline.ts';
import { icon, PEDALS } from './icons.ts';

/** Thumb travel from centre to full lock, in CSS pixels. */
const STEER_REACH = 54;
/** Pixels the throttle thumb slides up to open DRS. */
const DRS_SLIDE = 32;
const ORDINALS: Readonly<Record<string, string>> = { 1: 'st', 2: 'nd', 3: 'rd' };

function el<K extends keyof HTMLElementTagNameMap>(tag: K, className: string, parent: HTMLElement, text = ''): HTMLElementTagNameMap[K] {
  const e = document.createElement(tag);
  e.className = className;
  if (text) e.textContent = text;
  parent.appendChild(e);
  return e;
}

/** Writes to the DOM only when the text actually changes. */
class Field {
  private last = '';
  private readonly node: HTMLElement;
  constructor(node: HTMLElement) {
    this.node = node;
  }
  set(text: string): void {
    if (text === this.last) return;
    this.last = text;
    this.node.textContent = text;
  }
  attr(name: string, value: string): void {
    if (this.node.dataset[name] !== value) this.node.dataset[name] = value;
  }
}

/** The whole circuit, or the road around the car with the driving direction upwards. */
export type MapMode = 'whole' | 'near';
export const MAP_MODES: readonly { readonly id: MapMode; readonly label: string }[] = [{ id: 'whole', label: 'Whole circuit' }, { id: 'near', label: 'Close-up' }];
/** Metres shown by the close-up: left, above the car, width and height. */
const NEAR_VIEW = '-260 -410 520 598';
/** Size of the cars on the close-up compared with the whole circuit. */
const NEAR_CARS = 0.3;

export class HUD {
  readonly root: HTMLElement;
  private readonly speed: Field;
  private readonly gear: Field;
  private readonly gearSuffix: Field;
  private readonly drsPad: Field;
  private drsState: 'off' | 'soon' | 'armed' | 'ready' | 'open' = 'off';
  private readonly drsHint: Field;
  private readonly lap: Field;
  private readonly time: Field;
  private readonly delta: Field;
  private readonly notice: Field;
  private readonly counter: Field;
  private readonly reflectionLabel: Field;
  private readonly pitButton: HTMLButtonElement;
  private readonly pitHint: Field;
  private readonly handover: Field;
  private readonly handoverHint: Field;
  private readonly finishButton: HTMLButtonElement;
  /** Set by the game; called when the reflection toggle is pressed. */
  onReflections: () => void = () => undefined;
  private readonly mapCar: SVGPathElement;
  private slowTimer = 0;
  private message = '';
  private tone: 'warn' | 'good' | 'info' = 'warn';
  private readonly mapGhost: SVGCircleElement;
  private readonly shareButton: HTMLButtonElement;
  private shareTime = 0;
  /** Set by the game; called when the driver wants to share the lap just driven. */
  onShare: () => void = () => undefined;
  /** Replaces the lap counter during a race weekend. */
  lapText = '';
  /** Seconds to show in place of the lap time; NaN for the lap. */
  runTime = NaN;
  /** What the boss asks for and how it stands, empty when there is nothing to do. */
  missionText = '';
  private readonly mission: Field;
  /** Standing advice, shown when there is no message. */
  advice = '';
  private readonly mapField: SVGCircleElement[] = [];
  private readonly map: SVGSVGElement;
  /** Everything on the map, so the close-up can turn and move it. */
  private readonly mapWorld: SVGGElement;
  private readonly wholeView: string;
  private mapMode: MapMode = 'whole';
  private readonly place: HTMLElement;
  private readonly placeText: Field;
  private readonly placeSuffix: Field;
  private readonly placeTotal: Field;
  private position = 0;
  private readonly aheadName: Field;
  private readonly behindName: Field;
  private messageTime = 0;
  /** Engineer on the left, team boss on the right. */
  private readonly radio: Readonly<Record<Line['who'], { box: HTMLElement; face: HTMLElement; text: Field }>>;
  private radioTime = 0;
  private readonly ahead: HTMLElement;
  private readonly aheadText: Field;
  private readonly behind: HTMLElement;
  private readonly behindText: Field;

  constructor(parent: HTMLElement, spline: SpaSpline, input: InputManager) {
    this.root = el('div', 'hud', parent);
    this.ahead = el('div', 'rival-ahead', this.root);
    const aheadLabel = el('span', '', this.ahead);
    this.aheadName = new Field(el('small', '', aheadLabel));
    this.aheadText = new Field(el('b', '', aheadLabel));
    this.behind = el('div', 'rival-behind', this.root);
    this.behindName = new Field(el('small', '', this.behind));
    this.behindText = new Field(el('b', '', this.behind));
    const speaker = (who: Line['who']): { box: HTMLElement; face: HTMLElement; text: Field } => {
      const box = el('div', `radio ${who}`, this.root);
      const face = el('i', '', box);
      face.style.backgroundImage = `url(${import.meta.env.BASE_URL}brand/${who}.webp)`;
      return { box, face, text: new Field(el('span', '', box)) };
    };
    this.radio = { engineer: speaker('engineer'), boss: speaker('boss') };
    this.place = el('div', 'place', this.root);
    this.placeText = new Field(el('b', '', this.place));
    this.placeSuffix = new Field(el('i', '', this.place));
    this.placeTotal = new Field(el('span', '', this.place));
    this.place.hidden = true;
    this.ahead.hidden = this.behind.hidden = true;

    const timing = el('div', 'timing', this.root);
    const head = el('div', 'timing-head', timing);
    this.lap = new Field(el('span', 'lap', head));
    this.delta = new Field(el('span', 'delta', head));
    this.time = new Field(el('div', 'time', timing));

    const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    svg.setAttribute('class', 'map');
    let d = '';
    let x0 = Infinity;
    let z0 = Infinity;
    let x1 = -Infinity;
    let z1 = -Infinity;
    for (let i = 0; i < spline.count; i += 10) {
      const x = spline.px[i]!;
      const z = spline.pz[i]!;
      d += `${i === 0 ? 'M' : 'L'}${x.toFixed(0)} ${z.toFixed(0)}`;
      x0 = Math.min(x0, x);
      x1 = Math.max(x1, x);
      z0 = Math.min(z0, z);
      z1 = Math.max(z1, z);
    }
    this.wholeView = `${x0 - 70} ${z0 - 70} ${x1 - x0 + 140} ${z1 - z0 + 140}`;
    svg.setAttribute('viewBox', this.wholeView);
    const path = document.createElementNS(svg.namespaceURI, 'path') as SVGPathElement;
    path.setAttribute('d', `${d}Z`);
    // A dark edge keeps the line readable against sky, trees and tarmac.
    const edge = path.cloneNode() as SVGPathElement;
    edge.setAttribute('class', 'edge');
    const f = spline.sample(0, SpaSpline.createFrame());
    const start = document.createElementNS(svg.namespaceURI, 'path') as SVGPathElement;
    start.setAttribute('class', 'start-line');
    start.setAttribute('d', `M${(f.x - f.tz * 95).toFixed(0)} ${(f.z + f.tx * 95).toFixed(0)}L${(f.x + f.tz * 95).toFixed(0)} ${(f.z - f.tx * 95).toFixed(0)}`);
    // An arrow, so the map also tells which way you are going.
    this.mapCar = document.createElementNS(svg.namespaceURI, 'path') as SVGPathElement;
    this.mapCar.setAttribute('class', 'you');
    this.mapCar.setAttribute('d', 'M0 -112L78 78L0 40L-78 78Z');
    this.mapGhost = document.createElementNS(svg.namespaceURI, 'circle') as SVGCircleElement;
    this.mapGhost.setAttribute('r', '52');
    this.mapGhost.setAttribute('class', 'rival');
    this.mapGhost.style.display = 'none';
    this.mapWorld = document.createElementNS(svg.namespaceURI, 'g') as SVGGElement;
    this.mapWorld.append(edge, path, start, this.mapGhost, this.mapCar);
    svg.append(this.mapWorld);
    this.map = svg as SVGSVGElement;
    const plan = el('button', 'map-button', this.root);
    plan.setAttribute('aria-label', 'Circuit map');
    plan.addEventListener('click', () => {
      plan.blur();
      input.emit('map');
    });
    plan.appendChild(svg);

    const perf = el('div', 'perf', this.root);
    this.counter = new Field(el('div', '', perf));
    const toggle = el('button', '', perf);
    toggle.addEventListener('click', () => {
      this.onReflections();
      toggle.blur();
    });
    this.reflectionLabel = new Field(toggle);

    const calls = el('div', 'calls', this.root);
    this.pitButton = el('button', 'pit-call', calls, 'Pit stop');
    this.pitHint = new Field(el('small', '', this.pitButton));
    this.pitButton.hidden = true;
    this.pitButton.addEventListener('click', () => {
      this.pitButton.blur();
      input.emit('pit');
    });
    this.finishButton = el('button', '', calls, 'Finish');
    this.finishButton.hidden = true;
    this.finishButton.addEventListener('click', () => {
      this.finishButton.blur();
      input.emit('finish');
    });

    this.notice = new Field(el('div', 'notice', this.root));
    this.mission = new Field(el('div', 'mission', this.root));
    const handover = el('div', 'handover', this.root);
    this.handover = new Field(el('b', '', handover));
    this.handoverHint = new Field(el('span', '', handover));

    this.shareButton = el('button', 'share-lap', this.root, 'Share this lap');
    this.shareButton.hidden = true;
    this.shareButton.addEventListener('click', () => {
      this.shareTime = 0;
      this.shareButton.hidden = true;
      this.onShare();
    });

    const dash = el('div', 'dash', this.root);
    const gear = el('div', 'gear', dash);
    this.gear = new Field(el('span', '', gear));
    this.gearSuffix = new Field(el('i', 'ordinal', gear));
    const sp = el('div', 'speed', dash);
    this.speed = new Field(el('span', 'num', sp));
    el('span', 'unit', sp, 'km/h');
    const drs = this.buildTouch(input);
    this.drsPad = new Field(drs);
    this.drsHint = new Field(el('small', '', drs));
  }

  /** Slim marks with much larger invisible hit areas, so the road stays in view. Returns the DRS button. */
  private buildTouch(input: InputManager): HTMLElement {
    const touch = el('div', 'touch', this.root);
    const hold = (node: HTMLElement, set: (on: boolean) => void): void => {
      const on = (e: PointerEvent): void => {
        e.preventDefault();
        node.setPointerCapture(e.pointerId);
        node.classList.add('on', 'used');
        set(true);
      };
      const off = (): void => {
        node.classList.remove('on');
        set(false);
      };
      node.addEventListener('pointerdown', on);
      node.addEventListener('pointerup', off);
      node.addEventListener('pointercancel', off);
    };
    const wheel = el('div', 'steer', touch);
    const knob = el('i', '', el('span', 'rail', wheel));
    const steer = (e: PointerEvent): void => {
      const r = wheel.getBoundingClientRect();
      const v = Math.max(-1, Math.min(1, (e.clientX - r.left - r.width / 2) / STEER_REACH));
      // Mild expo gives finer control near the centre.
      input.touch.steer = Math.sign(v) * Math.abs(v) ** 1.35;
      knob.style.transform = `translateX(${v * STEER_REACH}px)`;
    };
    wheel.addEventListener('pointerdown', (e) => {
      e.preventDefault();
      wheel.setPointerCapture(e.pointerId);
      steer(e);
    });
    wheel.addEventListener('pointermove', (e) => {
      if (wheel.hasPointerCapture(e.pointerId)) steer(e);
    });
    const release = (): void => {
      input.touch.steer = 0;
      knob.style.transform = '';
    };
    wheel.addEventListener('pointerup', release);
    wheel.addEventListener('pointercancel', release);
    const drs = el('button', 'pad drs-pad', touch, 'DRS');
    hold(drs, (on) => (input.touch.drs = on));
    for (const [name, label] of [['brake', 'Brake'], ['throttle', 'Throttle']] as const) {
      const pedal = el('button', `pedal-zone ${name}-pad`, touch);
      pedal.innerHTML = PEDALS[name];
      pedal.setAttribute('aria-label', label);
      el('i', 'thumb', pedal);
      const caption = new Field(el('b', 'pedal-name', pedal, label));
      let landed = 0;
      let slid = false;
      const press = (pressure: number): void => {
        input.touch[name] = pressure;
        pedal.style.setProperty('--press', pressure.toFixed(2));
        caption.set(pressure > 0 ? `${Math.round(pressure * 100)}%` : label);
      };
      hold(pedal, (on) => {
        press(on ? 1 : 0);
        if (slid) slid = input.touch.drs = false;
      });
      pedal.addEventListener('pointerdown', (e) => {
        landed = e.clientY;
        slid = false;
      });
      pedal.addEventListener('pointermove', (e) => {
        if (!pedal.hasPointerCapture(e.pointerId)) return;
        press(pedalPressure(e.clientY - landed, window.innerHeight - landed));
        if (name !== 'throttle') return;
        // The same thumb opens DRS by sliding up, without letting go of the throttle; it never closes it.
        const up = landed - e.clientY;
        if (up > DRS_SLIDE && !slid) {
          slid = true;
          input.touch.drs = this.drsState === 'ready' || this.drsState === 'soon';
        } else if (up < DRS_SLIDE / 2) slid = input.touch.drs = false;
      });
    }
    const lesson = el('div', 'pedal-lesson', touch);
    el('b', '', lesson, 'Press: 100%');
    el('span', '', lesson, 'Slide down: less');
    el('span', 'lesson-drs', lesson, 'Slide up: DRS');
    const tools = el('div', 'tools', touch);
    for (const [name, action, label] of [['reset', 'reset', 'Back to track'], ['camera', 'camera', 'Change camera'], ['pause', 'pause', 'Pause']] as const) {
      const b = el('button', '', tools);
      b.innerHTML = icon(name);
      b.setAttribute('aria-label', label);
      b.addEventListener('click', () => input.emit(action));
    }
    return drs;
  }

  /** Shows a message over the road for a few seconds. */
  announce(text: string, seconds = 6, tone: 'warn' | 'good' | 'info' = 'warn'): void {
    this.message = text;
    this.tone = tone;
    this.messageTime = seconds;
    this.slowTimer = 0;
  }

  /** The engineer or the boss appears and says something, the other leaves; without a line both do. */
  radioSays(line: Line | null): void {
    this.radioTime = line?.seconds ?? 0;
    this.radio.engineer.box.classList.toggle('on', line?.who === 'engineer');
    this.radio.boss.box.classList.toggle('on', line?.who === 'boss');
    if (!line) return;
    const { face, text } = this.radio[line.who];
    face.style.backgroundPositionX = `${(line.who === 'boss' ? BOSS_MOODS.indexOf(line.mood) : MOODS.indexOf(line.mood)) * 25}%`;
    text.set(line.text);
  }

  /** Offers the share button for a while after a lap. */
  offerShare(seconds = 20): void {
    this.shareTime = seconds;
    this.shareButton.hidden = false;
  }

  /** Rival's place on the map. */
  setRival(x: number, z: number, visible: boolean): void {
    this.mapGhost.style.display = visible ? '' : 'none';
    if (!visible) return;
    this.mapGhost.setAttribute('cx', x.toFixed(0));
    this.mapGhost.setAttribute('cy', z.toFixed(0));
  }

  /** Opponent number `i` on the map; `count` hides the dots that are not in use. */
  setField(i: number, count: number, x: number, z: number, colour: string, present: boolean): void {
    while (this.mapField.length < count) {
      const dot = document.createElementNS('http://www.w3.org/2000/svg', 'circle');
      dot.setAttribute('r', '48');
      this.mapWorld.insertBefore(dot, this.mapGhost);
      this.scaleDot(dot);
      this.mapField.push(dot);
    }
    const dot = this.mapField[i];
    if (!dot) return;
    dot.style.display = present ? '' : 'none';
    if (!present) return;
    dot.style.fill = colour;
    dot.setAttribute('cx', x.toFixed(0));
    dot.setAttribute('cy', z.toFixed(0));
  }

  private scaleDot(dot: SVGCircleElement): void {
    dot.setAttribute('r', String((dot === this.mapGhost ? 52 : 48) * (this.mapMode === 'near' ? NEAR_CARS : 1)));
  }

  /** Shows at the pedals themselves how they work. */
  teachPedals(on: boolean): void {
    this.root.classList.toggle('teach', on);
  }

  setMap(mode: MapMode): void {
    this.mapMode = mode;
    this.map.classList.toggle('near', mode === 'near');
    this.map.setAttribute('viewBox', mode === 'near' ? NEAR_VIEW : this.wholeView);
    if (mode === 'whole') this.mapWorld.removeAttribute('transform');
    this.scaleDot(this.mapGhost);
    for (const dot of this.mapField) this.scaleDot(dot);
  }

  /** Your place in the race, large; 0 hides it. A place won or lost lights up for a moment. */
  setPlace(position: number, total: number, danger: boolean): void {
    this.place.hidden = position === 0;
    if (position > 0) {
      this.placeText.set(String(position));
      this.placeSuffix.set(position > 10 && position < 14 ? 'th' : ORDINALS[position % 10] ?? 'th');
      this.placeTotal.set(`/${total}`);
      this.place.classList.toggle('danger', danger);
      if (this.position > 0 && position !== this.position) {
        this.place.animate([{ color: position < this.position ? '#6be8a0' : '#ff8d84', transform: 'scale(1.25)' }, { transform: 'scale(1)' }], { duration: 1400, easing: 'ease-out' });
      }
    }
    this.position = position;
  }

  clearField(): void {
    for (const dot of this.mapField.splice(0)) dot.remove();
  }

  setCounter(fps: number, calls: number, instances: number): void {
    this.counter.set(`${fps.toFixed(0)} fps\n${calls} draw calls\n${instances.toLocaleString('en')} instances\nversion ${VERSION}`);
  }

  /** Which buttons are of use now; `pit` is null when there is nothing to stop for, `metres` the way to the pit entry. */
  setCalls(pit: 'off' | 'called' | null, metres: number, finish: boolean): void {
    this.pitButton.hidden = pit === null;
    this.pitButton.setAttribute('aria-pressed', String(pit === 'called'));
    const far = metres >= 950 ? `${(metres / 1000).toFixed(1)} km` : `${Math.round(metres / 50) * 50} m`;
    this.pitHint.set(pit === 'called' ? `in ${far}, tap to cancel` : 'tap to call');
    this.finishButton.hidden = !finish;
  }

  /** Says who has the wheel. A gold edge around the picture means the car drives itself; empty text when you simply drive. */
  setHandover(text: string, hint: string, automatic: boolean): void {
    this.handover.set(text);
    this.handoverHint.set(hint);
    this.root.classList.toggle('automatic', automatic);
  }

  /** Name and metres of the car ahead, floating over it. `x` and `y` are the place on the screen, -1..1; NaN metres hides it. */
  setAhead(metres: number, x: number, y: number, name: string): void {
    this.ahead.hidden = Number.isNaN(metres);
    if (this.ahead.hidden) return;
    this.aheadName.set(name);
    this.aheadText.set(`−${Math.round(metres)} m`);
    // The holder is as large as the screen, so a percentage of itself is one of the screen.
    this.ahead.style.transform = `translate(${(x * 50).toFixed(2)}%, ${(y * -50).toFixed(2)}%)`;
  }

  /** Name and metres of a car close behind; NaN hides it. */
  setBehind(metres: number, name: string): void {
    this.behind.hidden = Number.isNaN(metres);
    if (this.behind.hidden) return;
    this.behindName.set(name);
    this.behindText.set(`+${Math.round(metres)} m`);
  }

  setDynamicReflections(on: boolean): void {
    this.reflectionLabel.set(on ? 'Dynamic Reflections' : 'Static Reflections');
  }

  /** `gap` is the difference to the rival, null to compare with your own best lap. */
  update(dt: number, car: VehiclePhysics, timing: LapTiming, gap: number | null): void {
    this.speed.set(String(Math.round(Math.abs(car.u) * 3.6)));
    const gear = car.u < -0.5 ? 'R' : car.speed < 0.3 && car.throttle < 0.05 ? 'N' : String(car.gear);
    this.gear.set(gear);
    this.gearSuffix.set(ORDINALS[gear] ?? (gear === 'R' || gear === 'N' ? '' : 'th'));
    const soon = car.drsWait > 0 && car.drsWait < DRS_ARM && !car.drsWet && !car.inPitLane;
    const drs = this.drsState = car.drsOpen ? 'open' : car.drsArmed ? 'armed' : car.drsAvailable ? 'ready' : soon ? 'soon' : 'off';
    this.drsPad.attr('state', drs);
    // The button always stays in its place; while it is of no use it says why.
    this.drsHint.set(drs === 'off' ? (car.drsWet ? 'too wet' : '') : soon ? `in ${Math.ceil(car.drsWait / 50) * 50} m` : '');

    this.time.set(!Number.isNaN(this.runTime) ? formatTime(this.runTime || 1e-4) : timing.running ? formatTime(timing.time) : '0:00.000');
    this.time.attr('valid', timing.lapValid ? 'yes' : 'no');
    const delta = gap ?? timing.delta;
    this.delta.set(gap !== null || timing.hasDelta ? `${delta >= 0 ? '+' : '−'}${Math.abs(delta).toFixed(2)}` : '');
    this.delta.attr('sign', delta >= 0 ? 'plus' : 'minus');
    const near = this.mapMode === 'near';
    const turn = 180 - (car.pose.yaw * 180) / Math.PI;
    this.mapCar.setAttribute('transform', `translate(${car.pose.x.toFixed(0)} ${car.pose.z.toFixed(0)}) rotate(${turn.toFixed(0)})${near ? ` scale(${NEAR_CARS})` : ''}`);
    if (near) this.mapWorld.setAttribute('transform', `rotate(${(-turn).toFixed(1)}) translate(${(-car.pose.x).toFixed(1)} ${(-car.pose.z).toFixed(1)})`);

    this.messageTime = Math.max(0, this.messageTime - dt);
    if (this.radioTime > 0 && (this.radioTime -= dt) <= 0) this.radioSays(null);
    if (this.shareTime > 0) {
      this.shareTime -= dt;
      if (this.shareTime <= 0) this.shareButton.hidden = true;
    }
    this.slowTimer -= dt;
    if (this.slowTimer > 0) return;
    this.slowTimer = 0.2;
    this.lap.set(this.lapText ? this.lapText : timing.running ? `Lap ${timing.lap}` : 'Out lap');
    this.mission.set(this.missionText);
    this.notice.attr('tone', this.messageTime > 0 ? this.tone : 'warn');
    this.notice.set(this.messageTime > 0 ? this.message : car.inPitLane ? (this.root.classList.contains('automatic') ? '' : 'Pit limiter') : this.advice ? this.advice : timing.running && !timing.lapValid ? 'Lap deleted: track limits' : '');
  }
}
