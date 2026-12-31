const PATHS = {
  camera: '<path d="M3 8h4l2-3h6l2 3h4v11H3z"/><circle cx="12" cy="13" r="3.4"/>',
  reset: '<path d="M5 12a7 7 0 1 0 2.2-5.1"/><path d="M7.5 2.8v4.4h4.4"/>',
  sliders: '<path d="M4 7h9M17 7h3M4 17h3M11 17h9"/><circle cx="15" cy="7" r="2"/><circle cx="9" cy="17" r="2"/>',
  pause: '<path d="M8 5v14M16 5v14"/>',
  back: '<path d="M14.5 5L7.5 12l7 7"/>',
  lock: '<rect x="5.5" y="11" width="13" height="9"/><path d="M8.5 11V8a3.5 3.5 0 0 1 7 0v3"/>',
  race: '<path d="M6 21V4M6 4.5c4-2 7 2 12 0v8.5c-5 2-8-2-12 0M10 4v9M14 5.200v8.6M6 9c4-2 7 2 12 0"/>',
  duel: '<path d="M4 17l5-5-5-5M10 17l5-5-5-5"/><path d="M20 6v12"/>',
  knockout: '<circle cx="12" cy="12" r="8.5"/><path d="M8.8 8.800l6.4 6.400M15.2 8.800l-6.4 6.4"/>',
  endurance: '<path d="M7 3.500h10M7 20.500h10M8 3.500c0 5 8 6 8 8.500s-8 3.5-8 8.500M16 3.500c0 5-8 6-8 8.500s8 3.5 8 8.5"/>',
  time: '<circle cx="12" cy="13.5" r="7.5"/><path d="M12 13.500V9M10 3h4M12 3v3M18 6.500l1.5 1.5"/>',
  speed: '<path d="M4 17.500a9 9 0 1 1 16 0M12 14l4-5"/><circle cx="12" cy="14.5" r="1.4"/>',
  drag: '<path d="M12 3v18"/><circle cx="7.5" cy="6" r="1.8"/><circle cx="7.5" cy="12" r="1.8"/><circle cx="7.5" cy="18" r="1.8"/><circle cx="16.5" cy="6" r="1.8"/><circle cx="16.5" cy="12" r="1.8"/><circle cx="16.5" cy="18" r="1.8"/>',
  cup: '<path d="M8 4h8v5a4 4 0 0 1-8 0zM8 5.500H4.500c0 3 1.5 4.5 3.8 4.800M16 5.500h3.500c0 3-1.5 4.5-3.8 4.800M12 13v4M8.5 20h7M10 17h4v3h-4z"/>',
  sound: '<path d="M4 9.500h3.500L12 5.500v13l-4.500-4H4z"/><path class="waves" d="M15.500 9a4.500 4.500 0 0 1 0 6M18 6.500a8 8 0 0 1 0 11"/><path class="cross" d="M15.500 9.500l5 5M20.500 9.500l-5 5"/>',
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
