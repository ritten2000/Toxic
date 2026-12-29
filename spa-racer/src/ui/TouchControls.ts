import { pedalPressure } from '../controls/InputManager.ts';
import { PEDALS } from './icons.ts';

/** What the on-screen controls write. */
export interface TouchState {
  steer: number;
  throttle: number;
  brake: number;
}

/** Pixels from the middle of the slider to full lock. */
const STEER_REACH = 54;

function node<K extends keyof HTMLElementTagNameMap>(tag: K, className: string, parent: HTMLElement, text = ''): HTMLElementTagNameMap[K] {
  const made = document.createElement(tag);
  if (className) made.className = className;
  made.textContent = text;
  parent.appendChild(made);
  return made;
}

/** Calls `set` when a thumb lands on the element and when it leaves the glass, wherever it is by then. */
export function hold(element: HTMLElement, set: (on: boolean) => void): void {
  const off = (): void => {
    element.classList.remove('on');
    set(false);
  };
  element.addEventListener('pointerdown', (e) => {
    e.preventDefault();
    element.setPointerCapture(e.pointerId);
    element.classList.add('on', 'used');
    set(true);
  });
  element.addEventListener('pointerup', off);
  element.addEventListener('pointercancel', off);
}

/** The slider for the left thumb. */
export function buildSteer(parent: HTMLElement, touch: TouchState): void {
  const wheel = node('div', 'steer', parent);
  const knob = node('i', '', node('span', 'rail', wheel));
  const steer = (e: PointerEvent): void => {
    const r = wheel.getBoundingClientRect();
    const v = Math.max(-1, Math.min(1, (e.clientX - r.left - r.width / 2) / STEER_REACH));
    // Mild expo gives finer control near the centre.
    touch.steer = Math.sign(v) * Math.abs(v) ** 1.35;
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
    touch.steer = 0;
    knob.style.transform = '';
  };
  wheel.addEventListener('pointerup', release);
  wheel.addEventListener('pointercancel', release);
}

/** A wide zone for a thumb: full pressure where it lands, less when it slides down. */
export function buildPedal(parent: HTMLElement, name: 'brake' | 'throttle', label: string, touch: TouchState): HTMLButtonElement {
  const pedal = node('button', `pedal-zone ${name}-pad`, parent);
  pedal.innerHTML = PEDALS[name];
  pedal.setAttribute('aria-label', label);
  node('i', 'thumb', pedal);
  const caption = node('b', 'pedal-name', pedal, label);
  let landed = 0;
  const press = (pressure: number): void => {
    touch[name] = pressure;
    pedal.style.setProperty('--press', pressure.toFixed(2));
    const text = pressure > 0 ? `${Math.round(pressure * 100)}%` : label;
    if (caption.textContent !== text) caption.textContent = text;
  };
  hold(pedal, (on) => press(on ? 1 : 0));
  pedal.addEventListener('pointerdown', (e) => (landed = e.clientY));
  pedal.addEventListener('pointermove', (e) => {
    if (pedal.hasPointerCapture(e.pointerId)) press(pedalPressure(e.clientY - landed, window.innerHeight - landed));
  });
  return pedal;
}
