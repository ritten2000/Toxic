import type { AudioEngine } from '../audio/AudioEngine.ts';
import { icon } from './icons.ts';

/** A small speaker in the corner, to be made before `unlockAudio` is called: silences the game, and when it speaks again lets hear and read whether that works. */
export class SoundButton {
  private readonly root = document.createElement('button');
  private readonly note = document.createElement('p');
  private readonly audio: AudioEngine;
  private timer = 0;
  private asleep = false;

  constructor(parent: HTMLElement, audio: AudioEngine, on: boolean, change: (on: boolean) => void) {
    this.audio = audio;
    const { root, note } = this;
    root.type = 'button';
    root.className = 'sound-button';
    root.innerHTML = icon('sound');
    note.className = 'sound-note';
    note.setAttribute('role', 'status');
    this.show(on);
    // The tap itself wakes the sound, so whether it slept has to be asked before `unlockAudio` gets the tap.
    for (const type of ['pointerdown', 'keydown'] as const) window.addEventListener(type, () => (this.asleep = !audio.heard), { capture: true, passive: true });
    root.addEventListener('click', () => {
      root.blur();
      const off = root.classList.contains('off');
      // While nothing can be heard, a tap asks for sound and not for silence.
      if (off || this.asleep) {
        this.asleep = false;
        if (off) change(true);
        void this.test();
      } else change(false);
    });
    parent.append(root, note);
  }

  show(on: boolean): void {
    this.root.classList.toggle('off', !on);
    this.root.setAttribute('aria-label', on ? 'Sound is on' : 'Sound is off');
    this.root.setAttribute('aria-pressed', String(on));
  }

  /** Plays a sound and tells what came of it. */
  async test(): Promise<void> {
    const { note } = this;
    note.textContent = 'Testing the sound…';
    note.textContent = await this.audio.test();
    clearTimeout(this.timer);
    this.timer = window.setTimeout(() => (note.textContent = ''), 6000);
  }
}
