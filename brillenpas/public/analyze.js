// Analyse van een productfoto (vooraanzicht): achtergrond weghalen, glazen terugvinden,
// en van daaruit de schaal bepalen. Pure functies op RGBA-pixels, ook testbaar in Node.

const median = (a) => a.sort((x, y) => x - y)[a.length >> 1];

function background(px, w, h) {
  const ch = [[], [], []];
  const push = (x, y) => { const i = (y * w + x) * 4; for (let c = 0; c < 3; c++) ch[c].push(px[i + c]); };
  for (let x = 0; x < w; x++) { push(x, 0); push(x, h - 1); }
  for (let y = 0; y < h; y++) { push(0, y); push(w - 1, y); }
  return ch.map(median);
}

/** Samenhangende gebieden waar test(i) waar is. */
function components(w, h, test) {
  const label = new Int32Array(w * h);
  const stack = new Int32Array(w * h);
  const list = [];
  for (let s = 0; s < w * h; s++) {
    if (label[s] || !test(s)) continue;
    const id = list.length + 1;
    const c = { id, area: 0, x0: w, x1: 0, y0: h, y1: 0, border: false };
    let n = 0;
    stack[n++] = s; label[s] = id;
    while (n) {
      const i = stack[--n], x = i % w, y = (i / w) | 0;
      c.area++;
      if (x < c.x0) c.x0 = x; if (x > c.x1) c.x1 = x;
      if (y < c.y0) c.y0 = y; if (y > c.y1) c.y1 = y;
      if (x === 0 || y === 0 || x === w - 1 || y === h - 1) c.border = true;
      if (x > 0 && !label[i - 1] && test(i - 1)) { label[i - 1] = id; stack[n++] = i - 1; }
      if (x < w - 1 && !label[i + 1] && test(i + 1)) { label[i + 1] = id; stack[n++] = i + 1; }
      if (y > 0 && !label[i - w] && test(i - w)) { label[i - w] = id; stack[n++] = i - w; }
      if (y < h - 1 && !label[i + w] && test(i + w)) { label[i + w] = id; stack[n++] = i + w; }
    }
    list.push(c);
  }
  return { label, list };
}

const union = (cs) => ({ x0: Math.min(...cs.map((c) => c.x0)), x1: Math.max(...cs.map((c) => c.x1)) + 1, y0: Math.min(...cs.map((c) => c.y0)), y1: Math.max(...cs.map((c) => c.y1)) + 1 });

function plausiblePair(l, r, box) {
  const W = box.x1 - box.x0, H = box.y1 - box.y0;
  const lw = l.x1 - l.x0, rw = r.x1 - r.x0, lh = l.y1 - l.y0, rh = r.y1 - r.y0;
  const near = (a, b, tol) => Math.abs(a - b) <= tol * Math.max(a, b);
  const mid = (box.x0 + box.x1) / 2;
  return near(lw, rw, 0.12) && near(lh, rh, 0.15) && lw > 0.22 * W && lw < 0.48 * W && lh > 0.3 * H
    && Math.abs((l.x0 + r.x1) / 2 - mid) < 0.06 * W && Math.abs(l.y0 - r.y0) < 0.12 * H && l.x1 <= r.x0;
}

/** Getinte glazen: groei vanuit het midden van elke helft zolang de kleur geleidelijk verloopt. */
function growTinted(px, w, h, box, isBg) {
  const W = box.x1 - box.x0, H = box.y1 - box.y0;
  const grow = (sx, sy) => {
    const seen = new Uint8Array(w * h), stack = [sy * w + sx];
    seen[stack[0]] = 1;
    const c = { x0: w, x1: 0, y0: h, y1: 0, seen, area: 0 };
    const step = (i, j) => {
      if (seen[j] || isBg[j]) return;
      const a = i * 4, b = j * 4;
      if (Math.max(Math.abs(px[a] - px[b]), Math.abs(px[a + 1] - px[b + 1]), Math.abs(px[a + 2] - px[b + 2])) > 7) return;
      seen[j] = 1; stack.push(j);
    };
    while (stack.length) {
      const i = stack.pop(), x = i % w, y = (i / w) | 0;
      c.area++;
      if (x < c.x0) c.x0 = x; if (x > c.x1) c.x1 = x;
      if (y < c.y0) c.y0 = y; if (y > c.y1) c.y1 = y;
      if (x > 0) step(i, i - 1); if (x < w - 1) step(i, i + 1);
      if (y > 0) step(i, i - w); if (y < h - 1) step(i, i + w);
    }
    return c;
  };
  const cy = Math.round(box.y0 + H * 0.52);
  const l = grow(Math.round(box.x0 + W * 0.26), cy), r = grow(Math.round(box.x0 + W * 0.74), cy);
  const fills = (c) => c.area > 0.6 * (c.x1 - c.x0 + 1) * (c.y1 - c.y0 + 1);
  if (!fills(l) || !fills(r)) return null;
  const lb = union([l]), rb = union([r]);
  if (!plausiblePair(lb, rb, box)) return null;
  const mask = new Uint8Array(w * h);
  for (let i = 0; i < mask.length; i++) mask[i] = l.seen[i] | r.seen[i];
  return { boxes: [lb, rb], mask };
}

/**
 * Volledige glasopening per kant. In een productfoto zie je de poten door de glazen heen; die
 * onderbreken de opening. Een glas is (bijna) bol, dus de convexe omhullende vult dat gat weer op.
 */
function fillHulls(w, h, boxes, test) {
  const out = new Uint8Array(w * h);
  const cross = (o, a, b) => (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]);
  boxes.forEach((b, side) => {
    const pts = [];
    for (let y = b.y0; y < b.y1; y++) {
      let l = -1, r = -1;
      for (let x = b.x0; x < b.x1; x++) if (test(y * w + x, side)) { if (l < 0) l = x; r = x; }
      if (l >= 0) { pts.push([l, y]); if (r > l) pts.push([r, y]); }
    }
    pts.sort((p, q) => p[0] - q[0] || p[1] - q[1]);
    const half = (list) => { const s = []; for (const p of list) { while (s.length > 1 && cross(s.at(-2), s.at(-1), p) <= 0) s.pop(); s.push(p); } return s.slice(0, -1); };
    const hull = [...half(pts), ...half([...pts].reverse())];
    for (let y = b.y0; y < b.y1; y++) {
      let l = Infinity, r = -Infinity;
      hull.forEach((p, i) => {
        const q = hull[(i + 1) % hull.length];
        if (y < Math.min(p[1], q[1]) || y > Math.max(p[1], q[1])) return;
        const xs = p[1] === q[1] ? [p[0], q[0]] : [p[0] + ((y - p[1]) / (q[1] - p[1])) * (q[0] - p[0])];
        for (const x of xs) { l = Math.min(l, x); r = Math.max(r, x); }
      });
      for (let x = Math.ceil(l); x <= r; x++) out[y * w + x] = 1;
    }
  });
  return out;
}

/**
 * Slagschaduw van de tafel onder de bril weghalen (zet isBg op 1). Van onderen bekeken wordt schaduw
 * geleidelijk donkerder en is ze kleurloos; een montuurrand is een sprong. Naast het raakpunt ligt er
 * ook een sliert schaduw los onder het montuur: die heeft de gewone achtergrond weer boven zich.
 */
function removeShadow(px, w, h, bg, box, isBg, outside) {
  const H = box.y1 - box.y0, top = Math.round(box.y0 + H * 0.55), maxStep = 34 * Math.min(1.8, Math.max(1, 1000 / w));
  const lum = (i) => (px[i * 4] / bg[0] + px[i * 4 + 1] / bg[1] + px[i * 4 + 2] / bg[2]) * 85;
  const grey = (i) => { const r = [0, 1, 2].map((c) => px[i * 4 + c] / bg[c]); return Math.max(...r) - Math.min(...r) < 0.2; };
  const cut = new Map();
  let any = false;
  for (let x = box.x0; x < box.x1; x++) {
    let y = box.y1;
    for (;;) {
      while (y > top && isBg[(y - 1) * w + x]) y--;
      if (y <= top || (y < h && !outside(y * w + x))) break;
      const from = y - 1;
      // Losse sliert of vlek: helemaal kleurloos, dun of licht, met erboven weer gewone achtergrond.
      let k = from, light = true;
      while (k > top && !isBg[k * w + x] && grey(k * w + x)) { if (lum(k * w + x) < 140) light = false; k--; }
      if (k > top && isBg[k * w + x] && outside(k * w + x) && (light || from - k < H * 0.12)) {
        for (let q = k + 1; q <= from; q++) isBg[q * w + x] = 1;
        any = true; y = k + 1;
        continue;
      }
      let prev = y < h ? lum(y * w + x) : 255, end = y; // [end, from] is schaduw
      while (y > top) {
        const i = (y - 1) * w + x, v = lum(i);
        if (isBg[i] || !grey(i) || prev - v > maxStep || v > prev + 2 || v < 60) break;
        prev = v; y--; end = y;
      }
      cut.set(x, [end, from]);
      break;
    }
  }
  // De onderrand van een montuur is glad: een kolom die dieper snijdt dan haar buren zit fout.
  const r = Math.max(3, Math.round(w * 0.02));
  for (const [x, [end, from]] of cut) {
    const near = [];
    for (let q = x - r; q <= x + r; q++) if (cut.has(q)) near.push(cut.get(q)[0]);
    const stop = Math.max(end, near.sort((a, b) => a - b)[near.length >> 1] - 1);
    for (let q = stop; q <= from; q++) { isBg[q * w + x] = 1; any = true; }
  }
  return any;
}

/**
 * @returns {{bg:number[], box:object, isBg:Uint8Array, lenses:object[]|null, tinted:boolean, lensMask:Uint8Array|null, symmetry:number, score:number}|null}
 */
export function analyze(px, w, h, tol = 24) {
  const bg = background(px, w, h);
  const diff = (i) => Math.max(Math.abs(px[i * 4] - bg[0]), Math.abs(px[i * 4 + 1] - bg[1]), Math.abs(px[i * 4 + 2] - bg[2]));
  const fg = components(w, h, (i) => diff(i) > tol);
  const minArea = w * h * 0.0015;
  const big = fg.list.filter((c) => c.area > minArea);
  if (!big.length) return null;
  const main = big.reduce((a, b) => (b.area > a.area ? b : a));
  // Losse delen (logo's, tekst, tweede bril) die niet op dezelfde hoogte liggen tellen niet mee.
  const parts = big.filter((c) => c === main || (c.y0 < main.y1 && c.y1 > main.y0 && c.area > main.area * 0.05));
  const box = union(parts);
  const keep = new Set(parts.map((c) => c.id));

  const bgc = components(w, h, (i) => diff(i) <= tol);
  const W = box.x1 - box.x0, H = box.y1 - box.y0, mid = (box.x0 + box.x1) / 2;
  const holes = bgc.list.filter((c) => !c.border && c.area > W * H * 0.008);
  const left = holes.filter((c) => c.x1 < mid), right = holes.filter((c) => c.x0 > mid);
  const isBg = new Uint8Array(w * h);
  for (let i = 0; i < isBg.length; i++) isBg[i] = bgc.label[i] || !keep.has(fg.label[i]) ? 1 : 0;

  let lenses = null, tinted = false, lensMask = null, opening = null;
  if (left.length && right.length) {
    const pair = [union(left), union(right)];
    if (plausiblePair(...pair, box)) {
      lenses = pair;
      const ids = [left, right].map((cs) => new Set(cs.map((c) => c.id)));
      opening = fillHulls(w, h, pair, (i, side) => ids[side].has(bgc.label[i]));
    }
  }
  if (!lenses) {
    // Verlopende glazen gaan onderaan soms over in de achtergrondkleur; dat deel hoort bij het glas.
    const outside = isBg.slice();
    for (let i = 0; i < outside.length; i++) if (outside[i] && bgc.label[i] && !bgc.list[bgc.label[i] - 1].border) outside[i] = 0;
    const t = growTinted(px, w, h, box, outside);
    if (t) { lenses = t.boxes; tinted = true; lensMask = t.mask; opening = fillHulls(w, h, lenses, (i) => t.mask[i]); }
  }

  // Buiten = de echte achtergrond, of een stuk dat door de schaduw zelf is ingesloten naast het montuur.
  // Lichte spikkels aan de binnenkant van de glasrand horen daar niet bij.
  const besideLens = (c) => c.area > W * H * 0.002 && lenses.every((b) => (c.x0 + c.x1) / 2 < b.x0 - W * 0.03 || (c.x0 + c.x1) / 2 > b.x1 + W * 0.03);
  const outer = lenses && new Set(bgc.list.filter((c) => c.border || besideLens(c)).map((c) => c.id));
  if (lenses && removeShadow(px, w, h, bg, box, isBg, (i) => !bgc.label[i] || outer.has(bgc.label[i]))) {
    const rest = components(w, h, (i) => !isBg[i]), ok = rest.list.filter((c) => c.area > minArea);
    if (ok.length) {
      const ids = new Set(ok.map((c) => c.id));
      for (let i = 0; i < isBg.length; i++) if (!isBg[i] && !ids.has(rest.label[i])) isBg[i] = 1;
      Object.assign(box, union(ok));
    }
  }

  let same = 0, any = 0;
  for (let y = box.y0; y < box.y1; y += 2) for (let x = box.x0; x < mid; x += 2) {
    const a = !isBg[y * w + x], b = !isBg[y * w + (box.x0 + box.x1 - 1 - x)];
    if (a || b) { any++; if (a && b) same++; }
  }
  const symmetry = any ? same / any : 0;
  let solid = 0;
  for (let y = box.y0; y < box.y1; y++) for (let x = box.x0; x < box.x1; x++) { const i = y * w + x; if (!isBg[i] && !lensMask?.[i]) solid++; }
  const drawing = solid < 0.12 * W * H; // maattekening: enkel dunne lijnen
  const aspect = W / H;
  const cropped = box.x0 <= 1 || box.x1 >= w - 1;
  const score = symmetry + (lenses ? 1 : 0) + (aspect > 1.9 && aspect < 4 ? 0.4 : 0) - (cropped ? 0.8 : 0) - (drawing ? 0.7 : 0);
  return { bg, box, isBg, drawing, lenses, tinted, lensMask, opening, symmetry, score };
}

/** Standaardvakken als de glazen niet herkend zijn; de gebruiker versleept ze. */
export function guessLenses({ box }) {
  const W = box.x1 - box.x0, H = box.y1 - box.y0;
  const y0 = box.y0 + H * 0.1, y1 = box.y1 - H * 0.08;
  return [
    { x0: box.x0 + W * 0.06, x1: box.x0 + W * 0.44, y0, y1 },
    { x0: box.x1 - W * 0.44, x1: box.x1 - W * 0.06, y0, y1 },
  ];
}

/**
 * Schaal van de foto. De afstand tussen de midden van beide glazen is per definitie
 * glasbreedte + brug. Die maat is onafhankelijk van hoe diep het glas in de rand zit.
 */
export function photoScale({ box, lenses, lens, bridge, total }) {
  const wPx = box.x1 - box.x0;
  if (lens && bridge && lenses) {
    const [l, r] = lenses;
    const dPx = (r.x0 + r.x1 - l.x0 - l.x1) / 2;
    const mmPerPx = (lens + bridge) / dPx;
    const width = wPx * mmPerPx;
    return { mmPerPx, width, mismatch: total ? width / total - 1 : null, source: 'glas + brug' };
  }
  if (total) return { mmPerPx: total / wPx, width: total, mismatch: null, source: 'totale breedte' };
  return null;
}

/** RGBA met transparante achtergrond en doorzichtige glazen. */
export function cutout(px, w, h, a, lenses, lensOpacity) {
  const out = new Uint8ClampedArray(px.length);
  const inLens = (x, y) => lenses.some((b) => {
    const nx = (x - (b.x0 + b.x1) / 2) / ((b.x1 - b.x0) / 2), ny = (y - (b.y0 + b.y1) / 2) / ((b.y1 - b.y0) / 2);
    return Math.abs(nx) ** 4 + Math.abs(ny) ** 4 < 0.92;
  });
  const { bg, isBg, lensMask, opening } = a;
  const off = (p) => Math.max(Math.abs(px[p] - bg[0]), Math.abs(px[p + 1] - bg[1]), Math.abs(px[p + 2] - bg[2]));
  const tint = [0, 0, 0];
  if (lensMask) {
    let n = 0;
    for (let i = 0; i < lensMask.length; i++) if (lensMask[i]) { n++; for (let c = 0; c < 3; c++) tint[c] += px[i * 4 + c]; }
    for (let c = 0; c < 3; c++) tint[c] /= n;
  }
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const i = y * w + x, p = i * 4;
    if (opening?.[i]) {
      // Poten achter het glas horen niet op je gezicht: helder glas wordt leeg, getint glas egaal.
      if (lensMask) {
        for (let c = 0; c < 3; c++) out[p + c] = lensMask[i] ? px[p + c] : tint[c];
        out[p + 3] = 255 * lensOpacity;
      }
      continue;
    }
    if (isBg[i]) continue;
    let alpha = 1;
    let edge = false, near = 0;
    for (let dy = -2; dy <= 2; dy++) for (let dx = -2; dx <= 2; dx++) {
      const X = x + dx, Y = y + dy;
      if (X < 0 || Y < 0 || X >= w || Y >= h || isBg[Y * w + X]) edge = true;
      else near = Math.max(near, off((Y * w + X) * 4));
    }
    // Meet de rand af aan het montuur ernaast: een dunne gouden draad verschilt weinig van
    // de achtergrond maar moet in het midden toch dekkend zijn.
    if (edge) alpha = Math.min(1, off(p) / Math.min(90, Math.max(36, near)));
    // Achtergrondkleur uit de halfdoorzichtige rand halen, anders zie je een lichte halo.
    for (let c = 0; c < 3; c++) out[p + c] = (px[p + c] - (1 - alpha) * bg[c]) / alpha;
    // Glazen niet herkend: gebruik de getekende kaders.
    if (lensOpacity < 1 && !a.lenses && inLens(x, y)) alpha *= lensOpacity;
    out[p + 3] = alpha * 255;
  }
  return out;
}

/** Gemiddelde kleur van de buitenrand, voor de poten. */
export function edgeColor(cut, w, { box }) {
  const s = [0, 0, 0]; let n = 0;
  const W = box.x1 - box.x0, H = box.y1 - box.y0;
  for (let y = Math.round(box.y0 + H * 0.1); y < box.y0 + H * 0.5; y++) for (let k = 0; k < W * 0.04; k++) {
    for (const x of [box.x0 + k, box.x1 - 1 - k]) {
      const p = (y * w + Math.round(x)) * 4;
      if (cut[p + 3] > 240) { n++; for (let c = 0; c < 3; c++) s[c] += cut[p + c]; }
    }
  }
  return n ? s.map((v) => Math.round(v / n)) : [40, 40, 40];
}
