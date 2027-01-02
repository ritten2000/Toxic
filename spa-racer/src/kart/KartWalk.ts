import { InstancedMesh, MathUtils, Matrix4, Mesh, Raycaster, Vector2, Vector3, type Intersection, type Material, type Object3D, type PerspectiveCamera } from 'three';
import { Sheet } from '../ui/Sheet.ts';
import type { KartDecor } from './KartDecor.ts';
import type { KartTrack } from './KartTrack.ts';

const STORE = 'spabrace.kart.marks.v1';
const VERDICTS = ['Remove', 'Ugly', 'Too empty', 'Too full', 'Good'] as const;
const HOP = 25;
const EYE = 1.5;
const [NEAR, WIDE] = [18, 88];

type Spot = readonly [number, number, number];

export interface Mark {
  readonly verdict: string;
  readonly note: string;
  /** What was tapped, and where it is. */
  readonly what: string;
  readonly at: Spot | null;
  /** Where one stood and how one looked: metres, height, degrees aside, degrees up, angle of view. */
  readonly eye: readonly [s: number, lift: number, yaw: number, pitch: number, fov: number];
}

export interface WalkHost {
  readonly app: HTMLElement;
  readonly scene: Object3D;
  readonly camera: PerspectiveCamera;
  readonly track: KartTrack;
  readonly decor: KartDecor;
}

/** The list as text: one line for every mark, with all that is needed to find the place again. */
export function asText(marks: readonly Mark[], build: string): string {
  return [`Barikart marks, build ${build}`, ...marks.map(({ verdict, note, what, at, eye }, i) =>
    `${i + 1} | ${verdict} | ${eye[0].toFixed(0)} m | ${what}${at ? ` @ ${at.map((v) => v.toFixed(1)).join(',')}` : ''} | eye ${eye.map((v) => v.toFixed(1)).join(',')}${note ? ` | "${note}"` : ''}`)].join('\n');
}

/** The names of the places along the road, as somebody would call them. */
function places(track: KartTrack): readonly (readonly [readonly [number, number], string])[] {
  return [
    [track.tunnel, 'Tunnel'], [track.disco, 'Disco'], [[track.shaft[0], track.climb[1]], 'Mine'], [track.air, 'Roof jump'], [track.yard, 'Harbour'], [track.lake, 'Lake'], [track.wood, 'Wood'], [track.clay, 'BMX'], [track.comic, 'Comic book'],
    [[track.comic[1], track.port], 'Way to Bruges'], [track.belfry, 'Belfry'], [track.drop, 'Lace road'], [track.square, 'Brussels'], [track.arcade, 'Gallery'], [track.mount, 'Kunstberg'], [track.town, 'Bruges'], [track.fair, 'Fair'], [track.shoot, 'Shooting gallery'], [track.floor, 'Bumper cars'], [[track.floor[1], track.dash[1]], 'Neon street'], [track.tower, 'Ice cream tower'],
    [track.waffles, 'Waffletown'], [track.loop, 'Looping'], [[track.waffles[1], track.loop[0]], 'The Milky Waffle'],
  ];
}

/** Walking round the track without driving: a slider along the road, a finger to look about, a tap to mark what should change. */
export class KartWalk {
  s: number;
  /** Something moved since the last picture. */
  moved = true;
  private goal: number;
  private lift = 0;
  private rise = 0;
  private yaw = 0;
  private pitch = 0;
  private fov = 65;
  private readonly host: WalkHost;
  private readonly leave: () => void;
  private readonly root = document.createElement('div');
  private readonly view = document.createElement('div');
  private readonly where = document.createElement('p');
  private readonly slider = document.createElement('input');
  private readonly count = document.createElement('button');
  private readonly pins: HTMLElement[] = [];
  private readonly fingers = new Map<number, { x: number; y: number }>();
  private readonly named: ReturnType<typeof places>;
  private travelled = 0;
  private pinched = false;
  private down = 0;
  private sheet: Sheet | null = null;
  private marks: Mark[];
  private readonly m = new Matrix4();
  private readonly left = new Vector3();
  private readonly up = new Vector3();
  private readonly ahead = new Vector3();
  private readonly at = new Vector3();

  constructor(host: WalkHost, s: number, leave: () => void) {
    this.host = host;
    this.leave = leave;
    this.s = this.goal = s;
    this.marks = KartWalk.stored();
    this.named = places(host.track);
    const { root, view, slider, where, count } = this;
    root.className = 'walk';
    view.className = 'walk-view';
    where.className = 'walk-where';
    slider.type = 'range';
    slider.min = '0';
    slider.max = String(Math.floor(host.track.length) - 1);
    slider.step = '1';
    slider.setAttribute('aria-label', 'Place on the track');
    slider.addEventListener('input', () => (this.goal = Number(slider.value)));
    const button = (label: string, name: string, run: () => void): HTMLButtonElement => {
      const b = document.createElement('button');
      b.type = 'button';
      b.textContent = label;
      b.setAttribute('aria-label', name);
      b.addEventListener('click', run);
      return b;
    };
    const bar = document.createElement('div');
    bar.className = 'walk-bar';
    bar.append(button('−25', '25 metres back', () => this.go(this.goal - HOP)), slider, button('+25', '25 metres on', () => this.go(this.goal + HOP)));
    const height = document.createElement('div');
    height.className = 'walk-height';
    height.append(button('▲', 'Higher', () => this.raise(1)), button('▼', 'Lower', () => this.raise(-1)));
    const top = document.createElement('div');
    top.className = 'walk-top';
    count.type = 'button';
    count.addEventListener('click', () => this.list());
    top.append(count, button('Back', 'Back to the game', () => this.leave()));
    root.append(view, where, top, height, bar);
    this.listen();
    host.app.appendChild(root);
    document.body.classList.add('walking');
    this.redo();
  }

  private static stored(): Mark[] {
    try {
      const found: unknown = JSON.parse(localStorage.getItem(STORE) ?? '[]');
      return Array.isArray(found) ? (found as Mark[]).filter((m) => typeof m.verdict === 'string' && Array.isArray(m.eye) && m.eye.length === 5) : [];
    } catch {
      // Storage unavailable or unreadable: an empty list.
      return [];
    }
  }

  close(): void {
    this.sheet?.close();
    this.root.remove();
    document.body.classList.remove('walking');
    window.removeEventListener('keydown', this.key, true);
  }

  private go(s: number): void {
    this.goal = MathUtils.clamp(s, 0, Number(this.slider.max));
  }

  private raise(way: number): void {
    const steps = [0, 3, 8, 18, 40];
    const now = steps.findIndex((h) => h >= this.rise);
    this.rise = steps[MathUtils.clamp(now + way, 0, steps.length - 1)]!;
  }

  // ---------------------------------------------------------------------------------------------- fingers and keys

  private listen(): void {
    const { view, fingers } = this;
    const gap = (): number => {
      const [a, b] = [...fingers.values()];
      return a && b ? Math.hypot(a.x - b.x, a.y - b.y) : 0;
    };
    view.addEventListener('pointerdown', (e) => {
      view.setPointerCapture(e.pointerId);
      if (fingers.size === 0) {
        this.travelled = 0;
        this.pinched = false;
        this.down = performance.now();
      }
      fingers.set(e.pointerId, { x: e.clientX, y: e.clientY });
      if (fingers.size > 1) this.pinched = true;
    });
    view.addEventListener('pointermove', (e) => {
      const last = fingers.get(e.pointerId);
      if (!last) return;
      const [dx, dy, wide] = [e.clientX - last.x, e.clientY - last.y, gap()];
      last.x = e.clientX;
      last.y = e.clientY;
      if (fingers.size === 2) {
        const now = gap();
        if (now > 20 && wide > 20) this.zoom(wide / now);
        return;
      }
      if (fingers.size > 1) return;
      this.travelled += Math.hypot(dx, dy);
      // What lies under the finger stays under the finger.
      const turn = this.fov / Math.max(1, view.clientHeight);
      this.yaw = MathUtils.euclideanModulo(this.yaw + dx * turn + 180, 360) - 180;
      this.pitch = MathUtils.clamp(this.pitch + dy * turn, -85, 85);
      this.moved = true;
    });
    const up = (e: PointerEvent): void => {
      if (!fingers.delete(e.pointerId) || fingers.size > 0 || e.type === 'pointercancel') return;
      if (!this.pinched && this.travelled < 10 && performance.now() - this.down < 600) this.tap(e.clientX, e.clientY);
    };
    view.addEventListener('pointerup', up);
    view.addEventListener('pointercancel', up);
    view.addEventListener('wheel', (e) => {
      e.preventDefault();
      this.zoom(Math.exp(e.deltaY * 0.001));
    }, { passive: false });
    window.addEventListener('keydown', this.key, true);
  }

  private readonly key = (e: KeyboardEvent): void => {
    if (this.sheet) return;
    const hop = { ArrowRight: HOP, ArrowLeft: -HOP, ArrowUp: 5, ArrowDown: -5 }[e.code];
    if (hop !== undefined) this.go(this.goal + hop);
    else if (e.code === 'PageUp') this.raise(1);
    else if (e.code === 'PageDown') this.raise(-1);
    else if (e.code === 'Escape') this.leave();
    else return;
    e.preventDefault();
    e.stopPropagation();
  };

  private zoom(by: number): void {
    this.fov = MathUtils.clamp(this.fov * by, NEAR, WIDE);
    this.moved = true;
  }

  // ------------------------------------------------------------------------------------------------------ the view

  /** Moves along; the place of the kart follows from `s`. */
  update(dt: number): void {
    const k = 1 - Math.exp(-dt * 7);
    const by = this.goal - this.s;
    if (by !== 0) {
      this.s = Math.abs(by) < 0.05 ? this.goal : this.s + by * k;
      this.moved = true;
      if (document.activeElement !== this.slider || Number(this.slider.value) !== this.goal) this.slider.value = String(Math.round(this.goal));
      this.where.textContent = `${this.place()} · ${Math.round(this.s)} m`;
    }
    if (this.lift !== this.rise) {
      this.lift = Math.abs(this.rise - this.lift) < 0.02 ? this.rise : this.lift + (this.rise - this.lift) * k;
      this.moved = true;
    }
  }

  private place(): string {
    return this.named.find(([range]) => this.host.track.within(range, this.s))?.[1] ?? (this.s < this.host.track.air[0] || this.s > this.host.track.door ? 'Hall' : 'Track');
  }

  look(): void {
    const { camera, track } = this.host;
    const { left, up, ahead, at } = this;
    track.frame(this.s, 0, 0, this.m).extractBasis(left, up, ahead);
    at.setFromMatrixPosition(this.m).addScaledVector(up, EYE);
    // One stands upright, but for the looping and the roll: there the road is the floor.
    if (up.y > 0.5) up.set(0, 1, 0);
    at.addScaledVector(up, this.lift);
    left.crossVectors(up, ahead).normalize();
    ahead.crossVectors(left, up);
    const [yaw, pitch] = [MathUtils.degToRad(this.yaw), MathUtils.degToRad(this.pitch)];
    camera.position.copy(at);
    camera.up.copy(up);
    at.addScaledVector(ahead, Math.cos(yaw) * Math.cos(pitch)).addScaledVector(left, Math.sin(yaw) * Math.cos(pitch)).addScaledVector(up, Math.sin(pitch));
    camera.lookAt(at);
    camera.fov = this.fov;
    camera.updateProjectionMatrix();
    camera.updateMatrixWorld();
    this.pin();
  }

  /** The numbers on what was marked before. */
  private pin(): void {
    const { camera, track } = this.host;
    this.marks.forEach((mark, i) => {
      const pin = this.pins[i];
      if (!pin) return;
      const near = mark.at !== null && Math.abs(track.between(this.s, mark.eye[0])) < 130;
      if (near) this.at.set(...mark.at).project(camera);
      pin.hidden = !near || this.at.z > 1 || Math.abs(this.at.x) > 1.05 || Math.abs(this.at.y) > 1.05;
      if (!pin.hidden) pin.style.transform = `translate(${((this.at.x + 1) / 2) * this.view.clientWidth}px, ${((1 - this.at.y) / 2) * this.view.clientHeight}px)`;
    });
  }

  // ----------------------------------------------------------------------------------------------------- the marks

  /** The first solid thing in that direction. */
  private hit(x: number, y: number): Intersection | null {
    const { camera, scene } = this.host;
    const ray = new Raycaster();
    ray.setFromCamera(new Vector2((x / this.view.clientWidth) * 2 - 1, 1 - (y / this.view.clientHeight) * 2), camera);
    const found: Intersection[] = [];
    const visit = (o: Object3D): void => {
      if (!o.visible) return;
      if (o instanceof Mesh) {
        const material = o.material as Material | Material[];
        // Rays of light, haze and shade are not what somebody points at.
        if (Array.isArray(material) || (material.visible && (!material.transparent || material.depthWrite))) o.raycast(ray, found);
      }
      o.children.forEach(visit);
    };
    visit(scene);
    found.sort((a, b) => a.distance - b.distance);
    return found.find((h) => h.distance > 0.2) ?? null;
  }

  /** What it is called, as far as anything has a name. */
  private describe({ object, instanceId, point }: Intersection): string {
    const names: string[] = [];
    for (let o: Object3D | null = object; o && o !== this.host.scene; o = o.parent) if (o.name) names.unshift(o.name);
    const which = object instanceof InstancedMesh && instanceId !== undefined ? `#${instanceId}` : '';
    const kind = object.name.startsWith('Decor_') ? object.name.slice(6) : null;
    if (kind) {
      const piece = this.host.decor.pieces.filter((p) => p.kind === kind).sort((a, b) => Math.hypot(a.x - point.x, a.z - point.z) - Math.hypot(b.x - point.x, b.z - point.z))[0];
      if (piece) return `${kind} (${piece.theme}, ${piece.layer}, ${piece.s.toFixed(0)} m)`;
    }
    return (names.join('/') || 'nameless') + which;
  }

  private tap(x: number, y: number): void {
    const hit = this.hit(x, y);
    const what = hit ? this.describe(hit) : 'sky';
    const at = hit ? hit.point.toArray() : null;
    const sheet = this.open(`Mark ${this.marks.length + 1}`);
    sheet.text('p', `${this.place()}, ${Math.round(this.s)} m: ${what.replace(/#\d+$/, '').split('/').pop()!}`);
    const note = document.createElement('input');
    note.type = 'text';
    note.maxLength = 120;
    note.placeholder = 'A few words (not needed)';
    note.setAttribute('aria-label', 'Note');
    sheet.form.appendChild(note);
    sheet.buttons(...VERDICTS.map((verdict) => ({
      label: verdict,
      run: (): void => {
        this.marks.push({ verdict, note: note.value.trim(), what, at, eye: [this.s, this.lift, this.yaw, this.pitch, this.fov] });
        this.redo();
        this.shut();
      },
    })));
    sheet.buttons({ label: 'Cancel', run: () => this.shut() });
  }

  private open(title: string): Sheet {
    this.sheet?.close();
    const sheet = (this.sheet = new Sheet(this.host.app, title));
    sheet.onDismiss = () => this.shut();
    return sheet;
  }

  private shut(): void {
    this.sheet?.close();
    this.sheet = null;
  }

  /** After a change: keeps the list, and draws its numbers again. */
  private redo(): void {
    try {
      localStorage.setItem(STORE, JSON.stringify(this.marks));
    } catch {
      // Storage unavailable: the list lasts for this visit only.
    }
    for (const pin of this.pins) pin.remove();
    this.pins.length = 0;
    this.marks.forEach((_, i) => {
      const pin = document.createElement('i');
      pin.className = 'walk-pin';
      pin.textContent = String(i + 1);
      pin.hidden = true;
      this.pins.push(pin);
      this.view.appendChild(pin);
    });
    this.count.textContent = `List (${this.marks.length})`;
    this.where.textContent = this.marks.length === 0 ? 'Drag to look, pinch to zoom, tap what you want to mark' : `${this.place()} · ${Math.round(this.s)} m`;
    this.slider.value = String(Math.round(this.goal));
    this.moved = true;
  }

  private list(): void {
    const sheet = this.open('Your list');
    if (this.marks.length === 0) sheet.text('p', 'Nothing yet. Tap something in the picture to mark it.');
    const table = document.createElement('table');
    this.marks.forEach((mark, i) => {
      const row = table.insertRow();
      const see = document.createElement('button');
      see.type = 'button';
      see.textContent = `${i + 1}. ${mark.verdict} · ${mark.eye[0].toFixed(0)} m${mark.note ? ` · ${mark.note}` : ''}`;
      see.addEventListener('click', () => {
        [this.goal, this.rise, this.yaw, this.pitch, this.fov] = [...mark.eye];
        this.s = this.goal;
        this.lift = this.rise;
        this.slider.value = String(Math.round(this.goal));
        this.where.textContent = `${this.place()} · ${Math.round(this.s)} m`;
        this.moved = true;
        this.shut();
      });
      const drop = document.createElement('button');
      drop.type = 'button';
      drop.textContent = '×';
      drop.setAttribute('aria-label', `Delete mark ${i + 1}`);
      drop.addEventListener('click', () => {
        this.marks.splice(i, 1);
        this.redo();
        this.list();
      });
      row.insertCell().appendChild(see);
      row.insertCell().appendChild(drop);
    });
    table.className = 'walk-list';
    sheet.form.appendChild(table);
    const news = sheet.text('p', '');
    sheet.buttons(
      ...(this.marks.length > 0 ? [{ label: 'Copy the list', primary: true, run: () => void this.copy(sheet, news) }, { label: 'Clear all', run: () => this.clear() }] : []),
      { label: 'Close', run: () => this.shut() },
    );
  }

  private async copy(sheet: Sheet, news: HTMLElement): Promise<void> {
    const text = asText(this.marks, String(import.meta.env.VITE_BUILD));
    try {
      await navigator.clipboard.writeText(text);
      news.textContent = 'Copied. Paste it in the chat.';
    } catch {
      // The phone does not allow it: the text itself, to copy by hand.
      const box = document.createElement('textarea');
      box.readOnly = true;
      box.value = text;
      news.textContent = 'Copy this text:';
      news.after(box);
      box.select();
      sheet.root.scrollTop = sheet.root.scrollHeight;
    }
  }

  private clear(): void {
    const sheet = this.open('Clear the whole list?');
    sheet.buttons({ label: 'Clear', run: () => {
      this.marks = [];
      this.redo();
      this.shut();
    } }, { label: 'Keep it', primary: true, run: () => this.list() });
  }
}
