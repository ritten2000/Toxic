import { CUP_FROM, Career, KINDS, PART_IDS, SERIES, SETUP, SETUP_IDS, SETUP_RANGE, STARS, UPGRADES, UPGRADE_IDS, describeEvent, describeGoal, describeTable, friendEvent, money, type CareerEvent, type CareerState, type PartId, type Series, type UpgradeId } from '../career/Career.ts';
import { FRIENDS, type Friend } from '../career/Friends.ts';
import type { MissionKind } from '../career/Missions.ts';
import { formatTime } from '../physics/LapTiming.ts';
import type { PlayerPage } from './PlayerSheet.ts';
import { TOOLS, type ToolId } from '../garage/Parts.ts';
import { drawPortrait, type Speaker, type TeamWear } from '../garage/Portrait.ts';
import type { Room } from '../garage/Workshop.ts';
import { icon } from './icons.ts';
import { Sheet } from './Sheet.ts';

const TABS = ['Events', 'Friends', 'Garage', 'Player'] as const;
type Tab = (typeof TABS)[number];
const TOOL_NAMES: Readonly<Record<ToolId, string>> = { engine: 'Engine', drivetrain: 'Drivetrain', brakes: 'Brakes', suspension: 'Suspension', body: 'Bodywork', setup: 'Setup', paint: 'Paint' };
/** What each tool improves. */
const WORK = { engine: 'power', drivetrain: 'traction', brakes: 'brakes', suspension: 'grip' } as const;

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
  readonly pictures: Readonly<Record<ToolId, string>>;
  /** The tool in use, and the part of the screen where the car can stand. */
  /** What the team wears next to dark blue. */
  readonly wear: TeamWear;
  readonly music: { on(): boolean; set(on: boolean): void };
  /** `speaker` is who stands before the player. */
  view(tool: ToolId | null, room: Room, speaker?: Speaker): void;
  /** Turns the car; `x` is the distance dragged as a share of the width of the screen. */
  turn(x: number): void;
  /** Something was fitted or repaired; `body` is how the bodywork was before that. */
  fitted(body?: number): void;
  /** The engineer or the boss says his task aloud. */
  say(task: MissionKind): void;
}

function add<K extends keyof HTMLElementTagNameMap>(parent: HTMLElement, tag: K, text = '', className = ''): HTMLElementTagNameMap[K] {
  const node = document.createElement(tag);
  node.textContent = text;
  node.className = className;
  parent.appendChild(node);
  return node;
}

/** The career in the workshop: choose an event, look after the car, and keep a copy of it all. */
export function openCareerSheet(parent: HTMLElement, request: CareerRequest, first: Tab = 'Events'): Sheet {
  const { career } = request;
  const sheet = new Sheet(parent, 'Career');
  const { form } = sheet;
  sheet.root.classList.add('career-view');
  form.classList.add('career');
  form.replaceChildren();
  let tab: Tab = first;
  let tool: ToolId | null = null;
  const leave = (run: () => void) => (): void => {
    removeEventListener('resize', settle);
    clearInterval(watch);
    sheet.close();
    run();
  };
  const bar = add(form, 'div', '', 'career-bar');
  const free = add(form, 'div', '', 'career-free');
  const side = add(form, 'div', '', 'career-side');
  const panel = add(side, 'div', '', 'career-panel');
  const actions = add(side, 'div', '', 'career-actions');
  const dock = add(form, 'div', '', 'career-dock');

  const button = (to: HTMLElement, label: string, run: () => void, className = ''): HTMLButtonElement => {
    const b = add(to, 'button', label, className);
    b.type = 'button';
    b.addEventListener('click', run);
    return b;
  };
  const back = button(bar, '', leave(request.close), 'back');
  back.innerHTML = icon('back');
  back.setAttribute('aria-label', 'Menu');
  const tabs = add(bar, 'div', '', 'tabs');
  const purse = add(bar, 'p', '', 'purse');

  const tile = (to: HTMLElement, chosen: boolean, run: () => void): HTMLButtonElement => {
    const b = button(to, '', run, 'tile');
    b.setAttribute('aria-pressed', String(chosen));
    return b;
  };
  const stars = (to: HTMLElement, won: number): void => {
    const row = add(to, 'i', '', 'stars');
    row.setAttribute('role', 'img');
    row.setAttribute('aria-label', `${won} of 3 stars`);
    for (const n of STARS) add(row, 'em', '★', n <= won ? 'won' : '');
  };

  /** One choice for each series; closed ones show what they ask. */
  const seriesRow = (chosen: Series, choose: (series: Series) => void): void => {
    const row = add(dock, 'div', '', 'series');
    for (const series of SERIES) {
      const open = career.isOpen(series);
      const b = button(row, '', () => choose(series));
      b.disabled = !open;
      b.setAttribute('aria-pressed', String(series === chosen));
      if (!open) b.insertAdjacentHTML('afterbegin', icon('lock'));
      add(b, 'b', series.name);
      add(b, 'small', open ? `${career.starsIn(series)}/${series.events.length * 3} ★` : `${career.stars}/${series.stars} ★`);
      const most = open ? series.events.length * 3 : series.stars;
      add(b, 'i', '', 'progress').style.width = `${Math.min(100, ((open ? career.starsIn(series) : career.stars) / most) * 100)}%`;
    }
  };

  const begin = (): void => {
    button(actions, 'Start', brief, 'primary');
  };

  /** Before every event somebody of the team steps forward with a task on top of the star. */
  const brief = (): void => {
    const { mission, event } = career;
    const who = mission?.who ?? 'engineer';
    const root = add(sheet.root, 'div', '', 'briefing');
    form.hidden = true;
    const figure = root.appendChild(document.createElement('canvas'));
    // Both were drawn from head to foot. The engineer stands as his task asks: pointing ahead, at a wheel, with his laptop.
    const turn = career.round + career.stars + career.series.events.indexOf(event);
    const pose = who === 'boss' ? turn % 5 : mission?.kind === 'tow' ? 1 : mission?.kind === 'warm' ? 4 : mission ? 0 : [3, 0, 2][turn % 3]!;
    figure.className = `figure ${who}`;
    // Without a connection the words stand there alone.
    drawPortrait(figure, who, pose, request.wear).catch(() => figure.remove());
    const words = add(root, 'div', '', 'words');
    add(words, 'small', who === 'boss' ? 'Team boss' : 'Engineer');
    const goal = event.friends ? describeEvent(event) : describeGoal(event, career.nextStar(event));
    add(words, 'h2', mission ? mission.text : goal);
    if (mission) {
      request.say(mission.kind);
      add(words, 'p', `${money(career.missionPrize)} extra`, 'reward');
      const star = add(words, 'p', '', 'star-goal');
      if (!event.friends) add(star, 'em', '★');
      add(star, 'span', goal);
    }
    const row = add(words, 'div', '', 'career-actions');
    button(row, 'Back', () => {
      root.remove();
      form.hidden = false;
      settle();
    });
    button(row, 'To the grid', leave(request.start), 'primary').focus({ preventScroll: true });
    request.view(null, window.innerWidth > window.innerHeight ? [0.4, 1, 0.04, 0.5] : [0, 1, 0.06, 0.4], who);
  };

  /** Everybody on the list of best laps, as an opponent of their speed. */
  const friends = (): void => {
    const { known } = request.friends;
    const people = known.slice(0, 20);
    const all = people.slice(0, FRIENDS);
    const choices = [...people.map((f) => friendEvent([f])), ...(all.length > 1 ? [friendEvent(all)] : [])];
    const chosen = choices.find((e) => e.id === career.event.id) ?? choices[0];
    if (chosen) career.choose(chosen);
    add(panel, 'h2', chosen ? (chosen.kind === 'duel' ? chosen.friends![0]!.name : 'All together') : 'Nobody to race yet');
    const about = add(panel, 'p', chosen ? describeEvent(chosen) : 'Whoever has a player code and drives a counted dry lap in Race or Free drive appears here, and so does your own best lap.');
    if (chosen) add(panel, 'p', 'You both drive the full car, and they drive as fast as their best dry lap, also when they are not there.', 'dim');
    const invite = button(actions, 'Invite', () => void request.invite().then((said) => said && (about.textContent = said)));
    if (chosen) begin();
    else invite.className = 'primary';
    const strip = add(dock, 'div', '', 'strip');
    for (const event of choices) {
      const [friend] = event.friends!;
      const single = event.kind === 'duel';
      const card = tile(strip, event === chosen, () => {
        career.choose(event);
        draw();
      });
      card.insertAdjacentHTML('afterbegin', icon(single ? 'duel' : 'race'));
      add(card, 'b', single ? friend!.name : 'All together');
      add(card, 'small', single ? `${formatTime(friend!.time)}${career.hasBeaten(friend!) ? ' ★' : ''}` : `${event.friends!.length} friends`);
    }
  };

  const events = (): void => {
    if (career.event.friends) career.choose(nextEvent(career));
    const { event, series } = career;
    const won = career.starsFor(event);
    add(panel, 'h2', KINDS[event.kind]);
    add(panel, 'p', career.round > 0 ? `After race ${career.round} of ${event.rounds!.length}: ${describeTable(career.table()!, 3)} points` : describeEvent(event));
    const goals = add(panel, 'ol', '', 'goals');
    for (const star of STARS) {
      const goal = add(goals, 'li', '', star <= won ? 'won' : star === won + 1 ? 'next' : '');
      add(goal, 'em', '★');
      add(goal, 'span', describeGoal(event, star));
    }
    if (Math.min(...Object.values(career.car.condition)) < 0.7) add(panel, 'p', 'Your car needs a repair.', 'warn');
    begin();
    seriesRow(series, (chosen) => {
      career.choose(nextEvent(career, chosen));
      draw();
    });
    const strip = add(dock, 'div', '', 'strip');
    for (const e of series.events) {
      const ready = career.isReady(e);
      const card = tile(strip, e === event, () => {
        career.choose(e);
        draw();
      });
      card.disabled = !ready;
      card.insertAdjacentHTML('afterbegin', icon(ready ? e.kind : 'lock'));
      add(card, 'b', KINDS[e.kind]);
      if (ready) stars(card, career.starsFor(e));
      else add(card, 'small', `${career.medalsIn(series)}/${CUP_FROM} events`);
    }
  };

  /** A bar for each step, filled as far as the car has come; the next one is shown as an outline. */
  const levelBar = (to: HTMLElement, level: number): void => {
    const steps = add(to, 'span', '', 'levels');
    steps.setAttribute('role', 'img');
    steps.setAttribute('aria-label', `Step ${level} of 3`);
    for (const n of STARS) add(steps, 'i', '', n <= level ? 'on' : n === level + 1 ? 'next' : '');
  };

  const upgradePanel = (id: UpgradeId): void => {
    const { label, gain } = UPGRADES[id];
    const level = career.car.upgrades[id];
    const price = career.upgradePrice(id);
    add(panel, 'h2', label);
    const line = add(panel, 'p', '', 'gain');
    const now = Math.round(career.strength(id) * 100);
    add(line, 'span', gain);
    add(line, 'b', `${now}%`);
    if (price !== null) add(line, 'b', `${Math.round(career.strength(id, 1) * 100)}%`, 'after');
    levelBar(panel, level);
    if (price === null) {
      add(panel, 'p', 'The best there is for this car.', 'dim');
      return;
    }
    const short = price - career.state.money;
    if (short > 0) add(panel, 'p', `You need ${money(short)} more.`, 'dim');
    button(actions, `Fit ${money(price)}`, () => {
      career.upgrade(id);
      request.fitted();
      draw();
    }, 'primary').disabled = short > 0;
  };

  const repairPanel = (id: PartId): void => {
    const price = career.repairPrice(id);
    const share = career.car.condition[id];
    const line = add(panel, 'p', '', 'gain');
    add(line, 'span', 'Condition');
    add(line, 'b', `${Math.floor(share * 100)}%`, share < 0.7 ? 'warn' : '');
    const meter = add(panel, 'span', '', 'meter');
    add(meter, 'i', '', share < 0.4 ? 'low' : '').style.width = `${(share * 100).toFixed(0)}%`;
    if (price === 0) return;
    button(actions, `Repair ${money(price)}`, () => {
      career.repair(id);
      request.fitted(id === 'body' ? share : undefined);
      draw();
    }, id === 'body' ? 'primary' : '').disabled = career.state.money <= 0;
  };

  const setupPanel = (): void => {
    const list = add(panel, 'div', '', 'setup-list');
    for (const id of SETUP_IDS) {
      const { label, less, more } = SETUP[id];
      const now = career.car.setup[id];
      const row = add(list, 'div');
      const move = (text: string, name: string, by: number): void => {
        const b = button(row, text, () => {
          career.adjust(id, by);
          draw();
        });
        b.setAttribute('aria-label', name);
        b.disabled = Math.abs(now + by) > SETUP_RANGE;
      };
      move('−', less, -1);
      const middle = add(row, 'div');
      add(middle, 'b', label);
      const steps = add(middle, 'span', '', 'notches');
      steps.setAttribute('role', 'img');
      steps.setAttribute('aria-label', now === 0 ? 'Middle' : `${Math.abs(now)} towards ${(now < 0 ? less : more).toLowerCase()}`);
      for (let n = -SETUP_RANGE; n <= SETUP_RANGE; n++) add(steps, 'i', '', n === now ? 'on' : '');
      add(middle, 'small', now === 0 ? 'Middle' : now < 0 ? less : more, now === 0 ? '' : 'on');
      move('+', more, 1);
    }
  };

  /** One car for every series that is open, and a tool for everything that can be done to it. */
  const garage = (): void => {
    // The full car that friends race in is always as new.
    if (career.event.friends) career.choose(nextEvent(career));
    const total = PART_IDS.reduce((sum, id) => sum + career.repairPrice(id), 0);
    if (tool === null) {
      const { car } = career.garage;
      add(panel, 'h2', car.name);
      add(panel, 'p', car.note);
      for (const id of UPGRADE_IDS) {
        const line = add(panel, 'p', '', 'gain slim');
        add(line, 'span', UPGRADES[id].gain);
        const meter = add(line, 'span', '', 'meter');
        // From the weakest a car can be to the best of its class.
        add(meter, 'i').style.width = `${Math.max(4, ((career.strength(id) - 0.6) / 0.4) * 100).toFixed(0)}%`;
      }
      if (total > 0) {
        button(actions, `Repair all ${money(total)}`, () => {
          const body = career.bodywork;
          for (const id of PART_IDS) career.repair(id);
          request.fitted(body);
          draw();
        }).disabled = career.state.money <= 0;
      }
    } else if (tool === 'body') {
      add(panel, 'h2', 'Bodywork');
      add(panel, 'p', 'Dents slow the car down on the straights and take grip in fast corners.');
      repairPanel('body');
    } else if (tool === 'setup') setupPanel();
    else if (tool === 'paint') {
      add(panel, 'h2', 'Paint and logos');
      add(panel, 'p', 'Your name, number, colours and sponsors, and how much help you get.');
      button(actions, 'Choose', leave(request.setup), 'primary');
    } else {
      upgradePanel(WORK[tool]);
      const part = tool === 'engine' ? 'engine' : tool === 'drivetrain' ? 'gearbox' : null;
      if (part) repairPanel(part);
    }

    seriesRow(career.garage, (series) => {
      career.garage = series;
      draw();
    });
    const strip = add(dock, 'div', '', 'strip');
    for (const id of TOOLS) {
      const card = tile(strip, id === tool, () => {
        tool = tool === id ? null : id;
        draw();
      });
      const picture = add(card, 'img');
      picture.src = request.pictures[id];
      picture.alt = '';
      add(card, 'b', TOOL_NAMES[id]);
      const work = id === 'engine' || id === 'drivetrain' || id === 'brakes' || id === 'suspension' ? WORK[id] : null;
      if (work) levelBar(card, career.car.upgrades[work]);
      const part = id === 'engine' ? 'engine' : id === 'drivetrain' ? 'gearbox' : id === 'body' ? 'body' : null;
      if (part && career.car.condition[part] < 0.7) card.classList.add('worn');
    }
  };

  const player = (): void => {
    const { code } = request;
    if (code) {
      add(panel, 'p', 'Your player code: type it on another phone or laptop and go on there.');
      add(panel, 'output', code, 'code');
      button(add(panel, 'div', '', 'player-row'), 'Copy, send or log out', leave(() => request.player('mine')));
    } else {
      add(panel, 'p', 'With a player code your career opens on every phone and laptop, and your best laps go on the list for everyone.');
      const row = add(panel, 'div', '', 'player-row');
      button(row, 'Give me a code', leave(() => request.player('new')), 'primary');
      button(row, 'I have a code', leave(() => request.player('enter')));
    }
    const tune = button(add(panel, 'div', '', 'player-row'), '', () => {
      request.music.set(!request.music.on());
      tune.textContent = `Garage music: ${request.music.on() ? 'on' : 'off'}`;
    });
    tune.textContent = `Garage music: ${request.music.on() ? 'on' : 'off'}`;
    add(panel, 'h3', 'Without internet');
    add(panel, 'p', 'This long text holds your whole career as it is now. Keep it in your notes as an extra copy.');
    const field = add(panel, 'textarea');
    field.readOnly = true;
    field.rows = 2;
    field.value = career.code;
    field.setAttribute('aria-label', 'Your career as text');
    const copy = button(panel, 'Copy the text', () => {
      field.select();
      navigator.clipboard.writeText(field.value).then(() => (copy.textContent = 'Copied'), () => (copy.textContent = 'Hold the text to copy it'));
    });
    const old = add(panel, 'textarea');
    old.rows = 2;
    old.placeholder = 'Paste such a text here to bring back a career';
    old.setAttribute('aria-label', 'Text to bring back');
    let found: CareerState | null = null;
    const load = button(panel, 'Bring back', () => {
      if (!found) return;
      career.restore(found);
      tab = 'Garage';
      draw();
    });
    load.disabled = true;
    old.addEventListener('input', () => {
      const read = Career.decode(old.value);
      found = read?.state ?? null;
      load.disabled = !read;
      load.textContent = read ? `Replace mine: ${read.stars} stars, ${money(read.state.money)}` : old.value ? 'Not a complete text' : 'Bring back';
    });
  };

  /** Tells the workshop which part of the screen is left for the car. */
  const settle = (): void => {
    if (form.hidden) return;
    const box = free.getBoundingClientRect();
    // Measured against the sheet itself: while a phone turns, the size of the window runs ahead of the page.
    const all = form.getBoundingClientRect();
    if (all.width < 1 || all.height < 1 || box.height < 1) return;
    const [x, y] = [(at: number) => (at - all.left) / all.width, (at: number) => (at - all.top) / all.height];
    request.view(tab === 'Garage' ? tool : null, [x(box.left), x(box.right), y(box.top), y(box.bottom)]);
  };

  const draw = (): void => {
    // The strip keeps its place while the choice changes.
    const across = dock.querySelector('.strip')?.scrollLeft ?? 0;
    purse.replaceChildren();
    add(purse, 'b', `${career.stars} ★`);
    add(purse, 'span', money(career.state.money));
    tabs.replaceChildren();
    for (const id of TABS) {
      button(tabs, id, () => {
        tab = id;
        tool = null;
        draw();
        panel.scrollTop = 0;
      }).setAttribute('aria-pressed', String(id === tab));
    }
    for (const box of [panel, actions, dock]) box.replaceChildren();
    form.dataset.tab = tab;
    ({ Events: events, Friends: friends, Garage: garage, Player: player })[tab]();
    const strip = dock.querySelector('.strip');
    if (strip) strip.scrollLeft = across;
    settle();
  };
  sheet.onDismiss = leave(request.close);
  draw();
  addEventListener('resize', settle);
  // A phone does not always tell when it is done turning, or when a font or a keyboard moved the page.
  let last = '';
  const watch = setInterval(() => {
    const { left, top, width, height } = free.getBoundingClientRect();
    const now = [left, top, width, height, form.clientWidth, form.clientHeight].map(Math.round).join();
    if (now !== last) settle();
    last = now;
  }, 200);
  void request.friends.fresh.then((known) => {
    request.friends.known = known;
    if (tab === 'Friends' && form.isConnected) draw();
  }, () => undefined);
  dock.querySelector('.tile[aria-pressed="true"]')?.scrollIntoView({ block: 'nearest', inline: 'center' });

  let from: number | null = null;
  free.addEventListener('pointerdown', (e) => {
    from = e.clientX;
    free.setPointerCapture(e.pointerId);
  });
  free.addEventListener('pointermove', (e) => {
    if (from === null) return;
    request.turn((e.clientX - from) / window.innerWidth);
    from = e.clientX;
  });
  for (const type of ['pointerup', 'pointercancel'] as const) free.addEventListener(type, () => (from = null));
  return sheet;
}

/** The next event worth driving: the first one with the fewest stars, in the highest series that is open. */
export function nextEvent(career: Career, series: Series = SERIES.filter((s) => career.isOpen(s)).at(-1)!): CareerEvent {
  const ready = series.events.filter((e) => career.isReady(e));
  const least = Math.min(...ready.map((e) => career.starsFor(e)));
  return ready.find((e) => career.starsFor(e) === least)!;
}
