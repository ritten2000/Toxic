import { Color } from 'three';
import { isLiveryId, LIVERIES } from '../cars/Liveries.ts';
import type { Room} from '../online/Room.ts';
import { readRoomCode, ROOM_SIZE, shortName, type Member } from '../online/Room.ts';
import { Sheet } from '../ui/Sheet.ts';

export interface LobbyRequest {
  readonly app: HTMLElement;
  readonly name: string;
  /** From the link that somebody sent; empty when this player came by the menu. */
  readonly code: string;
  readonly laps: readonly number[];
  lap: number;
  /** Makes a new room, or goes into the one with this code. */
  enter(code: string | null, name: string): Room;
  /** Everything a phone only allows inside a tap: motion, sound and full screen. */
  tapped(): void;
  /** Back to the menu, out of the room. */
  leave(): void;
}

const LATE = 'That race is full.';

/** The address that brings a friend into this room. */
export function invitation(code: string): string {
  return `${location.origin}${location.pathname}?live=${code}`;
}

/** Asks who one is, and makes a race or joins one. */
export function askRoom(request: LobbyRequest, note = ''): Sheet {
  const sheet = new Sheet(request.app, request.code ? 'Live race' : 'Race friends live');
  sheet.onDismiss = request.leave;
  sheet.text('p', request.code ? 'You see each other drive, as it happens.' : 'Make a race and send the link, or type the code of a friend. Up to four play together.');
  const field = (label: string, value: string, long: number): HTMLInputElement => {
    const box = document.createElement('label');
    const caption = document.createElement('span');
    caption.textContent = label;
    const input = document.createElement('input');
    input.type = 'text';
    input.maxLength = long;
    input.value = value;
    input.autocomplete = 'off';
    input.spellcheck = false;
    box.append(caption, input);
    sheet.form.appendChild(box);
    return input;
  };
  const name = field('Your name, for the others', request.name, 12);
  name.autocapitalize = 'words';
  const code = field('Code of a friend', request.code, 8);
  code.autocapitalize = 'characters';
  const status = sheet.text('p', note);
  status.className = 'status';
  status.setAttribute('role', 'status');
  const go = (room: string | null): void => {
    const own = shortName(name.value);
    if (!own) {
      status.textContent = 'Type your name first.';
      name.focus();
      return;
    }
    sheet.close();
    openRoom(request, request.enter(room, own));
  };
  const join = (): void => {
    const room = readRoomCode(code.value);
    if (room) go(room);
    else {
      status.textContent = 'The code has four letters or digits.';
      code.focus();
    }
  };
  const byLink = request.code !== '';
  const list = [{ label: 'Join', primary: byLink, run: join }, { label: 'Make a race', primary: !byLink, run: () => go(null) }];
  sheet.buttons(...(byLink ? list : list.reverse()), { label: 'Back', run: request.leave });
  sheet.form.onsubmit = (e) => {
    e.preventDefault();
    if (code.value.trim()) join();
    else go(null);
  };
  return sheet;
}

/** The waiting room: who is there, who is ready, and the start. */
export function openRoom(request: LobbyRequest, room: Room): Sheet {
  const sheet = new Sheet(request.app, `Race ${room.code}`);
  const close = (note = ''): void => {
    room.onChange = () => undefined;
    sheet.close();
    request.leave();
    if (note) askRoom({ ...request, code: '' }, note);
  };
  sheet.onDismiss = () => close();
  sheet.form.classList.add('kart-room');
  const table = document.createElement('table');
  sheet.form.appendChild(table);
  const choose = document.createElement('div');
  sheet.form.appendChild(choose);
  const sheetChoice = new Map<number, HTMLButtonElement>();
  choose.className = 'kart-room-laps';
  choose.append('Laps');
  for (const n of request.laps) {
    const b = document.createElement('button');
    b.type = 'button';
    b.textContent = String(n);
    b.addEventListener('click', () => {
      request.lap = n;
      show();
    });
    sheetChoice.set(n, b);
    choose.appendChild(b);
  }
  const status = sheet.text('p', '');
  status.className = 'status';
  status.setAttribute('role', 'status');
  let told = 0;
  const tell = (text: string): void => {
    status.textContent = text;
    told = performance.now() + 4000;
  };
  const invite = async (): Promise<void> => {
    const url = invitation(room.code);
    try {
      if (typeof navigator.share === 'function') {
        await navigator.share({ title: 'Spa Barikart', text: `Race me live in Spa Barikart. Code ${room.code}`, url });
        return;
      }
      await navigator.clipboard.writeText(url);
      tell('The link is copied. Paste it in a message.');
    } catch (error) {
      if (!(error instanceof DOMException && error.name === 'AbortError')) tell(`Send this address: ${url}`);
    }
  };
  const go = (): void => {
    request.tapped();
    if (room.leads) room.start(request.lap);
    else room.setReady(!room.ready);
  };
  sheet.buttons({ label: 'Start', primary: true, run: go }, { label: 'Send the link', run: () => void invite() }, { label: 'Leave', run: () => close() });
  const main = sheet.form.querySelector<HTMLButtonElement>('.row .primary')!;
  const line = (who: string, colour: string, state: string, me: boolean): void => {
    const tr = table.insertRow();
    if (me) tr.className = 'me';
    const first = tr.insertCell();
    const dot = document.createElement('i');
    dot.style.background = colour;
    first.append(dot, who);
    tr.insertCell().textContent = state;
  };
  const state = (m: Member): string => (!room.same(m) ? 'Other version' : m.racing ? 'Still racing' : m.ready ? 'Ready' : m.host ? 'Starts the race' : 'Not ready yet');
  const show = (): void => {
    table.replaceChildren();
    const members = [...room.members.values()];
    line(`${room.me.name} (you)`, paint(room.me.livery), room.leads ? 'You start the race' : room.ready ? 'Ready' : 'Not ready yet', true);
    for (const m of members) line(m.name, paint(m.livery), state(m), false);
    const { leads } = room;
    choose.hidden = !leads;
    for (const [n, b] of sheetChoice) b.setAttribute('aria-pressed', String(n === request.lap));
    main.textContent = leads ? 'Start' : room.ready ? 'Wait, not yet' : 'I am ready';
    main.disabled = !room.connected || (leads && room.crew.length === 0);
    if (performance.now() < told) return;
    status.textContent = !room.connected ? 'Connecting…'
      : members.length === 0 ? 'Nobody else is here yet. Send the link.'
        : members.some((m) => !room.same(m)) ? 'Somebody has another version of the game. Close it and open it again.'
          : leads ? (room.crew.length === 0 ? 'The others tap “I am ready” first.' : members.length + 1 < ROOM_SIZE ? 'Start with whoever is ready.' : '')
            : room.ready ? 'The race starts by itself. Hold your phone ready.' : '';
  };
  room.onChange = show;
  room.onFull = () => close(LATE);
  show();
  return sheet;
}

export function paint(livery: string): string {
  return `#${new Color(LIVERIES[isLiveryId(livery) ? livery : 'nordicSlate'].coats.body.color).getHexString()}`;
}
