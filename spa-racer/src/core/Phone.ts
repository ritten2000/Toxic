/** Chrome's offer to install the page; not yet part of the DOM types. */
interface InstallOffer extends Event {
  prompt(): Promise<unknown>;
}

const PULSE = { kerb: 14, gear: 9, dip: 22, limit: 6 } as const;
/** Quiet time after a pulse, ms, so that a long kerb rattles instead of humming. */
const PULSE_GAP = 85;

/** Everything that makes the page behave like an app on a phone: screen on, full screen, vibration, icon and offline use. */
export class Phone {
  /** Off when the player does not want it. */
  vibration = true;
  /** Android only: Safari has no vibration for web pages. */
  readonly canVibrate = 'vibrate' in navigator && window.matchMedia('(pointer: coarse)').matches;
  /** Called when the browser offers to install the game. */
  onOffer: (() => void) | null = null;

  private offer: InstallOffer | null = null;
  private lock: WakeLockSentinel | null = null;
  private wanted = false;
  private lastPulse = 0;

  constructor() {
    window.addEventListener('beforeinstallprompt', (event) => {
      event.preventDefault();
      this.offer = event as InstallOffer;
      this.onOffer?.();
    });
    // A native shell brings its own files, so it needs no offline copy.
    if (import.meta.env.PROD && 'serviceWorker' in navigator && !('Capacitor' in window)) {
      navigator.serviceWorker.register(`${import.meta.env.BASE_URL}sw.js`).catch((error: unknown) => console.warn('No offline copy:', error));
    }
  }

  /** Started from its own icon, without browser bars. */
  get installed(): boolean {
    return 'Capacitor' in window || (navigator as Navigator & { standalone?: boolean }).standalone === true
      || window.matchMedia('(display-mode: standalone), (display-mode: fullscreen)').matches;
  }

  /** How the icon gets on the home screen: by Chrome's own dialog, by hand on an iPhone or iPad, or not at all. */
  get installBy(): 'dialog' | 'hand' | null {
    if (this.installed) return null;
    if (this.offer) return 'dialog';
    const apple = /iPhone|iPad|iPod/.test(navigator.userAgent) || (navigator.userAgent.includes('Macintosh') && navigator.maxTouchPoints > 1);
    return apple ? 'hand' : null;
  }

  install(): void {
    void this.offer?.prompt();
    this.offer = null;
  }

  /** Keeps the screen on: tilting is no touch, so a phone would dim halfway round the lap. */
  async awake(on: boolean): Promise<void> {
    this.wanted = on;
    if (!on) {
      const held = this.lock;
      this.lock = null;
      await held?.release();
      return;
    }
    if (!('wakeLock' in navigator) || (this.lock && !this.lock.released)) return;
    try {
      const lock = await navigator.wakeLock.request('screen');
      // The game may have been paused, or have asked twice, in the meantime.
      if (!this.wanted || (this.lock && !this.lock.released)) await lock.release();
      else this.lock = lock;
    } catch {
      // Refused, for example in low power mode: the phone keeps its own rules.
    }
  }

  /** Android: hides the browser and holds the picture in landscape. Must run inside a tap. An iPhone needs the icon for this. */
  async fill(): Promise<void> {
    if (this.installed || document.fullscreenElement || !document.fullscreenEnabled) return;
    try {
      await document.documentElement.requestFullscreen({ navigationUI: 'hide' });
      await (screen.orientation as ScreenOrientation & { lock?: (to: string) => Promise<void> }).lock?.('landscape');
    } catch {
      // Not allowed here: the game also works inside the browser.
    }
  }

  /** A short tick for a kerb, a gear change or a dip that presses the car down. */
  tick(kind: keyof typeof PULSE): void {
    this.pulse(PULSE[kind], PULSE_GAP);
  }

  /** A blow against a barrier or another car, longer the harder it is. */
  bump(strength: number): void {
    this.pulse(Math.min(110, 25 + strength * 9), 160);
  }

  private pulse(length: number, gap: number): void {
    if (!this.vibration || !this.canVibrate) return;
    const now = performance.now();
    if (now - this.lastPulse < gap) return;
    this.lastPulse = now;
    navigator.vibrate(length);
  }
}
