// Dialoog om foto, glaskaders en maten van een bril te controleren.
import { analyze, guessLenses, photoScale, cutout, edgeColor } from './analyze.js';

const $ = (id) => document.getElementById(id);
const num = (el) => (el.value === '' ? null : el.valueAsNumber || null);
const MAX = 1100;

export const sizeLabel = (s) => (s.lens && s.bridge
  ? [s.lens, s.bridge, s.temple].filter(Boolean).join('-')
  : [s.lens && `glas ${s.lens} mm`, s.bridge && `brug ${s.bridge} mm`, s.temple && `poot ${s.temple} mm`].filter(Boolean).join(', '));

export async function rasterize(blob) {
  const bmp = await createImageBitmap(blob);
  const k = Math.min(1, MAX / Math.max(bmp.width, bmp.height));
  const c = document.createElement('canvas');
  c.width = Math.max(1, Math.round(bmp.width * k)); c.height = Math.max(1, Math.round(bmp.height * k));
  const x = c.getContext('2d', { willReadFrequently: true });
  x.fillStyle = '#fff'; x.fillRect(0, 0, c.width, c.height);
  x.drawImage(bmp, 0, 0, c.width, c.height);
  bmp.close();
  return { canvas: c, data: x.getImageData(0, 0, c.width, c.height).data };
}

async function loadRemote(url) {
  const res = await fetch(`/api/image?url=${encodeURIComponent(url)}`);
  if (!res.ok) throw new Error((await res.json()).error);
  return res.blob();
}

/** Maakt van een bewaarde bril het beeld + de maten die de renderer nodig heeft. */
export async function prepare(g) {
  await loadImage(g);
  const { canvas, data } = await rasterize(g.image);
  const a = analyze(data, canvas.width, canvas.height, g.tol);
  // useTotal: de fabrikant geeft de echte totale breedte op; die gaat voor op onze berekening.
  // trueWidth: idem, maar op de foto hangt schaduw aan het montuur; dan enkel om te tonen, schaal uit glas + brug.
  const s = photoScale({ box: a.box, lenses: g.lenses, lens: g.useTotal ? null : g.lens, bridge: g.bridge, total: g.total });
  const cut = cutout(data, canvas.width, canvas.height, a, g.lenses, g.opacity);
  const out = document.createElement('canvas');
  out.width = canvas.width; out.height = canvas.height;
  out.getContext('2d').putImageData(new ImageData(cut, out.width, out.height), 0, 0);
  const [l, r] = g.lenses;
  // Bovenrand van het montuur ter hoogte van het midden van elk glas.
  const cyPx = (l.y0 + l.y1 + r.y0 + r.y1) / 4;
  const tops = [l, r].map((b) => { const x = Math.round((b.x0 + b.x1) / 2); let y = Math.max(0, Math.floor(a.box.y0)); while (y < cyPx && cut[(y * canvas.width + x) * 4 + 3] < 100) y++; return y; });
  return {
    top: (cyPx - (tops[0] + tops[1]) / 2) * s.mmPerPx, half: ((r.x0 + r.x1 - l.x0 - l.x1) / 4) * s.mmPerPx,
    canvas: out, mmPerPx: s.mmPerPx, width: g.trueWidth ?? s.width, mismatch: s.mismatch, source: s.source,
    cx: (l.x0 + l.x1 + r.x0 + r.x1) / 4, cy: (l.y0 + l.y1 + r.y0 + r.y1) / 4,
    lensH: ((l.y1 - l.y0 + r.y1 - r.y0) / 2) * s.mmPerPx, color: edgeColor(cut, out.width, a),
  };
}

/** Vooraf ingeladen bril: maten en glaskaders staan vast, de foto wordt pas bij het passen geladen. */
export const fromPreset = (p) => ({ ...p, src: p.image, image: null, preset: true, added: 0, tol: p.tol ?? 24, opacity: p.tinted ? 0.85 : 1 });

const packs = new Map();
export const fromBase64 = (b) => new Blob([Uint8Array.from(atob(b), (c) => c.charCodeAt(0))], { type: 'image/jpeg' });

export async function loadImage(g) {
  if (g.image) return g;
  if (g.pack) {
    // Foto's zitten per twintig in één bestand; een bestand wordt maar één keer opgehaald.
    if (!packs.has(g.pack)) packs.set(g.pack, fetch(g.pack).then((r) => { if (!r.ok) throw new Error(`${g.pack}: HTTP ${r.status}`); return r.json(); }));
    try { g.image = fromBase64((await packs.get(g.pack))[g.id]); } catch (e) { packs.delete(g.pack); throw e; }
    return g;
  }
  const res = await fetch(g.src);
  if (!res.ok) throw new Error(`${g.src}: HTTP ${res.status}`);
  g.image = await res.blob();
  return g;
}

let state = null;

function updateScale() {
  const a = state?.analysis;
  const s = a && photoScale({ box: a.box, lenses: state.lenses, lens: num($('edLens')), bridge: num($('edBridge')), total: num($('edTotal')) });
  const el = $('edScale');
  $('edSave').disabled = !s;
  el.className = '';
  if (!a) { el.textContent = 'Kies eerst een foto van de bril, recht van voren.'; return; }
  if (!s) { el.textContent = 'Vul glasbreedte en brug in (bv. 52 en 18), of de totale breedte.'; el.className = 'warn'; return; }
  let t = `Totale breedte van het montuur: ${s.width.toFixed(0)} mm (berekend uit ${s.source}).`;
  if (s.mismatch !== null && Math.abs(s.mismatch) > 0.04) {
    t += ` Let op: dat wijkt ${Math.abs(s.mismatch * 100).toFixed(0)}% af van de opgegeven totale breedte. Controleer de kaders en of de foto recht van voren genomen is.`;
    el.className = 'warn';
  } else if (s.width < 105 || s.width > 165) { t += ' Dat is ongewoon; controleer de kaders en de maten.'; el.className = 'warn'; }
  el.textContent = t;
}

function paint() {
  const cv = $('edCanvas'), x = cv.getContext('2d');
  if (!state.raster) { cv.width = 600; cv.height = 200; return; }
  const src = state.raster.canvas;
  cv.width = src.width; cv.height = src.height;
  x.drawImage(src, 0, 0);
  if (!state.lenses) return;
  const u = cv.width / 600;
  x.strokeStyle = '#0a6cff'; x.fillStyle = '#0a6cff'; x.lineWidth = 2 * u;
  for (const b of state.lenses) {
    x.strokeRect(b.x0, b.y0, b.x1 - b.x0, b.y1 - b.y0);
    for (const X of [b.x0, b.x1]) for (const Y of [b.y0, b.y1]) x.fillRect(X - 5 * u, Y - 5 * u, 10 * u, 10 * u);
  }
}

function setAnalysis(keepLenses) {
  const { canvas, data } = state.raster;
  const a = state.analysis = analyze(data, canvas.width, canvas.height, Number($('edTol').value));
  const msg = $('edMsg');
  msg.className = '';
  if (!a) { state.lenses = null; msg.textContent = 'In deze foto is geen bril gevonden. Kies een andere foto.'; msg.className = 'warn'; paint(); updateScale(); return; }
  if (!keepLenses) {
    state.lenses = a.lenses ?? guessLenses(a);
    $('edOpacity').value = a.tinted ? 0.85 : a.lenses ? 1 : 0.3;
  }
  if (a.symmetry < 0.75) { msg.textContent = 'Deze foto lijkt niet recht van voren genomen. Kies een vooraanzicht, anders kloppen de maten niet.'; msg.className = 'warn'; }
  else if (!a.lenses && !keepLenses) { msg.textContent = 'De glazen zijn niet automatisch herkend. Leg de kaders zelf goed.'; msg.className = 'warn'; }
  else msg.textContent = '';
  paint(); updateScale();
}

function choose(item) {
  state.blob = item.blob; state.raster = item.raster;
  for (const b of $('thumbs').children) b.setAttribute('aria-pressed', b === item.button);
  setAnalysis(false);
}

function addThumb(blob, raster) {
  const button = document.createElement('button');
  button.type = 'button';
  const img = document.createElement('img');
  img.alt = `Foto ${$('thumbs').children.length + 1}`;
  img.src = raster.canvas.toDataURL('image/jpeg', 0.6);
  button.append(img);
  const item = { blob, raster, button };
  button.onclick = () => { state.touched = true; choose(item); };
  $('thumbs').append(button);
  return item;
}

function fillSize(s) {
  $('edLens').value = s.lens ?? ''; $('edBridge').value = s.bridge ?? '';
  state.temple = s.temple ?? null;
}

$('edTol').oninput = () => state?.raster && setAnalysis(true);
for (const id of ['edLens', 'edBridge', 'edTotal']) $(id).oninput = updateScale;
$('edFile').onchange = async (e) => {
  const f = e.target.files[0];
  e.target.value = '';
  if (!f) return;
  const s = state;
  try {
    const raster = await rasterize(f);
    if (s === state) { state.touched = true; choose(addThumb(f, raster)); }
  } catch { $('edMsg').textContent = 'Deze foto kan niet gelezen worden.'; }
};

// Slepen: beide kaders bewegen gespiegeld mee, want een bril is symmetrisch.
let drag = null;
const at = (e) => { const c = $('edCanvas'), r = c.getBoundingClientRect(); return [((e.clientX - r.left) / r.width) * c.width, ((e.clientY - r.top) / r.height) * c.height]; };
$('edCanvas').onpointerdown = (e) => {
  if (!state?.lenses) return;
  const [x, y] = at(e), near = $('edCanvas').width / 35;
  for (const [i, b] of state.lenses.entries()) {
    for (const kx of ['x0', 'x1']) for (const ky of ['y0', 'y1']) {
      if (Math.abs(x - b[kx]) < near && Math.abs(y - b[ky]) < near) drag = { i, kx, ky };
    }
    if (!drag && x > b.x0 && x < b.x1 && y > b.y0 && y < b.y1) drag = { i };
  }
  if (drag) { drag.x = x; drag.y = y; $('edCanvas').setPointerCapture(e.pointerId); }
};
$('edCanvas').onpointermove = (e) => {
  if (!drag) return;
  const [x, y] = at(e), dx = x - drag.x, dy = y - drag.y;
  drag.x = x; drag.y = y;
  const b = state.lenses[drag.i], o = state.lenses[1 - drag.i];
  if (drag.kx) {
    b[drag.kx] += dx; o[drag.kx === 'x0' ? 'x1' : 'x0'] -= dx;
    b[drag.ky] += dy; o[drag.ky] += dy;
  } else {
    b.x0 += dx; b.x1 += dx; o.x0 -= dx; o.x1 -= dx;
    for (const q of [b, o]) { q.y0 += dy; q.y1 += dy; }
  }
  paint(); updateScale();
};
$('edCanvas').onpointerup = $('edCanvas').onpointercancel = () => {
  if (!drag) return;
  drag = null;
  for (const b of state.lenses) {
    if (b.x0 > b.x1) [b.x0, b.x1] = [b.x1, b.x0];
    if (b.y0 > b.y1) [b.y0, b.y1] = [b.y1, b.y0];
  }
  paint(); updateScale();
};

/** Opent de dialoog; geeft de bril terug of null bij annuleren. */
export function edit({ product = null, glasses = null }) {
  const p = product ?? {};
  const s = state = { analysis: null, lenses: null, raster: null, blob: null, touched: false, temple: null };
  $('thumbs').replaceChildren(); $('sizes').replaceChildren();
  $('edMsg').textContent = ''; $('edMsg').className = '';
  $('edTol').value = glasses?.tol ?? 24;
  $('edOpacity').value = glasses?.opacity ?? 1;
  const brandInName = p.name?.toLowerCase().includes(p.brand?.toLowerCase());
  $('edName').value = glasses?.name ?? (brandInName ? p.name : [p.brand, p.name].filter(Boolean).join(' '));
  $('edTotal').value = glasses?.total ?? p.total ?? '';
  const sizes = p.sizes ?? [];
  fillSize(glasses ?? sizes[0] ?? {});
  if (sizes.length > 1) for (const z of sizes) {
    const b = document.createElement('button');
    b.type = 'button'; b.textContent = sizeLabel(z);
    b.setAttribute('aria-pressed', z === sizes[0]);
    b.onclick = () => { fillSize(z); for (const o of $('sizes').children) o.setAttribute('aria-pressed', o === b); updateScale(); };
    $('sizes').append(b);
  }
  paint(); updateScale();
  $('editor').returnValue = '';
  $('editor').showModal();

  (async () => {
    if (glasses) {
      const raster = await rasterize(glasses.image);
      if (s !== state) return;
      state.lenses = structuredClone(glasses.lenses); state.blob = glasses.image; state.raster = raster;
      addThumb(glasses.image, raster).button.setAttribute('aria-pressed', true);
      setAnalysis(true);
      return;
    }
    if (!p.images?.length) return;
    $('edMsg').textContent = 'Foto’s ophalen en het vooraanzicht zoeken…';
    let best = -1;
    // In kleine groepjes: vriendelijk voor de webshop, en het beste vooraanzicht wint.
    for (let i = 0; i < Math.min(p.images.length, 24); i += 4) {
      const got = await Promise.allSettled(p.images.slice(i, i + 4).map(async ({ url, own }) => { const blob = await loadRemote(url); return { blob, own, raster: await rasterize(blob) }; }));
      if (s !== state || !$('editor').open) return;
      for (const g of got) {
        if (g.status !== 'fulfilled') continue;
        const { blob, own, raster } = g.value;
        if (raster.canvas.width < 250 || raster.canvas.height < 100) continue;
        const item = addThumb(blob, raster);
        const score = analyze(raster.data, raster.canvas.width, raster.canvas.height)?.score ?? 0;
        // Alleen foto's van dit product automatisch kiezen; de rest kan een ander model of kleur zijn.
        if (own && !s.touched && score > best) { best = score; choose(item); }
      }
    }
    if (!s.raster && $('thumbs').children.length) { $('edMsg').textContent = 'Kies hierboven zelf de foto van deze bril; er staan mogelijk ook andere modellen tussen.'; $('edMsg').className = 'warn'; }
    else if (!s.raster) { $('edMsg').textContent = 'Geen bruikbare foto’s gevonden. Bewaar de foto van de website en voeg ze toe als eigen foto.'; $('edMsg').className = 'warn'; }
  })().catch((e) => { console.error(e); $('edMsg').textContent = 'De foto kon niet geladen worden.'; });

  return new Promise((done) => {
    $('editor').onclose = () => {
      state = null;
      if ($('editor').returnValue !== 'save' || !s.lenses) return done(null);
      done({
        id: glasses?.id ?? crypto.randomUUID(), preset: glasses?.preset ?? false, brand: glasses?.brand, kind: glasses?.kind, added: glasses?.added ?? Date.now(), url: glasses?.url ?? p.url ?? null,
        name: $('edName').value.trim(), image: s.blob, lenses: s.lenses, temple: s.temple,
        lens: num($('edLens')), bridge: num($('edBridge')), total: num($('edTotal')),
        opacity: Number($('edOpacity').value), tol: Number($('edTol').value),
      });
    };
  });
}
