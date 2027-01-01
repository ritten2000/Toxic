import type GUI from 'three/examples/jsm/libs/lil-gui.module.min.js';
import { FEEL, FEEL_DEFAULTS, saveFeel, type FeelKey } from './KartFeel.ts';

type Row = readonly [key: FeelKey, name: string, from: number, to: number, step: number];
const FOLDERS: readonly (readonly [string, readonly Row[]])[] = [
  ['Speed', [['top', 'Top speed (m/s)', 15, 30, 0.5], ['from', 'Effects from (share)', 0, 0.95, 0.01]]],
  ['Angle of view', [['fovSlow', 'Standing still', 50, 80, 1], ['fovFast', 'Flat out', 65, 105, 1], ['fovEase', 'Smoothing (1/s)', 0.5, 15, 0.1]]],
  ['Camera', [['lag', 'Lag', 0, 0.5, 0.01], ['lagTime', 'Lag time (s)', 0.1, 1.5, 0.05], ['roll', 'Roll (degrees)', 0, 10, 0.1], ['ground', 'Feels the road', 0, 2.5, 0.05], ['shakeBoost', 'Shake: push', 0, 1, 0.01], ['shakeKerb', 'Shake: kerb', 0, 1, 0.01]]],
  ['Lens', [['lines', 'Speed lines', 0, 1, 0.01], ['radial', 'Radial blur', 0, 1, 0.01], ['shutter', 'Motion blur (ms)', 0, 50, 1], ['grade', 'Colour grade', 0, 2, 0.05]]],
  ['Particles and road', [['grit', 'Dust, sparks, rubber', 0, 2, 0.05], ['wind', 'Wind streaks', 0, 2, 0.05], ['marks', 'Road markings', 0, 1, 0.05]]],
  ['Sound', [['air', 'Wind: loudness', 0, 3, 0.05], ['hiss', 'Wind: tone', 0, 2, 0.05], ['open', 'Exhaust opens', 0, 1, 0.05]]],
];

export interface TuningHost {
  /** The kart drives itself, so that both hands are free for the panel. */
  readonly drive: boolean;
  setDrive(on: boolean): void;
  readonly info: () => string;
}

/** The panel to tune the feel of speed while driving. It is only loaded when somebody asks for it. */
export class KartTuning {
  private readonly gui: GUI;
  private readonly clock: number;

  private constructor(gui: GUI, clock: number) {
    this.gui = gui;
    this.clock = clock;
  }

  static async open(host: TuningHost, closed: () => void): Promise<KartTuning> {
    const { default: Gui } = await import('three/examples/jsm/libs/lil-gui.module.min.js');
    const gui = new Gui({ title: 'Speed feel', width: Math.min(270, innerWidth * 0.42) });
    gui.domElement.classList.add('tuning');
    // Keys and fingers on the panel are not for the kart.
    for (const type of ['keydown', 'keyup', 'pointerdown', 'touchstart']) gui.domElement.addEventListener(type, (e) => e.stopPropagation());
    const state = {
      drive: host.drive,
      info: '',
      copy: (): void => void navigator.clipboard?.writeText(JSON.stringify(FEEL, null, 2)).catch(() => undefined),
      reset: (): void => {
        Object.assign(FEEL, FEEL_DEFAULTS);
        for (const controller of gui.controllersRecursive()) controller.updateDisplay();
        saveFeel();
      },
      close: (): void => {
        panel.close();
        closed();
      },
    };
    gui.add(state, 'info').name('Now').disable().listen();
    gui.add(state, 'drive').name('Drives itself').onChange(() => host.setDrive(state.drive));
    for (const [title, rows] of FOLDERS) {
      const folder = gui.addFolder(title);
      for (const [key, name, from, to, step] of rows) folder.add(FEEL, key, from, to, step).name(name);
      if (title !== 'Lens') folder.close();
    }
    gui.add(state, 'copy').name('Copy the values');
    gui.add(state, 'reset').name('Back to the defaults');
    gui.add(state, 'close').name('Close');
    gui.onFinishChange(saveFeel);
    const clock = window.setInterval(() => (state.info = host.info()), 200);
    const panel = new KartTuning(gui, clock);
    return panel;
  }

  close(): void {
    window.clearInterval(this.clock);
    this.gui.destroy();
  }
}
