const PATHS = {
  camera: '<path d="M3 8h4l2-3h6l2 3h4v11H3z"/><circle cx="12" cy="13" r="3.4"/>',
  reset: '<path d="M5 12a7 7 0 1 0 2.2-5.1"/><path d="M7.5 2.8v4.4h4.4"/>',
  sliders: '<path d="M4 7h9M17 7h3M4 17h3M11 17h9"/><circle cx="15" cy="7" r="2"/><circle cx="9" cy="17" r="2"/>',
  close: '<path d="M6 6l12 12M18 6L6 18"/>',
} as const;

/** Line icon that inherits the text colour. Decorative: the button carries the accessible name. */
export function icon(name: keyof typeof PATHS): string {
  return `<svg class="icon ${name}" viewBox="0 0 24 24" aria-hidden="true">${PATHS[name]}</svg>`;
}
