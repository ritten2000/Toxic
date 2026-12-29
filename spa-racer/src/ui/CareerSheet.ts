import { CUP_FROM, Career, KINDS, MEDALS, PARTS, PART_IDS, SERIES, SETUP, SETUP_IDS, SETUP_RANGE, UPGRADES, UPGRADE_IDS, describeEvent, describeTable, friendEvent, money, type CareerEvent, type CareerState } from '../career/Career.ts';
import { FRIENDS, type Friend } from '../career/Friends.ts';
import { formatTime } from '../physics/LapTiming.ts';
import type { PlayerPage } from './PlayerSheet.ts';
import { Sheet } from './Sheet.ts';

const TABS = ['Events', 'Friends', 'Car', 'Setup', 'Player'] as const;
type Tab = (typeof TABS)[number];
const DOTS = [1, 2, 3] as const;

export interface CareerRequest {
  readonly career: Career;
  /** Begins the chosen event. */
  start(): void;
  /** Driver, colours and driving help. */
  setup(): void;
  close(): void;
  /** The code of the player, or null when there is none yet. */
  readonly code: string | null;
  player(page: PlayerPage): void;
  /** The friends as far as known, and again when the list has come in. */
  readonly friends: { known: readonly Friend[]; readonly fresh: Promise<readonly Friend[]> };
  /** Sends the address of the game to somebody. */
  invite(): Promise<string>;
}

function add<K extends keyof HTMLElementTagNameMap>(parent: HTMLElement, tag: K, text = '', className = ''): HTMLElementTagNameMap[K] {
  const node = document.createElement(tag);
  node.textContent = text;
  node.className = className;
  parent.appendChild(node);
  return node;
}

/** The career: choose an event, look after the car, and keep a copy of it all. */
export function openCareerSheet(parent: HTMLElement, request: CareerRequest, first: Tab = 'Events'): Sheet {
  const { career } = request;
  const sheet = new Sheet(parent, 'Career');
  const { form } = sheet;
  form.classList.add('career');
  const leave = (run: () => void) => (): void => {
    sheet.close();
    run();
  };
  sheet.onDismiss = leave(request.close);
  const head = add(form, 'div', '', 'career-head');
  head.append(form.querySelector('h2')!);
  const tabs = add(head, 'div', '', 'tabs');
  const purse = add(head, 'b', '', 'purse');
  const body = add(form, 'div', '', 'career-body');
  const foot = add(form, 'div', '', 'career-foot');
  let tab: Tab = first;

  const button = (to: HTMLElement, label: string, run: () => void, className = ''): HTMLButtonElement => {
    const b = add(to, 'button', label, className);
    b.type = 'button';
    b.addEventListener('click', run);
    return b;
  };

  /** Everybody on the list of best laps, as an opponent of their speed. */
  const friends = (): void => {
    const { known } = request.friends;
    const people = known.slice(0, 20);
    const all = people.slice(0, FRIENDS);
    const choices = [...people.map((f) => friendEvent([f])), ...(all.length > 1 ? [friendEvent(all)] : [])];
    const chosen = choices.find((e) => e.id === career.event.id) ?? choices[0];
    const about = add(body, 'p', known.length > 0 ? 'Race against the best dry lap of your friends, also when they are not there. They drive a car just like yours.'
      : 'Nobody to race yet. Whoever has a player code and drives a counted dry lap in Race or Free drive appears here, and so does your own best lap.');
    const list = add(body, 'div', '', 'event-list');
    for (const event of choices) {
      const card = button(list, '', () => {
        career.choose(event);
        draw();
      });
      card.setAttribute('aria-pressed', String(event === chosen));
      const [friend] = event.friends!;
      const name = add(card, 'b', event.kind === 'duel' ? friend!.name : 'All together');
      add(name, 'small', event.kind === 'duel' ? formatTime(friend!.time) : `${event.friends!.length} friends`);
      if (event.kind === 'duel' && career.hasBeaten(friend!)) add(add(card, 'i', '', 'medal-1'), 'em', '★', 'won').setAttribute('aria-label', 'Beaten');
    }
    button(add(body, 'div', '', 'player-row'), 'Invite a friend', () => void request.invite().then((said) => said && (about.textContent = said)));
    if (chosen) {
      career.choose(chosen);
      begin(describeEvent(chosen));
    } else button(foot, 'Menu', leave(request.close));
  };

  const begin = (text: string): void => {
    const about = add(foot, 'p', text);
    const { mission } = career;
    if (mission) {
      const asks = add(about, 'span', '', 'boss-asks');
      add(asks, 'i').style.background = `0 0 / 500% 100% no-repeat url(${import.meta.env.BASE_URL}brand/boss.webp)`;
      add(asks, 'span', `${mission.text}: ${money(career.missionPrize)}`);
    }
    button(foot, 'Menu', leave(request.close));
    button(foot, 'Driver and help', leave(request.setup));
    button(foot, 'Start', leave(request.start), 'primary');
  };

  const events = (): void => {
    if (career.event.friends) career.choose(nextEvent(career));
    for (const series of SERIES) {
      const open = career.isOpen(series);
      const title = add(body, 'h3', series.name);
      add(title, 'small', `${series.car.name}, ${series.car.note}, ${open ? `up to ${money(series.prize)}` : `opens at ${series.stars} stars`}`);
      const list = add(body, 'div', '', 'event-list');
      for (const event of series.events) {
        const medal = career.state.medals[event.id] ?? 0;
        const card = button(list, '', () => {
          career.choose(event);
          draw();
        });
        card.disabled = !career.isReady(event);
        card.setAttribute('aria-pressed', String(career.event === event));
        const name = add(card, 'b', KINDS[event.kind]);
        if (event.kind === 'cup' && open) {
          const run = career.state.cups[event.id];
          add(name, 'small', !career.isReady(event) ? `${career.medalsIn(series)}/${CUP_FROM}` : run ? `race ${run.round + 1}/${event.rounds!.length}` : `${event.rounds!.length} races`);
        }
        const stars = add(card, 'i', '', `medal-${medal}`);
        stars.setAttribute('aria-label', MEDALS[medal]);
        for (const n of DOTS) add(stars, 'em', '★', medal > 0 && n <= 4 - medal ? 'won' : '');
      }
    }
    const table = career.round > 0 ? career.table() : null;
    begin(table ? `After race ${career.round}: ${describeTable(table, 3)} points` : describeEvent(career.event));
  };

  /** One car for every series that is open. */
  const cars = (): void => {
    const choice = add(body, 'div', '', 'tabs');
    for (const series of SERIES) {
      if (!career.isOpen(series)) continue;
      button(choice, series.car.name, () => {
        career.garage = series;
        draw();
      }).setAttribute('aria-pressed', String(career.garage === series));
    }
  };

  const car = (): void => {
    const { state } = career;
    cars();
    add(body, 'h3', 'Condition');
    const parts = add(body, 'div', '', 'part-list');
    let total = 0;
    for (const id of PART_IDS) {
      const price = career.repairPrice(id);
      total += price;
      const row = add(parts, 'div');
      add(row, 'b', PARTS[id].label);
      const meter = add(row, 'span', '', 'meter');
      const share = career.car.condition[id];
      const fill = add(meter, 'i', '', share < 0.4 ? 'low' : '');
      fill.style.width = `${(share * 100).toFixed(0)}%`;
      add(row, 'span', `${Math.floor(share * 100)}%`);
      const b = button(row, price === 0 ? 'As new' : `Repair ${money(price)}`, () => {
        career.repair(id);
        draw();
      });
      b.disabled = price === 0 || state.money <= 0;
    }
    add(body, 'h3', 'Upgrades');
    const list = add(body, 'div', '', 'part-list');
    for (const id of UPGRADE_IDS) {
      const { label, gain } = UPGRADES[id];
      const price = career.upgradePrice(id);
      const row = add(list, 'div');
      const name = add(row, 'b', label);
      add(name, 'small', gain);
      const steps = add(row, 'span', '', 'steps');
      steps.setAttribute('aria-label', `Step ${career.car.upgrades[id]} of 3`);
      for (const n of DOTS) add(steps, 'i', '', n <= career.car.upgrades[id] ? 'on' : '');
      add(row, 'span', `${career.car.upgrades[id]}/3`);
      const b = button(row, price === null ? 'Complete' : `Buy ${money(price)}`, () => {
        career.upgrade(id);
        draw();
      });
      b.disabled = price === null || price > state.money;
    }
    add(foot, 'p', 'A worn car is slower. You can always drive on and repair later.');
    button(foot, 'Menu', leave(request.close));
    const all = button(foot, total === 0 ? 'All as new' : `Repair all ${money(total)}`, () => {
      for (const id of PART_IDS) career.repair(id);
      draw();
    }, 'primary');
    all.disabled = total === 0 || state.money <= 0;
  };

  const setup = (): void => {
    cars();
    const list = add(body, 'div', '', 'setup-list');
    for (const id of SETUP_IDS) {
      const { label, less, more } = SETUP[id];
      const now = career.car.setup[id];
      const row = add(list, 'div');
      add(row, 'b', label);
      const move = (text: string, name: string, by: number): void => {
        const b = button(row, text, () => {
          career.adjust(id, by);
          draw();
        });
        b.setAttribute('aria-label', name);
        b.disabled = Math.abs(now + by) > SETUP_RANGE;
      };
      move('−', less, -1);
      const steps = add(row, 'span', '', 'notches');
      steps.setAttribute('role', 'img');
      steps.setAttribute('aria-label', now === 0 ? 'Middle' : `${Math.abs(now)} towards ${(now < 0 ? less : more).toLowerCase()}`);
      for (let n = -SETUP_RANGE; n <= SETUP_RANGE; n++) add(steps, 'i', '', n === now ? 'on' : '');
      move('+', more, 1);
      add(row, 'small', less, now < 0 ? 'on' : '');
      add(row, 'small', more, now > 0 ? 'on' : '');
    }
    add(foot, 'p', 'Free, and kept for each car. Every step gives something and takes something.');
    button(foot, 'Menu', leave(request.close));
    const middle = button(foot, 'All to the middle', () => {
      for (const id of SETUP_IDS) career.adjust(id, -career.car.setup[id]);
      draw();
    });
    middle.disabled = SETUP_IDS.every((id) => career.car.setup[id] === 0);
  };

  const player = (): void => {
    const { code } = request;
    if (code) {
      add(body, 'p', 'Your player code: type it on another phone or laptop and go on there.');
      add(body, 'output', code, 'code');
      button(add(body, 'div', '', 'player-row'), 'Copy, send or log out', leave(() => request.player('mine')));
    } else {
      add(body, 'p', 'With a player code your career opens on every phone and laptop, and your best laps go on the list for everyone.');
      const row = add(body, 'div', '', 'player-row');
      button(row, 'Give me a code', leave(() => request.player('new')), 'primary');
      button(row, 'I have a code', leave(() => request.player('enter')));
    }
    add(body, 'h3', 'Without internet');
    add(body, 'p', 'This long text holds your whole career as it is now. Keep it in your notes as an extra copy.');
    const field = add(body, 'textarea');
    field.readOnly = true;
    field.rows = 2;
    field.value = career.code;
    field.setAttribute('aria-label', 'Your career as text');
    const copy = button(body, 'Copy the text', () => {
      field.select();
      navigator.clipboard.writeText(field.value).then(() => (copy.textContent = 'Copied'), () => (copy.textContent = 'Hold the text to copy it'));
    });
    const old = add(body, 'textarea');
    old.rows = 2;
    old.placeholder = 'Paste such a text here to bring back a career';
    old.setAttribute('aria-label', 'Text to bring back');
    let found: CareerState | null = null;
    const load = button(body, 'Bring back', () => {
      if (!found) return;
      career.restore(found);
      tab = 'Car';
      draw();
    });
    load.disabled = true;
    old.addEventListener('input', () => {
      const read = Career.decode(old.value);
      found = read?.state ?? null;
      load.disabled = !read;
      load.textContent = read ? `Replace mine: ${read.stars} stars, ${money(read.state.money)}` : old.value ? 'Not a complete text' : 'Bring back';
    });
    add(foot, 'p');
    button(foot, 'Menu', leave(request.close));
  };

  const draw = (): void => {
    // The list keeps its place while the choice changes.
    const { scrollTop } = body;
    purse.textContent = `${career.stars} ★   ${money(career.state.money)}`;
    tabs.replaceChildren();
    for (const id of TABS) {
      button(tabs, id, () => {
        tab = id;
        draw();
        body.scrollTop = 0;
      }).setAttribute('aria-pressed', String(id === tab));
    }
    body.replaceChildren();
    foot.replaceChildren();
    ({ Events: events, Friends: friends, Car: car, Setup: setup, Player: player })[tab]();
    body.scrollTop = scrollTop;
  };
  draw();
  void request.friends.fresh.then((known) => {
    request.friends.known = known;
    if (tab === 'Friends' && sheet.form.isConnected) draw();
  }, () => undefined);
  body.querySelector('[aria-pressed="true"]')?.scrollIntoView({ block: 'center' });
  return sheet;
}

/** The next event worth driving: open and without gold. */
export function nextEvent(career: Career): CareerEvent {
  const open = SERIES.filter((s) => career.isOpen(s)).flatMap((s) => s.events);
  return open.find((e) => career.isReady(e) && career.state.medals[e.id] !== 1) ?? (career.event.friends ? open[0]! : career.event);
}
