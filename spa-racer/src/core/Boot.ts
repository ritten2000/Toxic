const TRIES_KEY = 'spabrace:tries';
/** Fresh starts the game makes by itself before it asks the player. */
const TRIES = 3;
/** A phone needs a moment to give back the graphics memory of a page that just closed, ms; longer after every failure. */
const PAUSE = 900;

function tries(): number {
  try {
    return Number(sessionStorage.getItem(TRIES_KEY)) || 0;
  } catch {
    // Without storage the attempts cannot be counted, so the player decides at once.
    return TRIES;
  }
}

function remember(n: number): void {
  try {
    if (n === 0) sessionStorage.removeItem(TRIES_KEY);
    else sessionStorage.setItem(TRIES_KEY, String(n));
  } catch {
    // See above.
  }
}

const visible = (): Promise<void> => new Promise((resolve) => {
  if (!document.hidden) return resolve();
  const look = (): void => {
    if (document.hidden) return;
    document.removeEventListener('visibilitychange', look);
    resolve();
  };
  document.addEventListener('visibilitychange', look);
});

/**
 * Starts the game and starts it over when that fails. An iPhone may take the graphics away at any moment, also halfway
 * through loading: when the app goes to the background, or right after another heavy page.
 */
export async function boot(app: HTMLElement, start: () => Promise<void>): Promise<void> {
  // In the background a phone gives no graphics at all.
  await visible();
  try {
    await start();
    setTimeout(() => remember(0), 10_000);
  } catch (error) {
    console.error(error);
    const tried = tries();
    const message = document.createElement('div');
    message.className = 'interrupted';
    message.setAttribute('role', 'alert');
    const text = document.createElement('p');
    message.append(text);
    app.replaceChildren(message);
    if (tried < TRIES) {
      text.textContent = 'Starting the graphics…';
      remember(tried + 1);
      setTimeout(() => void visible().then(() => location.reload()), PAUSE * (tried + 1));
      return;
    }
    remember(0);
    text.textContent = 'The graphics did not start. Close other apps or tabs and try again.';
    const again = document.createElement('button');
    again.textContent = 'Try again';
    again.addEventListener('click', () => location.reload());
    const detail = document.createElement('small');
    detail.textContent = error instanceof Error ? error.message : String(error);
    message.append(again, detail);
  }
}
