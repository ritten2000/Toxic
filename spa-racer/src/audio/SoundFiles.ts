/** Everything the game knows about its sound files goes to the console, so that silence can be explained. */
export function tell(text: string): void {
  console.log(`[Audio] ${text}`);
}

export function complain(text: string, reason?: unknown): void {
  if (reason === undefined) console.error(`[Audio] ${text}`);
  else console.error(`[Audio] ${text}`, reason);
}

/** Copies of one element that wait for their turn; a phone gives only so many players to a page. */
const SPARE = 3;

/** One sound that plays through an ordinary audio element. */
export class Clip {
  /** Loudness before the volume of the game. */
  gain: number;
  private readonly element: HTMLAudioElement;
  private readonly done: () => void;
  private readonly timer: ReturnType<typeof setInterval>;
  over = false;

  constructor(element: HTMLAudioElement, start: number, length: number, gain: number, loop: boolean, done: () => void) {
    this.element = element;
    this.gain = gain;
    this.done = done;
    // Without this a phone keeps the pitch of an engine that runs faster.
    element.preservesPitch = false;
    element.currentTime = start;
    this.timer = setInterval(() => {
      if (element.currentTime < start + length) return;
      if (loop) element.currentTime = start;
      else this.stop();
    }, 25);
  }

  /** `master` is the volume of the game. An iPhone ignores the volume of an element, so silence is a mute there. */
  set(master: number, rate = 1): void {
    const { element } = this;
    const loud = Math.min(1, Math.max(0, this.gain * master));
    element.volume = loud;
    element.muted = loud < 0.01;
    element.playbackRate = Math.min(4, Math.max(0.25, rate));
  }

  hold(on: boolean): void {
    if (this.over) return;
    if (on) this.element.pause();
    else this.element.play().catch((error: unknown) => complain('A sound could not go on.', error));
  }

  stop(): void {
    if (this.over) return;
    this.over = true;
    clearInterval(this.timer);
    this.element.pause();
    this.done();
  }
}

/** The plain way to play a file, `new Audio()`, for when Web Audio does not work. Copies let sounds overlap. */
export class PlainSound {
  private readonly name: string;
  private readonly base: HTMLAudioElement;
  private readonly free: HTMLAudioElement[] = [];

  constructor(name: string, url: string) {
    this.name = name;
    this.base = new Audio(url);
    this.base.preload = 'auto';
    this.base.addEventListener('error', () => complain(`${name} cannot be played by an audio element either: ${this.base.error?.message || 'not found'}`));
  }

  private copy(): HTMLAudioElement {
    return this.free.pop() ?? (this.base.cloneNode() as HTMLAudioElement);
  }

  /** Inside a tap: a phone only lets an element play later if it has played in a tap before. */
  prime(): void {
    while (this.free.length < SPARE) {
      const element = this.base.cloneNode() as HTMLAudioElement;
      element.muted = true;
      this.free.push(element);
      element.play().then(() => {
        // It may have been taken for a real sound meanwhile.
        if (this.free.includes(element)) element.pause();
      }, () => undefined);
    }
  }

  play(start: number, length: number, gain: number, master: number, loop = false): Clip {
    const element = this.copy();
    const clip = new Clip(element, start, length, gain, loop, () => {
      if (this.free.length < SPARE) this.free.push(element);
    });
    clip.set(master);
    element.play().then(() => {
      if (!loop) tell(`played from ${this.name} by an audio element, at ${start.toFixed(1)} s`);
    }, (error: unknown) => {
      complain(`${this.name} was not allowed to play.`, error);
      clip.stop();
    });
    return clip;
  }
}

export type FileState = 'waiting' | 'loading' | 'ready' | 'plain' | 'missing';

/** One file in public/audio: fetched, decoded, and kept as it came for the plain way. */
export class SoundFile {
  readonly name: string;
  state: FileState = 'waiting';
  buffer: AudioBuffer | null = null;
  private readonly channels: number;
  private readonly rate: number;
  private readonly stamp: string;
  private blob: Blob | null = null;
  private coming: Promise<AudioBuffer | null> = Promise.resolve(null);
  private simple: PlainSound | null = null;

  /**
   * Decoding at a lower rate than that of the phone saves memory. The stamp belongs to the content: places in a recording
   * are of no use with an older copy that the browser has kept.
   */
  constructor(name: string, channels: number, rate: number, stamp = '') {
    this.name = name;
    this.channels = channels;
    this.rate = rate;
    this.stamp = stamp;
  }

  get url(): string {
    return `${import.meta.env.BASE_URL}audio/${this.name}${this.stamp && `?v=${this.stamp}`}`;
  }

  /** The same file for an audio element; made when it is first needed. */
  get plain(): PlainSound {
    return (this.simple ??= new PlainSound(this.name, this.blob ? URL.createObjectURL(this.blob) : this.url));
  }

  /** Fetches the file once; after a failure the next call tries again. */
  load(): Promise<AudioBuffer | null> {
    if (this.state === 'waiting' || this.state === 'missing') this.coming = this.bring();
    return this.coming;
  }

  private async bring(): Promise<AudioBuffer | null> {
    this.state = 'loading';
    if (!this.blob) try {
      const response = await fetch(this.url);
      if (!response.ok) throw new Error(response.status === 404 ? 'not found (404)' : `the server said ${response.status}`);
      const file = await response.arrayBuffer();
      this.blob = new Blob([file], { type: this.name.endsWith('.wav') ? 'audio/wav' : 'audio/mpeg' });
    } catch (error) {
      this.state = 'missing';
      complain(`${this.name} was not loaded from ${this.url}`, error);
      return null;
    }
    const { blob } = this;
    if (!blob) return null;
    const kilobytes = Math.round(blob.size / 1024);
    try {
      this.buffer = await this.decode(blob);
      this.state = 'ready';
      tell(`${this.name} loaded: ${kilobytes} kB, ${this.buffer.duration.toFixed(1)} s`);
    } catch (error) {
      this.state = 'plain';
      complain(`${this.name} arrived (${kilobytes} kB) but could not be decoded; an audio element plays it instead.`, error);
    }
    return this.buffer;
  }

  private async decode(blob: Blob): Promise<AudioBuffer> {
    // Not every phone decodes at every rate; 44.1 kHz always works. Decoding empties what it is given.
    try {
      return await new OfflineAudioContext(this.channels, 1, this.rate).decodeAudioData(await blob.arrayBuffer());
    } catch {
      return new OfflineAudioContext(this.channels, 1, 44_100).decodeAudioData(await blob.arrayBuffer());
    }
  }

  /** Gives back the memory of a long recording; the next `load` decodes it again. */
  forget(): void {
    if (this.state !== 'ready') return;
    this.buffer = null;
    this.coming = Promise.resolve(null);
    this.state = 'waiting';
  }
}
