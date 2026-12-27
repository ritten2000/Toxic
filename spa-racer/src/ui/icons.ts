const PATHS = {
  camera: '<path d="M3 8h4l2-3h6l2 3h4v11H3z"/><circle cx="12" cy="13" r="3.4"/>',
  reset: '<path d="M5 12a7 7 0 1 0 2.2-5.1"/><path d="M7.5 2.8v4.4h4.4"/>',
  sliders: '<path d="M4 7h9M17 7h3M4 17h3M11 17h9"/><circle cx="15" cy="7" r="2"/><circle cx="9" cy="17" r="2"/>',
  pause: '<path d="M8 5v14M16 5v14"/>',
  close: '<path d="M6 6l12 12M18 6L6 18"/>',
} as const;

/** Pedal faces with rubber treads: a tall accelerator and a wide brake. */
export const PEDALS = {
  throttle: '<svg class="pedal-face" viewBox="0 0 48 96" aria-hidden="true"><path d="M10 2h28l8 10v72l-8 10H10L2 84V12z"/><path class="tread" d="M13 18h22M13 33h22M13 48h22M13 63h22M13 78h22"/></svg>',
  brake: '<svg class="pedal-face" viewBox="0 0 76 60" aria-hidden="true"><path d="M10 2h56l8 9v38l-8 9H10l-8-9V11z"/><path class="tread" d="M16 17h44M16 30h44M16 43h44"/></svg>',
} as const;

/** Line icon that inherits the text colour. Decorative: the button carries the accessible name. */
export function icon(name: keyof typeof PATHS): string {
  return `<svg class="icon ${name}" viewBox="0 0 24 24" aria-hidden="true">${PATHS[name]}</svg>`;
}
