import type { Account } from '../online/Account.ts';
import { MAX_NAME, cleanName } from '../race/Ghost.ts';
import { Sheet, type SheetButton } from './Sheet.ts';

export type PlayerPage = 'new' | 'enter' | 'mine';

export interface PlayerRequest {
  readonly account: Account;
  readonly name: string;
  /** Says what a career holds, such as "12 stars, 5,200 cr". */
  describe(save: object): string;
  /** The career on this device; empty when it has only just begun. */
  readonly here: string;
  /** Remembers the name of a new player. */
  named(name: string): void;
  closed(): void;
}

const NO_CONNECTION = 'No connection with the storage. Your career is safe on this device: try again later.';

/** The player code: get one, log in with one, or look at yours. */
export function openPlayerSheet(parent: HTMLElement, first: PlayerPage, request: PlayerRequest): void {
  const { account } = request;
  const sheet = new Sheet(parent, 'Player');
  const { form } = sheet;
  form.classList.add('player');
  const close = (): void => {
    sheet.close();
    request.closed();
  };
  const field = (label: string, value: string, most: number): HTMLInputElement => {
    const l = document.createElement('label');
    const caption = document.createElement('span');
    caption.textContent = label;
    const input = document.createElement('input');
    input.value = value;
    input.maxLength = most;
    input.autocomplete = 'off';
    input.spellcheck = false;
    l.append(caption, input);
    form.appendChild(l);
    return input;
  };
  const status = (text = ''): HTMLElement => {
    const p = sheet.text('p', text);
    p.className = 'status';
    p.setAttribute('role', 'status');
    return p;
  };
  const page = (title: string, dismiss: (() => void) | null): void => {
    form.replaceChildren();
    form.onsubmit = null;
    sheet.text('h2', title);
    sheet.onDismiss = dismiss;
  };
  const last = (): HTMLButtonElement[] => [...form.querySelectorAll<HTMLButtonElement>('.row:last-of-type button')];

  const showCode = (): void => {
    const code = document.createElement('output');
    code.className = 'code';
    code.textContent = account.code;
    form.appendChild(code);
  };
  const codeButtons = (...others: readonly SheetButton[]): void => {
    const code = account.code!;
    const message = `My player code for Spa Brace: ${code}\n${location.origin}${location.pathname}`;
    const note = status();
    sheet.buttons(
      { label: 'Copy', run: () => void navigator.clipboard.writeText(code).then(() => (note.textContent = 'Copied. Paste it in your notes.'), () => (note.textContent = 'Hold the code to copy it.')) },
      ...(typeof navigator.share === 'function' ? [{ label: 'Send to myself', run: () => void navigator.share({ title: 'Spa Brace', text: message }).then(() => (note.textContent = 'Sent.'), () => undefined) }] : []),
      ...others,
    );
  };

  const fresh = (): void => {
    page('New player', close);
    sheet.text('p', 'You get a code. With it your career opens on every phone and laptop, and your best laps go on the list for everyone.');
    const name = field('Your name, shown on the list', request.name, MAX_NAME);
    name.autocapitalize = 'words';
    const note = status();
    const make = (): void => {
      const text = cleanName(name.value);
      if (!/[\p{L}\p{N}]/u.test(text)) {
        note.textContent = 'Type your name first.';
        name.focus();
        return;
      }
      const buttons = last();
      buttons.forEach((b) => (b.disabled = true));
      note.textContent = 'One moment…';
      request.named(text);
      account.create(text).then(keep, () => {
        note.textContent = NO_CONNECTION;
        buttons.forEach((b) => (b.disabled = false));
      });
    };
    sheet.buttons({ label: 'Give me my code', primary: true, run: make }, { label: 'I have a code', run: enter }, { label: 'Not now', run: close });
    form.onsubmit = make;
  };

  /** Not to be closed by accident: the code is the only key. */
  const keep = (): void => {
    page('This is your key. Save it!', null);
    showCode();
    sheet.text('p', 'Type this code on another phone or laptop and your career is there. Without it nobody can get it back, and whoever has it can play as you.');
    codeButtons({
      label: 'I saved it', primary: true, run: () => {
        account.note();
        close();
      },
    });
  };

  const enter = (): void => {
    page('I have a code', close);
    const code = field('Your player code', '', 14);
    code.placeholder = '47ABC-XXXXXX';
    code.autocapitalize = 'characters';
    code.className = 'code';
    const note = status();
    const look = (): void => {
      const buttons = last();
      buttons.forEach((b) => (b.disabled = true));
      note.textContent = 'One moment…';
      account.find(code.value).then((found) => {
        if (!found) {
          note.textContent = 'Nobody has this code. Check every letter: there is no O, I, L, 0 or 1 after the dash.';
          return;
        }
        const go = (): void => {
          found.enter();
          mine(`Welcome back, ${found.player.name}!`);
        };
        if (request.here) confirm(found.player.name, request.describe(found.player.save), go);
        else go();
      }, () => (note.textContent = NO_CONNECTION)).finally(() => buttons.forEach((b) => (b.disabled = false)));
    };
    sheet.buttons({ label: 'Log in', primary: true, run: look }, { label: 'New player', run: fresh }, { label: 'Back', run: close });
    form.onsubmit = look;
    code.focus();
  };

  const confirm = (name: string, there: string, go: () => void): void => {
    page(`Welcome back, ${name}!`, enter);
    sheet.text('p', `Your career online: ${there}.`);
    sheet.text('p', `It replaces the career on this device: ${request.here}.${account.code ? '' : ' Want to keep that one? Go back and choose New player first.'}`);
    sheet.buttons({ label: 'Use my online career', primary: true, run: go }, { label: 'Back', run: enter });
  };

  const mine = (title = 'Your player code'): void => {
    page(title, close);
    showCode();
    sheet.text('p', {
      saved: 'Your career is safe online. Type this code on another phone or laptop to go on there.',
      new: 'Your career is being saved online. Type this code on another phone or laptop to go on there.',
      offline: 'No connection just now: your last changes are on this device and go online later.',
      conflict: 'You have to choose between two careers first: go back to the title.',
    }[account.state]);
    codeButtons({ label: 'Log out here', run: out }, { label: 'Delete online', run: erase }, { label: 'Close', primary: true, run: close });
  };

  const out = (): void => {
    page('Log out on this device?', () => mine());
    showCode();
    sheet.text('p', account.state === 'saved' ? 'Your career stays online. Did you save the code? You need it to come back.' : 'Your last changes are not online yet. Did you save the code? You need it to come back.');
    sheet.buttons({ label: 'Stay', primary: true, run: () => mine() }, {
      label: 'Log out', run: () => {
        account.leave();
        close();
      },
    });
  };

  const erase = (): void => {
    page('Delete everything online?', () => mine());
    sheet.text('p', 'Your name, code, career and best laps disappear from the storage. The career on this device stays.');
    const note = status();
    sheet.buttons({ label: 'Keep it', primary: true, run: () => mine() }, { label: 'Delete', run: () => void account.remove().then(close, () => (note.textContent = NO_CONNECTION)) });
  };

  if (account.code) (account.noted ? mine : keep)();
  else if (first === 'enter') enter();
  else fresh();
}

/** Two devices both went on: the player says which career counts. */
export function openChoiceSheet(parent: HTMLElement, here: string, there: string, choose: (mine: boolean) => void): void {
  const sheet = new Sheet(parent, 'Which career do you want?');
  sheet.text('p', 'You played on two devices without a connection in between. One of the two goes on, the other is lost.');
  const pick = (mine: boolean) => (): void => {
    sheet.close();
    choose(mine);
  };
  sheet.buttons({ label: `This device: ${here}`, run: pick(true) }, { label: `Online: ${there}`, run: pick(false) });
}
