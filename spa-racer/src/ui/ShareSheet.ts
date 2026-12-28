import { MAX_NAME, cleanName, type Ghost } from '../race/Ghost.ts';
import { formatTime } from '../physics/LapTiming.ts';
import { WEATHER } from '../weather/WeatherSystem.ts';

export interface ShareRequest {
  readonly lap: Ghost;
  readonly name: string;
  /** Builds the link for a driver name. */
  link(name: string): Promise<string>;
  /** Called once, with the name to remember. */
  closed(name: string): void;
}

/** Small dialog that hands the challenge link to the system share sheet or the clipboard. */
export function openShareSheet(parent: HTMLElement, request: ShareRequest): void {
  const { lap } = request;
  const sheet = document.createElement('div');
  sheet.className = 'sheet';
  sheet.setAttribute('role', 'dialog');
  sheet.setAttribute('aria-modal', 'true');
  sheet.setAttribute('aria-label', 'Share your lap');
  sheet.innerHTML = `
    <form>
      <h2></h2>
      <p>${WEATHER[lap.weather].label}. Whoever opens the link races your ghost.</p>
      <label><span>Your name, shown to them (optional)</span><input name="driver" maxlength="${MAX_NAME}" autocomplete="off" autocapitalize="words" spellcheck="false"></label>
      <div class="row"><button type="submit" class="primary"></button><button type="button" class="copy">Copy link</button><button type="button" class="done">Close</button></div>
      <p class="status" role="status"></p>
      <input class="link" readonly aria-label="Link" hidden>
    </form>`;
  const find = <T extends HTMLElement>(selector: string): T => sheet.querySelector<T>(selector)!;
  const form = find<HTMLFormElement>('form');
  const input = find<HTMLInputElement>('[name=driver]');
  const status = find('.status');
  const share = find<HTMLButtonElement>('.primary');
  const copy = find<HTMLButtonElement>('.copy');
  const box = find<HTMLInputElement>('.link');
  find('h2').textContent = formatTime(lap.time);
  input.value = request.name;
  const canShare = typeof navigator.share === 'function';
  share.textContent = canShare ? 'Share link' : 'Copy link';
  copy.hidden = !canShare;

  // The link must be ready before the tap: browsers only allow sharing directly inside it.
  let url = '';
  let revision = 0;
  const refresh = async (): Promise<void> => {
    const mine = ++revision;
    share.disabled = copy.disabled = true;
    const next = await request.link(cleanName(input.value));
    if (mine !== revision) return;
    url = next;
    box.value = url;
    share.disabled = copy.disabled = false;
  };
  const showLink = (): void => {
    box.hidden = false;
    box.select();
    status.textContent = 'Copy the link below.';
  };
  const copyLink = async (): Promise<void> => {
    try {
      await navigator.clipboard.writeText(url);
      status.textContent = 'Link copied. Paste it in a message.';
    } catch {
      showLink();
    }
  };
  const close = (): void => {
    sheet.remove();
    request.closed(cleanName(input.value));
  };

  input.addEventListener('input', () => void refresh());
  copy.addEventListener('click', () => void copyLink());
  find('.done').addEventListener('click', close);
  form.addEventListener('submit', (e) => {
    e.preventDefault();
    if (!url || share.disabled) return;
    if (!canShare) {
      void copyLink();
      return;
    }
    navigator.share({ title: 'Spa Brace', text: `Beat my ${formatTime(lap.time)} in Spa Brace`, url }).then(
      () => (status.textContent = 'Shared.'),
      (error: unknown) => {
        // Closing the system sheet is not a failure.
        if (!(error instanceof DOMException && error.name === 'AbortError')) void copyLink();
      },
    );
  });
  // Typing a name must not steer the car or change the camera.
  for (const type of ['keydown', 'keyup'] as const) {
    sheet.addEventListener(type, (e) => {
      e.stopPropagation();
      if (type === 'keydown' && e.key === 'Escape') close();
    });
  }
  parent.appendChild(sheet);
  void refresh();
  share.focus();
}
