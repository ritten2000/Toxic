import { formatTime, type LapTiming } from '../physics/LapTiming.ts';
import { LIVERIES, QUICK_LIVERIES, type LiveryId } from '../cars/Liveries.ts';
import type { VehiclePhysics } from '../physics/VehiclePhysics.ts';
import type { InputManager } from '../controls/InputManager.ts';
import type { SpaSpline } from '../track/SpaSpline.ts';
import { icon, PEDALS } from './icons.ts';

/** Thumb travel from centre to full lock, in CSS pixels. */
const STEER_REACH = 54;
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

export class HUD {
  readonly root: HTMLElement;
  private readonly speed: Field;
  private readonly gear: Field;
  private readonly gearSuffix: Field;
  private readonly drsPad: Field;
  private readonly lap: Field;
  private readonly time: Field;
  private readonly delta: Field;
  private readonly notice: Field;
  private readonly counter: Field;
  private readonly reflectionLabel: Field;
  private readonly liveryButtons: HTMLButtonElement[] = [];
  /** Set by the game; called by the livery buttons and by keys 1, 2 and 3. */
  onLivery: (id: LiveryId) => void = () => undefined;
  /** Set by the game; called when the reflection toggle is pressed. */
  onReflections: () => void = () => undefined;
  private readonly mapCar: SVGCircleElement;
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
  /** Standing advice, shown when there is no message. */
  advice = '';
  private readonly mapField: SVGCircleElement[] = [];
  private readonly map: SVGSVGElement;
  private messageTime = 0;

  constructor(parent: HTMLElement, spline: SpaSpline, input: InputManager) {
    this.root = el('div', 'hud', parent);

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
    svg.setAttribute('viewBox', `${x0 - 70} ${z0 - 70} ${x1 - x0 + 140} ${z1 - z0 + 140}`);
    const path = document.createElementNS(svg.namespaceURI, 'path') as SVGPathElement;
    path.setAttribute('d', `${d}Z`);
    this.mapCar = document.createElementNS(svg.namespaceURI, 'circle') as SVGCircleElement;
    this.mapCar.setAttribute('r', '46');
    this.mapGhost = document.createElementNS(svg.namespaceURI, 'circle') as SVGCircleElement;
    this.mapGhost.setAttribute('r', '40');
    this.mapGhost.setAttribute('class', 'rival');
    this.mapGhost.style.display = 'none';
    svg.append(path, this.mapGhost, this.mapCar);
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

    const liveries = el('div', 'liveries', this.root);
    liveries.setAttribute('role', 'group');
    liveries.setAttribute('aria-label', 'Livery');
    QUICK_LIVERIES.forEach((id, i) => {
      const l = LIVERIES[id];
      const b = el('button', '', liveries);
      const chip = el('span', '', b, String(i + 1));
      chip.style.background = l.coats.body.color;
      chip.style.borderColor = l.coats.accent.color;
      b.setAttribute('aria-label', l.name);
      b.title = l.name;
      b.addEventListener('click', () => {
        this.onLivery(id);
        b.blur();
      });
      this.liveryButtons.push(b);
    });
    window.addEventListener('keydown', (e) => {
      const id = QUICK_LIVERIES[['Digit1', 'Digit2', 'Digit3'].indexOf(e.code)];
      if (id && !e.repeat && !this.root.hidden && !(e.target instanceof HTMLSelectElement)) this.onLivery(id);
    });

    this.notice = new Field(el('div', 'notice', this.root));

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
    this.drsPad = this.buildTouch(input);
  }

  /** Slim marks with much larger invisible hit areas, so the road stays in view. Returns the DRS button. */
  private buildTouch(input: InputManager): Field {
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
    for (const [name, label] of [['brake', 'Brake'], ['throttle', 'Accelerator']] as const) {
      const pedal = el('button', `pedal-zone ${name}-pad`, touch);
      pedal.innerHTML = PEDALS[name];
      pedal.setAttribute('aria-label', label);
      hold(pedal, (on) => (input.touch[name] = on ? 1 : 0));
    }
    const tools = el('div', 'tools', touch);
    for (const [name, action, label] of [['reset', 'reset', 'Back to track'], ['camera', 'camera', 'Change camera'], ['pause', 'pause', 'Pause']] as const) {
      const b = el('button', '', tools);
      b.innerHTML = icon(name);
      b.setAttribute('aria-label', label);
      b.addEventListener('click', () => input.emit(action));
    }
    return new Field(drs);
  }

  /** Shows a message over the road for a few seconds. */
  announce(text: string, seconds = 6, tone: 'warn' | 'good' | 'info' = 'warn'): void {
    this.message = text;
    this.tone = tone;
    this.messageTime = seconds;
    this.slowTimer = 0;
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
  setField(i: number, count: number, x: number, z: number, colour: string): void {
    while (this.mapField.length < count) {
      const dot = document.createElementNS('http://www.w3.org/2000/svg', 'circle');
      dot.setAttribute('r', '34');
      this.map.insertBefore(dot, this.mapGhost);
      this.mapField.push(dot);
    }
    const dot = this.mapField[i];
    if (!dot) return;
    dot.style.fill = colour;
    dot.setAttribute('cx', x.toFixed(0));
    dot.setAttribute('cy', z.toFixed(0));
  }

  clearField(): void {
    for (const dot of this.mapField.splice(0)) dot.remove();
  }

  setCounter(fps: number, calls: number, instances: number): void {
    this.counter.set(`${fps.toFixed(0)} fps\n${calls} draw calls\n${instances.toLocaleString('en')} instances`);
  }

  setLivery(id: LiveryId): void {
    this.liveryButtons.forEach((b, i) => b.setAttribute('aria-pressed', String(QUICK_LIVERIES[i] === id)));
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
    const drs = car.drsOpen ? 'open' : car.drsAvailable ? 'ready' : 'off';
    this.drsPad.attr('state', drs);

    this.time.set(timing.running ? formatTime(timing.time) : '0:00.000');
    this.time.attr('valid', timing.lapValid ? 'yes' : 'no');
    const delta = gap ?? timing.delta;
    this.delta.set(gap !== null || timing.hasDelta ? `${delta >= 0 ? '+' : '−'}${Math.abs(delta).toFixed(2)}` : '');
    this.delta.attr('sign', delta >= 0 ? 'plus' : 'minus');
    this.mapCar.setAttribute('cx', car.pose.x.toFixed(0));
    this.mapCar.setAttribute('cy', car.pose.z.toFixed(0));

    this.messageTime = Math.max(0, this.messageTime - dt);
    if (this.shareTime > 0) {
      this.shareTime -= dt;
      if (this.shareTime <= 0) this.shareButton.hidden = true;
    }
    this.slowTimer -= dt;
    if (this.slowTimer > 0) return;
    this.slowTimer = 0.2;
    this.lap.set(this.lapText ? this.lapText : timing.running ? `Lap ${timing.lap}` : 'Out lap');
    this.notice.attr('tone', this.messageTime > 0 ? this.tone : 'warn');
    this.notice.set(this.messageTime > 0 ? this.message : car.inPitLane ? 'Pit limiter' : this.advice ? this.advice : timing.running && !timing.lapValid ? 'Lap deleted: track limits' : '');
  }
}
