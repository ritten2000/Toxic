export interface SheetButton {
  readonly label: string;
  readonly primary?: boolean;
  readonly run: () => void;
}

/** Modal panel over the game. Keys typed in it never reach the car. */
export class Sheet {
  readonly root = document.createElement('div');
  readonly form = document.createElement('form');
  /** Called when the player presses Escape or P; leave empty for a sheet that needs a choice. */
  onDismiss: (() => void) | null = null;

  constructor(parent: HTMLElement, title: string) {
    this.root.className = 'sheet';
    this.root.setAttribute('role', 'dialog');
    this.root.setAttribute('aria-modal', 'true');
    this.root.setAttribute('aria-label', title);
    this.text('h2', title);
    this.root.appendChild(this.form);
    this.form.addEventListener('submit', (e) => e.preventDefault());
    this.root.addEventListener('keyup', (e) => e.stopPropagation());
    this.root.addEventListener('keydown', (e) => {
      e.stopPropagation();
      if (e.code !== 'Escape' && e.code !== 'KeyP') return;
      e.preventDefault();
      this.onDismiss?.();
    });
    parent.appendChild(this.root);
  }

  close(): void {
    this.root.remove();
  }

  text(tag: 'h2' | 'h3' | 'p', content: string): HTMLElement {
    const node = document.createElement(tag);
    node.textContent = content;
    this.form.appendChild(node);
    return node;
  }

  choice<T extends string>(label: string, options: readonly { readonly id: T; readonly label: string }[], value: T, change: (id: T) => void): void {
    this.form.appendChild(choiceSet(label, options, value, change));
  }

  checkbox(label: string, value: boolean, change: (on: boolean) => void): void {
    const l = document.createElement('label');
    l.className = 'inline';
    const input = document.createElement('input');
    input.type = 'checkbox';
    input.name = label;
    input.checked = value;
    input.addEventListener('change', () => change(input.checked));
    const caption = document.createElement('span');
    caption.textContent = label;
    l.append(input, caption);
    this.form.appendChild(l);
  }

  range(label: string, value: number, change: (v: number) => void): void {
    const l = document.createElement('label');
    const caption = document.createElement('span');
    caption.textContent = label;
    const input = document.createElement('input');
    input.type = 'range';
    input.min = '0';
    input.max = '1';
    input.step = '0.05';
    input.value = String(value);
    input.addEventListener('input', () => change(Number(input.value)));
    l.append(caption, input);
    this.form.appendChild(l);
  }

  buttons(...list: readonly SheetButton[]): void {
    const row = document.createElement('div');
    row.className = 'row';
    for (const item of list) {
      const b = document.createElement('button');
      b.type = 'button';
      b.textContent = item.label;
      if (item.primary) b.className = 'primary';
      b.addEventListener('click', item.run);
      row.appendChild(b);
      if (item.primary) queueMicrotask(() => b.focus({ preventScroll: true }));
    }
    this.form.appendChild(row);
  }
}

/** A row of options of which exactly one is chosen. */
export function choiceSet<T extends string>(label: string, options: readonly { readonly id: T; readonly label: string }[], value: T, change: (id: T) => void): HTMLFieldSetElement {
  const set = document.createElement('fieldset');
  const legend = document.createElement('legend');
  legend.textContent = label;
  set.appendChild(legend);
  const name = `choice-${label.toLowerCase().replace(/\W+/g, '-')}`;
  for (const o of options) {
    const l = document.createElement('label');
    const input = document.createElement('input');
    input.type = 'radio';
    input.name = name;
    input.checked = o.id === value;
    input.addEventListener('change', () => change(o.id));
    const caption = document.createElement('span');
    caption.textContent = o.label;
    l.append(input, caption);
    set.appendChild(l);
  }
  return set;
}
