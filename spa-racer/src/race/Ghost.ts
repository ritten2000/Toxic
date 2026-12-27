import { isLiveryId, type LiveryId } from '../cars/Liveries.ts';
import type { SpaSpline } from '../track/SpaSpline.ts';
import type { WeatherId } from '../weather/WeatherSystem.ts';

/** Seconds between two stored samples. The curve in between is a cubic, so five per second is plenty. */
const STEP = 0.2;
/** Stored resolution: metres along the lap, metres sideways, radians. */
const QUANTUM = { s: 0.1, lat: 0.05, yaw: 0.02 } as const;
const VERSION = 1;
const MIN_TIME = 60;
const MAX_TIME = 900;
const MAX_BYTES = 64 * 1024;
export const MAX_NAME = 16;
/** Order is part of the link format: only ever append. */
const WEATHER_CODES: readonly WeatherId[] = ['dry', 'drizzle', 'heavy', 'drying'];

export interface GhostPose {
  s: number;
  lat: number;
  /** Heading relative to the track. */
  yaw: number;
}

export interface Ghost {
  readonly time: number;
  readonly weather: WeatherId;
  readonly livery: LiveryId;
  /** Chosen by the driver, may be empty. Untrusted text: only ever show it through textContent. */
  readonly name: string;
  readonly s: Float32Array;
  readonly lat: Float32Array;
  readonly yaw: Float32Array;
}

const sampleTime = (g: Ghost, i: number): number => (i >= g.s.length - 1 ? g.time : i * STEP);

/** Position on the lap at time t, by cubic interpolation. */
export function ghostAt(g: Ghost, t: number, out: GhostPose): GhostPose {
  const last = g.s.length - 1;
  const time = Math.min(Math.max(t, 0), g.time);
  const i = Math.min(Math.floor(time / STEP), last - 1);
  const t0 = sampleTime(g, i);
  const h = sampleTime(g, i + 1) - t0;
  const u = h > 0 ? (time - t0) / h : 0;
  const before = Math.max(0, i - 1);
  const after = Math.min(last, i + 2);
  const wide0 = sampleTime(g, i + 1) - sampleTime(g, before);
  const wide1 = sampleTime(g, after) - t0;
  const cubic = (v: Float32Array): number => {
    const a = v[i]!;
    const b = v[i + 1]!;
    const m0 = ((b - v[before]!) / wide0) * h;
    const m1 = ((v[after]! - a) / wide1) * h;
    const u2 = u * u;
    const u3 = u2 * u;
    return (2 * u3 - 3 * u2 + 1) * a + (u3 - 2 * u2 + u) * m0 + (3 * u2 - 2 * u3) * b + (u3 - u2) * m1;
  };
  out.s = cubic(g.s);
  out.lat = cubic(g.lat);
  out.yaw = cubic(g.yaw);
  return out;
}

/** When the ghost first reached this distance; the gap is your own time minus this. */
export function ghostTimeAt(g: Ghost, s: number): number {
  for (let i = 1; i < g.s.length; i++) {
    const b = g.s[i]!;
    if (b < s) continue;
    const a = g.s[i - 1]!;
    const f = b > a ? Math.max(0, (s - a) / (b - a)) : 1;
    return sampleTime(g, i - 1) + f * (sampleTime(g, i) - sampleTime(g, i - 1));
  }
  return g.time;
}

/** Samples one lap at a time in track coordinates. */
export class GhostRecorder {
  private readonly spline: SpaSpline;
  private s: number[] = [];
  private lat: number[] = [];
  private yaw: number[] = [];
  private active = false;
  private t = 0;
  private wrapped = 0;
  private now: GhostPose = { s: 0, lat: 0, yaw: 0 };

  constructor(spline: SpaSpline) {
    this.spline = spline;
  }

  cancel(): void {
    this.active = false;
  }

  /** The car has just crossed the line, `over` seconds ago. */
  begin(over: number, s: number, lat: number, yaw: number): void {
    this.active = true;
    this.t = over;
    this.wrapped = s;
    this.now = { s, lat, yaw };
    this.s = [0];
    this.lat = [lat];
    this.yaw = [yaw];
  }

  record(t: number, s: number, lat: number, yaw: number): void {
    if (!this.active) return;
    const next: GhostPose = {
      s: this.now.s + this.spline.delta(this.wrapped, s),
      lat,
      // Keep the angle continuous through a full spin.
      yaw: this.now.yaw + Math.atan2(Math.sin(yaw - this.now.yaw), Math.cos(yaw - this.now.yaw)),
    };
    this.wrapped = s;
    this.advance(t, next);
    if (this.s.length > MAX_TIME / STEP) this.cancel();
  }

  private advance(t: number, next: GhostPose): void {
    for (let due = this.s.length * STEP; due <= t; due = this.s.length * STEP) {
      const f = t > this.t ? (due - this.t) / (t - this.t) : 1;
      this.s.push(this.now.s + (next.s - this.now.s) * f);
      this.lat.push(this.now.lat + (next.lat - this.now.lat) * f);
      this.yaw.push(this.now.yaw + (next.yaw - this.now.yaw) * f);
    }
    this.t = t;
    this.now = next;
  }

  /** Closes the lap. Returns null when recording did not cover all of it. */
  finish(time: number, info: Pick<Ghost, 'weather' | 'livery' | 'name'>): Ghost | null {
    if (!this.active) return null;
    this.active = false;
    if (time < MIN_TIME || time > MAX_TIME) return null;
    this.advance(time, { ...this.now, s: this.spline.length });
    // A lap time on an exact multiple of the step already has its last sample.
    if ((this.s.length - 1) * STEP < time - 1e-9) {
      this.s.push(this.now.s);
      this.lat.push(this.now.lat);
      this.yaw.push(this.now.yaw);
    }
    return { ...info, time, s: Float32Array.from(this.s), lat: Float32Array.from(this.lat), yaw: Float32Array.from(this.yaw) };
  }
}

/* Link format: flag character ("z" deflated, "r" raw) followed by base64url of
   version, weather, track length, time in ms, livery, name, sample count, then each channel as
   second differences of the quantised values in zigzag varints. */

export async function encodeGhost(g: Ghost, trackLength: number): Promise<string> {
  const bytes: number[] = [];
  const uint = (v: number): void => {
    let n = v;
    while (n > 127) {
      bytes.push((n % 128) + 128);
      n = Math.floor(n / 128);
    }
    bytes.push(n);
  };
  const int = (v: number): void => uint(v < 0 ? -2 * v - 1 : 2 * v);
  const text = (v: string): void => {
    const b = new TextEncoder().encode(v);
    uint(b.length);
    bytes.push(...b);
  };
  bytes.push(VERSION, WEATHER_CODES.indexOf(g.weather));
  uint(Math.round(trackLength));
  uint(Math.round(g.time * 1000));
  text(g.livery);
  text(cleanName(g.name));
  uint(g.s.length);
  for (const key of ['s', 'lat', 'yaw'] as const) {
    let last = 0;
    let slope = 0;
    for (const v of g[key]) {
      const q = Math.round(v / QUANTUM[key]);
      const d = q - last;
      int(d - slope);
      slope = d;
      last = q;
    }
  }
  const raw = Uint8Array.from(bytes);
  if (typeof CompressionStream === 'undefined') return `r${toBase64(raw)}`;
  return `z${toBase64(await pipe(raw, new CompressionStream('deflate-raw')))}`;
}

/** Links come from anywhere, so every field is checked. Throws when the code is damaged or from another track. */
export async function decodeGhost(code: string, trackLength: number): Promise<Ghost> {
  const flag = code[0];
  if ((flag !== 'z' && flag !== 'r') || code.length > MAX_BYTES) throw new Error('not a ghost code');
  const packed = fromBase64(code.slice(1));
  const bytes = flag === 'z' ? await pipe(packed, new DecompressionStream('deflate-raw')) : packed;
  let at = 0;
  const byte = (): number => {
    const b = bytes[at++];
    if (b === undefined) throw new Error('truncated');
    return b;
  };
  const uint = (): number => {
    let v = 0;
    for (let scale = 1, i = 0; i < 6; i++, scale *= 128) {
      const b = byte();
      v += (b & 127) * scale;
      if (b < 128) return v;
    }
    throw new Error('number too long');
  };
  const int = (): number => {
    const v = uint();
    return v % 2 === 1 ? -(v + 1) / 2 : v / 2;
  };
  const text = (): string => {
    const n = uint();
    if (n > 80 || at + n > bytes.length) throw new Error('bad text');
    at += n;
    return new TextDecoder().decode(bytes.subarray(at - n, at));
  };
  if (byte() !== VERSION) throw new Error('unknown version');
  const weather = WEATHER_CODES[byte()];
  if (!weather) throw new Error('unknown weather');
  if (uint() !== Math.round(trackLength)) throw new Error('different track');
  const time = uint() / 1000;
  const livery = text();
  const name = cleanName(text());
  const count = uint();
  if (!(time >= MIN_TIME && time <= MAX_TIME) || Math.abs(count - 1 - time / STEP) > 1.01) throw new Error('bad lap time');
  const channel = (key: keyof typeof QUANTUM, limit: number): Float32Array => {
    const out = new Float32Array(count);
    let last = 0;
    let slope = 0;
    for (let i = 0; i < count; i++) {
      slope += int();
      last += slope;
      const v = last * QUANTUM[key];
      if (Math.abs(v) > limit) throw new Error('out of range');
      out[i] = v;
    }
    return out;
  };
  const s = channel('s', trackLength * 1.02);
  const lat = channel('lat', 80);
  const yaw = channel('yaw', 200);
  if (Math.abs(s[count - 1]! - trackLength) > 5) throw new Error('incomplete lap');
  for (let i = 1; i < count; i++) if (Math.abs(s[i]! - s[i - 1]!) > 130 * STEP) throw new Error('impossible speed');
  return { time, weather, livery: isLiveryId(livery) ? livery : 'nordicSlate', name, s, lat, yaw };
}

/** Printable characters only, trimmed, at most MAX_NAME of them. */
export function cleanName(name: string): string {
  return [...name.replace(/[\p{C}\p{Zl}\p{Zp}]/gu, '').trim()].slice(0, MAX_NAME).join('');
}

async function pipe(data: Uint8Array<ArrayBuffer>, through: CompressionStream | DecompressionStream): Promise<Uint8Array<ArrayBuffer>> {
  const reader = new Blob([data]).stream().pipeThrough(through).getReader();
  const parts: Uint8Array[] = [];
  let size = 0;
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    size += value.length;
    if (size > MAX_BYTES) {
      await reader.cancel();
      throw new Error('too large');
    }
    parts.push(value);
  }
  const out = new Uint8Array(size);
  let at = 0;
  for (const p of parts) {
    out.set(p, at);
    at += p.length;
  }
  return out;
}

function toBase64(bytes: Uint8Array): string {
  let s = '';
  for (const b of bytes) s += String.fromCharCode(b);
  return btoa(s).replaceAll('+', '-').replaceAll('/', '_').replaceAll('=', '');
}

function fromBase64(text: string): Uint8Array<ArrayBuffer> {
  return Uint8Array.from(atob(text.replaceAll('-', '+').replaceAll('_', '/')), (c) => c.charCodeAt(0));
}
