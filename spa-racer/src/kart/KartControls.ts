import { MathUtils } from 'three';
import { GyroController } from '../controls/GyroController.ts';
import type { SteerMode } from '../controls/InputManager.ts';
import type { KartInput } from './Kart.ts';

export type KartAction = 'camera' | 'pause' | 'reset' | 'menu';

const ACTIONS: Readonly<Record<string, KartAction>> = { KeyC: 'camera', KeyP: 'pause', Escape: 'pause', KeyR: 'reset' };
const PREVENT = new Set(['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space']);

const approach = (value: number, target: number, step: number): number => (value < target ? Math.min(target, value + step) : Math.max(target, value - step));

/** Keys, thumbs and tilt as one input for the kart. */
export class KartControls {
  readonly state: KartInput = { steer: 0, throttle: 0, brake: 0, slide: false, flip: false };
  readonly touch = { steer: 0, throttle: 0, brake: 0 };
  readonly gyro = new GyroController();
  /** Set by the button that comes up in the air, and taken by the next step. */
  flip = false;
  /** The thumb is on the trigger in the shooting gallery. */
  fire = false;
  /** In there the space bar shoots, and does not slide. */
  armed = false;
  mode: SteerMode = 'touch';
  onAction: (action: KartAction) => void = () => undefined;
  private readonly keys = new Set<string>();
  private keySteer = 0;

  constructor() {
    window.addEventListener('keydown', (e) => {
      if (e.target instanceof HTMLInputElement) return;
      if (PREVENT.has(e.code)) e.preventDefault();
      const action = ACTIONS[e.code];
      if (action && !e.repeat) this.onAction(action);
      this.keys.add(e.code);
    });
    window.addEventListener('keyup', (e) => this.keys.delete(e.code));
    window.addEventListener('blur', () => this.keys.clear());
  }

  private down(...codes: string[]): boolean {
    return codes.some((c) => this.keys.has(c));
  }

  /** Lets go of everything, for instance when a sheet opens. */
  release(): void {
    this.keys.clear();
    this.fire = false;
    this.touch.steer = this.touch.throttle = this.touch.brake = 0;
  }

  get tilting(): boolean {
    return this.mode === 'tilt' && this.gyro.status === 'active';
  }

  /** The trigger, by thumb or by key. */
  get firing(): boolean {
    return this.fire || this.down('Space');
  }

  update(dt: number, speed: number): KartInput {
    const { state: s, touch } = this;
    const want = (this.down('ArrowRight', 'KeyD') ? 1 : 0) - (this.down('ArrowLeft', 'KeyA') ? 1 : 0);
    const rate = want === 0 ? 8 : Math.sign(want) !== Math.sign(this.keySteer) ? 11 : 5;
    this.keySteer = approach(this.keySteer, want, rate * dt);
    // A kart answers more directly than the big car, so the calm part in the middle stays small.
    const analog = this.tilting ? GyroController.shape(this.gyro.value, speed * 0.5) : touch.steer;
    s.steer = MathUtils.clamp(this.keySteer + analog, -1, 1);
    s.throttle = Math.max(this.down('ArrowUp', 'KeyW') ? 1 : 0, touch.throttle);
    s.brake = Math.max(this.down('ArrowDown', 'KeyS') ? 1 : 0, touch.brake);
    s.slide = !this.armed && this.down('Space');
    s.flip = this.flip;
    this.flip = false;
    return s;
  }
}
