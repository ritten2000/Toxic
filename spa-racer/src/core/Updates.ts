/** When this build was made, milliseconds since 1970; filled in by vite.config.ts. */
const BUILD = Number(import.meta.env.VITE_BUILD);
/** Time between two looks while the game stays open, ms. */
const EVERY = 5 * 60_000;
const TRIED = 'spabrace:update';

/** Short name of this version: the day and time it was built, in the player's own time. */
export const VERSION = new Date(BUILD).toLocaleString('en-GB', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' });

/**
 * Finds out that a newer version is online. A phone keeps a game on the home screen in memory for days and goes on with the
 * old one, so the page has to look by itself every time it comes back into view.
 */
export class Updates {
  /** Called once a newer version is there. */
  onReady: (() => void) | null = null;
  /** Frees the graphics of the running game: a phone cannot hold the old and the new one side by side. */
  release: (() => void) | null = null;
  private newest = BUILD;
  private last = 0;

  constructor() {
    // A native shell is updated by the store.
    if (!import.meta.env.PROD || 'Capacitor' in window) return;
    const look = (): void => {
      if (!document.hidden) void this.look();
    };
    document.addEventListener('visibilitychange', look);
    window.addEventListener('pageshow', look);
    setInterval(look, EVERY);
    look();
  }

  get ready(): boolean {
    return this.newest > BUILD;
  }

  /** Loads the newer version. By itself this happens once per version, so a slow server can never keep the page reloading. */
  load(byHand: boolean): void {
    if (!this.ready) return;
    const target = String(this.newest);
    try {
      if (!byHand && sessionStorage.getItem(TRIED) === target) return;
      sessionStorage.setItem(TRIED, target);
    } catch {
      // Without storage only the button reloads.
      if (!byHand) return;
    }
    this.release?.();
    setTimeout(() => location.reload(), 500);
  }

  private async look(): Promise<void> {
    const now = Date.now();
    if (this.ready || now - this.last < 5000) return;
    this.last = now;
    try {
      const response = await fetch(`${import.meta.env.BASE_URL}version.json`, { cache: 'no-store' });
      if (!response.ok) return;
      const { build } = (await response.json()) as { build?: unknown };
      if (typeof build !== 'number' || build <= BUILD) return;
      this.newest = build;
      this.onReady?.();
    } catch {
      // No connection: the next look tries again.
    }
  }
}
