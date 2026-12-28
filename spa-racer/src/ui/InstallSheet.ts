import { Sheet } from './Sheet.ts';

/** On an iPhone only the player can put a web page on the home screen, so this explains how. */
export function openInstallSheet(parent: HTMLElement): void {
  const sheet = new Sheet(parent, 'Play it as an app');
  sheet.text('p', 'Full screen, with its own icon, and it also works without internet.');
  const steps = document.createElement('ol');
  steps.className = 'steps';
  for (const text of ['In Safari, tap ••• next to the address, then Share. Some iPhones show the Share button right away.', 'Swipe the panel up. Not in the list? Tap “View More”.', 'Choose “Add to Home Screen”, leave “Open as Web App” on and tap Add.', 'Open Spa Brace from the new icon.']) {
    steps.appendChild(document.createElement('li')).textContent = text;
  }
  sheet.form.appendChild(steps);
  sheet.text('p', 'The app keeps its own settings and best laps, apart from the ones in the browser.').className = 'dim';
  sheet.onDismiss = () => sheet.close();
  sheet.buttons({ label: 'Close', primary: true, run: () => sheet.close() });
}
