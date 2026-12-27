import { formatTime, type LapTiming } from '../physics/LapTiming.ts';
import { WHEELS, type VehiclePhysics } from '../physics/VehiclePhysics.ts';
import type { InputManager } from '../controls/InputManager.ts';
import type { SpaSpline } from '../track/SpaSpline.ts';
import type { WeatherSystem } from '../weather/WeatherSystem.ts';
import { icon, PEDALS } from './icons.ts';

const LEDS = 15;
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
  private readonly leds: HTMLElement[] = [];
  private readonly drs: Field;
  private readonly drsPad: Field;
  private readonly lap: Field;
  private readonly time: Field;
  private readonly delta: Field;
  private readonly last: Field;
  private readonly best: Field;
  private readonly sectors: Field[] = [];
  private readonly weather: Field;
  private readonly fps: Field;
  private readonly notice: Field;
  private readonly tyres: { cell: HTMLElement; temp: Field; wear: HTMLElement }[] = [];
  private readonly mapCar: SVGCircleElement;
  private readonly throttleBar: HTMLElement;
  private readonly brakeBar: HTMLElement;
  private litLeds = -1;
  private slowTimer = 0;
  private message = '';
  private messageTime = 0;

  constructor(parent: HTMLElement, spline: SpaSpline, input: InputManager) {
    this.root = el('div', 'hud', parent);

    const timing = el('div', 'timing', this.root);
    const head = el('div', 'timing-head', timing);
    this.lap = new Field(el('span', 'lap', head));
    this.delta = new Field(el('span', 'delta', head));
    this.time = new Field(el('div', 'time', timing));
    const row = el('div', 'sectors', timing);
    for (let i = 0; i < 3; i++) this.sectors.push(new Field(el('span', 'sector', row, `S${i + 1}`)));
    const laps = el('div', 'laps', timing);
    el('span', 'k', laps, 'Last');
    this.last = new Field(el('span', 'v', laps));
    el('span', 'k', laps, 'Best');
    this.best = new Field(el('span', 'v', laps));

    const status = el('div', 'status', this.root);
    this.weather = new Field(el('span', 'weather', status));
    this.fps = new Field(el('span', 'fps', status));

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
    svg.append(path, this.mapCar);
    this.root.appendChild(svg);

    this.notice = new Field(el('div', 'notice', this.root));

    const dash = el('div', 'dash', this.root);
    const strip = el('div', 'leds', dash);
    for (let i = 0; i < LEDS; i++) this.leds.push(el('i', i < 5 ? 'g' : i < 10 ? 'r' : 'b', strip));
    const main = el('div', 'dash-main', dash);
    const pedals = el('div', 'pedals', main);
    this.brakeBar = el('b', 'brake', el('span', 'pedal', pedals));
    this.throttleBar = el('b', 'throttle', el('span', 'pedal', pedals));
    const gear = el('div', 'gear', main);
    this.gear = new Field(el('span', '', gear));
    this.gearSuffix = new Field(el('i', 'ordinal', gear));
    const sp = el('div', 'speed', main);
    this.speed = new Field(el('span', 'num', sp));
    el('span', 'unit', sp, 'km/h');
    this.drs = new Field(el('div', 'drs', main, 'DRS'));
    const tyres = el('div', 'tyres', main);
    for (const name of WHEELS) {
      const cell = el('div', 'tyre', tyres);
      cell.title = name;
      const wear = el('b', '', cell);
      this.tyres.push({ cell, temp: new Field(el('span', '', cell)), wear });
    }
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
    for (const [name, action, label] of [['reset', 'reset', 'Back to track'], ['camera', 'camera', 'Change camera']] as const) {
      const b = el('button', '', tools);
      b.innerHTML = icon(name);
      b.setAttribute('aria-label', label);
      b.addEventListener('click', () => input.emit(action));
    }
    return new Field(drs);
  }

  /** Shows a message over the road for a few seconds. */
  announce(text: string, seconds = 6): void {
    this.message = text;
    this.messageTime = seconds;
    this.slowTimer = 0;
  }

  update(dt: number, car: VehiclePhysics, timing: LapTiming, weather: WeatherSystem, fps: number): void {
    this.speed.set(String(Math.round(Math.abs(car.u) * 3.6)));
    const gear = car.u < -0.5 ? 'R' : car.speed < 0.3 && car.throttle < 0.05 ? 'N' : String(car.gear);
    this.gear.set(gear);
    this.gearSuffix.set(ORDINALS[gear] ?? (gear === 'R' || gear === 'N' ? '' : 'th'));
    const lit = Math.round(Math.max(0, Math.min(1, (car.rpm - 8200) / 3500)) * LEDS);
    if (lit !== this.litLeds) {
      this.litLeds = lit;
      this.leds.forEach((l, i) => l.classList.toggle('on', i < lit));
    }
    this.throttleBar.style.transform = `scaleY(${car.throttle.toFixed(2)})`;
    this.brakeBar.style.transform = `scaleY(${car.brake.toFixed(2)})`;
    const drs = car.drsOpen ? 'open' : car.drsAvailable ? 'ready' : 'off';
    this.drs.attr('state', drs);
    this.drsPad.attr('state', drs);

    this.time.set(timing.running ? formatTime(timing.time) : '0:00.000');
    this.time.attr('valid', timing.lapValid ? 'yes' : 'no');
    this.delta.set(timing.hasDelta ? `${timing.delta >= 0 ? '+' : '−'}${Math.abs(timing.delta).toFixed(2)}` : '');
    this.delta.attr('sign', timing.delta >= 0 ? 'plus' : 'minus');
    this.mapCar.setAttribute('cx', car.pose.x.toFixed(0));
    this.mapCar.setAttribute('cy', car.pose.z.toFixed(0));

    this.messageTime = Math.max(0, this.messageTime - dt);
    this.slowTimer -= dt;
    if (this.slowTimer > 0) return;
    this.slowTimer = 0.2;
    this.lap.set(timing.running ? `Lap ${timing.lap}` : 'Out lap');
    this.last.set(formatTime(timing.lastLap));
    this.best.set(formatTime(timing.bestLap));
    for (let i = 0; i < 3; i++) {
      const t = timing.sectors[i as 0 | 1 | 2];
      this.sectors[i]!.set(t > 0 ? t.toFixed(3) : `S${i + 1}`);
      this.sectors[i]!.attr('c', timing.sectorColour[i as 0 | 1 | 2]);
    }
    this.weather.set(weather.label);
    this.weather.attr('state', weather.state);
    this.fps.set(`${Math.round(fps)} fps`);
    this.notice.set(this.messageTime > 0 ? this.message : car.inPitLane ? 'Pit limiter' : timing.running && !timing.lapValid ? 'Lap deleted: track limits' : '');
    for (let i = 0; i < 4; i++) {
      const w = car.wheels[i]!;
      const ui = this.tyres[i]!;
      ui.temp.set(`${Math.round(w.tyreTemp)}°`);
      // Blue when cold, green in the window, red when overheating.
      const hue = Math.max(0, Math.min(215, 215 - (w.tyreTemp - 40) * 2));
      ui.cell.style.setProperty('--tyre', `hsl(${hue} 72% 46%)`);
      ui.wear.style.transform = `scaleY(${(1 - w.wear).toFixed(2)})`;
    }
  }
}
