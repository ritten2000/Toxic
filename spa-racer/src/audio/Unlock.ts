import type { AudioEngine } from './AudioEngine.ts';

/** What a browser counts as a tap or a key. An iPhone wants the end of a touch: the beginning is not enough there. */
const GESTURES = ['pointerdown', 'pointerup', 'touchend', 'click', 'keydown'] as const;

/**
 * Wakes the sound at the first tap or key of the player, and again whenever the phone has taken it away: a call, another
 * app, a locked screen. `allowed` tells whether the game wants to be heard at this moment. Returns how to stop listening.
 */
export function unlockAudio(audio: AudioEngine, allowed: () => boolean): () => void {
  const wake = (): void => {
    if (!audio.awake && allowed()) audio.start();
  };
  // In the capture phase, before a menu keeps the tap to itself.
  for (const type of GESTURES) window.addEventListener(type, wake, { capture: true, passive: true });
  return () => {
    for (const type of GESTURES) window.removeEventListener(type, wake, { capture: true });
  };
}
