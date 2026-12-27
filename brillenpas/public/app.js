import { FaceLandmarker, FilesetResolver } from './vendor/vision_bundle.mjs';
import { rotation, makePose, pdFromIris, pdFromCard, faceWidth, browHeight, seatDrop, focal, setFocalRatio } from './fit.js';
import { GlassesRenderer } from './render.js';
import { edit, prepare, sizeLabel, fromPreset, loadImage, fromBase64 } from './editor.js';
import * as store from './store.js';

// Mobiele/online versie: geen server om links op te halen, wel vooraf ingeladen brillen.
const ONLINE = document.documentElement.dataset.online !== undefined;
if (matchMedia('(pointer: coarse)').matches) setFocalRatio(0.72);

const $ = (id) => document.getElementById(id);
const view = $('view'), ctx = view.getContext('2d'), video = $('video');
const renderer = new GlassesRenderer();

let landmarker, mode = null, photo = null, face = null, pose = null;
let glasses = [], current = null, ready = null;
const saved = (k, v) => { try { if (v === undefined) return JSON.parse(localStorage.getItem(k) ?? 'null'); localStorage.setItem(k, JSON.stringify(v)); } catch { /* geen opslag beschikbaar */ } return null; };
let pd = saved('pd'); // {mm, source: 'eigen'|'kaart'|'iris'}
let samples = pd ? null : [], widths = [], brows = [];
let shift = saved('hoogte') ?? 0; // eigen bijstelling in mm, voor alle brillen; + is lager

const hint = (t = '') => { if ($('hint').textContent !== t) $('hint').textContent = t; };

// ---------- gezicht volgen ----------
const loading = (async () => {
  const files = await FilesetResolver.forVisionTasks(new URL('./vendor/wasm', import.meta.url).href);
  const res = await fetch(new URL(ONLINE ? './models/face_landmarker.bin' : './models/face_landmarker.task', import.meta.url));
  if (!res.ok) throw new Error(`Model: HTTP ${res.status}`);
  const model = new Uint8Array(await res.arrayBuffer());
  const make = (delegate) => FaceLandmarker.createFromOptions(files, {
    baseOptions: { modelAssetBuffer: model.slice(), delegate },
    runningMode: 'IMAGE', numFaces: 1, outputFacialTransformationMatrixes: true,
  });
  landmarker = await make('GPU').catch(() => make('CPU'));
})();

function toFace(res, w, h) {
  const lm = res.faceLandmarks?.[0], m = res.facialTransformationMatrixes?.[0]?.data;
  if (!lm || !m) return null;
  return { lm: lm.map((p) => ({ x: p.x * w, y: p.y * h })), m: Array.from(m) };
}

/** Weinig beweging = sterk afvlakken (geen getril), veel beweging = direct volgen. */
function smooth(prev, next) {
  if (!prev) return next;
  const eye = Math.hypot(next.lm[468].x - next.lm[473].x, next.lm[468].y - next.lm[473].y);
  const move = Math.hypot(next.lm[168].x - prev.lm[168].x, next.lm[168].y - prev.lm[168].y) / eye;
  const k = Math.min(1, 0.25 + move * 12);
  return {
    lm: next.lm.map((p, i) => ({ x: prev.lm[i].x + (p.x - prev.lm[i].x) * k, y: prev.lm[i].y + (p.y - prev.lm[i].y) * k })),
    m: next.m.map((v, i) => prev.m[i] + (v - prev.m[i]) * k),
  };
}

const median = (a) => [...a].sort((x, y) => x - y)[a.length >> 1];
const frontal = (R) => Math.abs(R[6]) < 0.12 && Math.abs(R[7]) < 0.25;

function setPd(mm, source) {
  pd = { mm: Math.round(mm * 2) / 2, source };
  saved('pd', pd);
  samples = null; widths = []; brows = [];
  showPd(); refresh();
}

function showPd() {
  const el = $('pdState');
  $('pd').value = pd?.mm ?? '';
  el.className = pd?.source === 'iris' ? 'warn' : '';
  $('pdBtn').textContent = !pd ? 'Pasvorm' : pd.source === 'iris' ? `PD ±${pd.mm}` : `PD ${pd.mm}`;
  el.textContent = !pd ? 'Nog niet gemeten. Start de camera of kies een foto.'
    : pd.source === 'iris' ? `PD ${pd.mm} mm, geschat uit je iris. De bril kan zo'n 5% te groot of te klein lijken; vul je echte PD in of meet met een bankkaart.`
      : pd.source === 'kaart' ? `PD ${pd.mm} mm, gemeten met bankkaart (±2%).` : `PD ${pd.mm} mm, door jou ingevuld.`;
}

function draw(source, w, h) {
  if (view.width !== w || view.height !== h) { view.width = w; view.height = h; }
  ctx.drawImage(source, 0, 0, w, h);
  pose = null;
  if (!face) return;
  const R = rotation(face.m);
  if (samples && frontal(R)) {
    samples.push(pdFromIris(face.lm, R, focal(w, h)));
    if (samples.length >= (mode === 'photo' ? 1 : 45)) setPd(median(samples), 'iris');
  }
  if (!pd) return;
  pose = makePose(face.lm, R, w, h, pd.mm);
  if (frontal(R) && brows.length < 40 || !brows.length) brows.push(browHeight(pose));
  if (frontal(R) && widths.length < 40) {
    widths.push(faceWidth(face.lm, pose));
    if (widths.length === 40 || mode === 'photo') showFacts();
  }
  if (ready) renderer.draw(ctx, pose, { ...ready, drop: seatDrop(median(brows), ready) + shift });
}

function loop() {
  if (mode !== 'camera') return;
  const w = video.videoWidth, h = video.videoHeight;
  if (w && video.currentTime !== loop.last) {
    loop.last = video.currentTime;
    const next = toFace(landmarker.detectForVideo(video, performance.now()), w, h);
    face = next && smooth(face, next);
    draw(video, w, h);
    hint(!face ? 'Geen gezicht gevonden. Zorg voor licht van voren.' : samples ? 'Kijk even recht in de camera…' : !ready ? 'Kies een bril.' : '');
  }
  requestAnimationFrame(loop);
}

function refresh() {
  if (mode === 'photo' && photo) draw(photo, photo.width, photo.height);
}

function started(next) {
  mode = next; face = null; widths = []; brows = [];
  document.body.classList.add('live'); panel(null);
  if (!pd) samples = [];
  $('intro').hidden = true; $('bar').hidden = false;
  view.classList.toggle('mirror', next === 'camera');
}

function stopCamera() {
  video.srcObject?.getTracks().forEach((t) => t.stop());
  video.srcObject = null;
}

async function startCamera() {
  hint('Camera starten…');
  try {
    if (!navigator.mediaDevices?.getUserMedia) throw new DOMException('', 'NotAllowedError');
    const stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'user', width: { ideal: 1920 }, height: { ideal: 1080 } } });
    stopCamera();
    video.srcObject = stream;
    await video.play();
    await loading;
    await landmarker.setOptions({ runningMode: 'VIDEO' });
    const wasCamera = mode === 'camera';
    started('camera');
    if (!wasCamera) loop();
  } catch (e) {
    console.error(e);
    hint(e.name === 'NotAllowedError' ? ONLINE ? 'De live camera kan hier niet. Open deze pagina in Safari of Chrome, of neem een selfie.' : 'Geen toegang tot de camera. Sta dit toe in je browser, of kies een foto.' : 'De camera werkt niet. Kies een foto.');
  }
}

async function usePhoto(e) {
  const f = e.target.files[0];
  e.target.value = '';
  if (!f) return;
  hint(landmarker ? 'Foto verwerken…' : 'Gezichtsherkenning laden (eenmalig ±18 MB)…');
  await new Promise((r) => setTimeout(r, 30));
  try {
    const bmp = await createImageBitmap(f);
    const k = Math.min(1, 1600 / Math.max(bmp.width, bmp.height));
    const c = document.createElement('canvas');
    c.width = Math.round(bmp.width * k); c.height = Math.round(bmp.height * k);
    c.getContext('2d').drawImage(bmp, 0, 0, c.width, c.height);
    await loading;
    started('photo'); stopCamera();
    await landmarker.setOptions({ runningMode: 'IMAGE' });
    photo = c;
    face = toFace(landmarker.detect(c), c.width, c.height);
    refresh();
    hint(!face ? 'Geen gezicht gevonden in deze foto.' : samples ? 'Kies een foto waarop je recht in de camera kijkt, of vul je PD in.' : '');
  } catch (err) { console.error(err); hint('Deze foto kan niet gebruikt worden.'); }
}

// ---------- brillen ----------
function showFacts() {
  $('fit').hidden = !ready;
  if (!ready) return;
  const rows = [['Montuur', `${ready.width.toFixed(0)} mm breed`]];
  if (current.lens || current.bridge) rows.push(['Maat', sizeLabel(current)]);
  if (widths.length) {
    const fw = median(widths), d = ready.width - fw;
    rows.push(['Je gezicht', `± ${fw.toFixed(0)} mm ter hoogte van de slapen`]);
    rows.push(['Breedte', Math.abs(d) <= 5 ? 'ongeveer even breed als je gezicht' : d > 0 ? `± ${d.toFixed(0)} mm breder dan je gezicht` : `± ${(-d).toFixed(0)} mm smaller dan je gezicht`]);
  }
  if (pd && current.lens && current.bridge) {
    const off = (current.lens + current.bridge - pd.mm) / 2;
    rows.push(['Oogpositie', Math.abs(off) < 1 ? 'midden in het glas' : `${Math.abs(off).toFixed(1)} mm naar ${off > 0 ? 'de neus' : 'buiten'} per oog`]);
  }
  $('facts').replaceChildren(...rows.flatMap(([a, b]) => {
    const t = document.createElement('dt'), d = document.createElement('dd');
    t.textContent = a; d.textContent = b;
    return [t, d];
  }));
}

async function select(g) {
  current = g; ready = null;
  $('naam').textContent = g?.name ?? '';
  renderList();
  if (g) {
    try {
      const r = await prepare(g);
      if (current !== g) return;
      ready = r;
    } catch (e) { console.error(e); hint('Deze bril kan niet getoond worden.'); }
  }
  showFacts(); refresh();
}

const urls = new Map(), thumbs = new Map();
const BLANK = 'data:image/gif;base64,R0lGODlhAQABAAAAACH5BAEKAAEALAAAAAABAAEAAAICTAEAOw==';
const thumb = (g) => {
  if (thumbs.has(g.id)) return thumbs.get(g.id);
  if (!g.image) return g.pack ? BLANK : g.src;
  if (!urls.has(g.image)) urls.set(g.image, URL.createObjectURL(g.image)); return urls.get(g.image); };

function button(text, cls, onclick) {
  const b = document.createElement('button');
  b.textContent = text; b.className = cls; b.onclick = onclick;
  return b;
}

function renderList() {
  if (!glasses.length) { $('list').textContent = 'Nog geen brillen. Plak hierboven een link.'; return; }
  const show = visible();
  $('count').textContent = `${show.length} van ${glasses.length}`;
  if (!show.length) { $('list').textContent = 'Geen brillen gevonden.'; return; }
  const top = $('list').scrollTop;
  $('list').replaceChildren(...show.map((g) => {
    const li = document.createElement('li');
    const pick = button('', 'pick', () => select(g));
    pick.setAttribute('aria-pressed', g === current);
    const img = document.createElement('img'); img.loading = 'lazy'; img.src = thumb(g); img.alt = '';
    const txt = document.createElement('span'); txt.textContent = g.name;
    const size = document.createElement('small');
    size.textContent = g.lens && g.bridge ? sizeLabel(g) : `${g.total} mm breed`;
    txt.append(size); pick.append(img, txt);
    li.append(pick, button('Wijzig', 'small', () => change(g)), button('Wis', 'small', async (e) => {
      const b = e.currentTarget;
      if (b.textContent === 'Wis') { b.textContent = 'Zeker?'; setTimeout(() => { b.textContent = 'Wis'; }, 3000); return; }
      await store.remove(g.id).catch(console.error);
      if (g.preset) saved('gewist', [...(saved('gewist') ?? []), g.id]);
      glasses = glasses.filter((x) => x !== g);
      if (g === current) select(glasses[0] ?? null); else renderList();
    }));
    return li;
  }));
  $('list').scrollTop = top;
}

const FILTERS = { alle: () => true, bril: (g) => g.kind === 'bril', zon: (g) => g.kind === 'zon', Ochis: (g) => g.brand === 'Ochis', Vinylize: (g) => g.brand === 'Vinylize', Herrlicht: (g) => g.brand === 'Herrlicht', ace: (g) => g.brand === 'Ace & Tate', eigen: (g) => !g.preset };
let filter = 'alle';
const visible = () => {
  const q = $('zoek').value.trim().toLowerCase();
  return glasses.filter((g) => FILTERS[filter](g) && g.name.toLowerCase().includes(q));
};
for (const b of $('filters').children) b.onclick = () => {
  filter = b.dataset.f;
  for (const o of $('filters').children) o.setAttribute('aria-pressed', o === b);
  $('list').scrollTop = 0; renderList();
};
$('zoek').oninput = renderList;

function step(d) {
  const show = visible();
  if (!show.length) return;
  const i = show.indexOf(current);
  select(show[i < 0 ? 0 : (i + d + show.length) % show.length]).then(() => {
    const el = $('list').querySelector('[aria-pressed=true]')?.parentElement;
    if (el?.offsetParent) el.scrollIntoView({ block: 'nearest' });
  });
}
$('prev').onclick = () => step(-1);
$('next').onclick = () => step(1);

async function save(g) {
  if (!g) return;
  await store.put(g).catch(console.error); // zonder opslag blijft de bril bruikbaar tot je de pagina sluit
  const i = glasses.findIndex((x) => x.id === g.id);
  if (i < 0) glasses.unshift(g); else glasses[i] = g;
  await select(g);
}
const change = async (g) => save(await edit({ glasses: await loadImage(g) }));

$('linkForm').onsubmit = async (e) => {
  e.preventDefault();
  const msg = $('linkMsg');
  msg.className = ''; msg.textContent = 'Pagina ophalen…'; $('linkBtn').disabled = true;
  try {
    const res = await fetch(`/api/product?url=${encodeURIComponent($('link').value.trim())}`);
    const p = await res.json();
    if (!res.ok) throw new Error(p.error);
    msg.textContent = p.sizes[0]?.lens || p.total ? '' : 'Geen maten gevonden op deze pagina. Vul ze zelf in; ze staan vaak ook in de poot van de bril (bv. 52-18-145).';
    $('linkBtn').disabled = false;
    const g = await edit({ product: p });
    if (g) { $('link').value = ''; msg.textContent = ''; }
    await save(g);
  } catch (err) {
    msg.className = 'warn';
    msg.textContent = `${err.message} Je kan de foto van de website bewaren en hieronder zelf ingeven.`;
  } finally { $('linkBtn').disabled = false; }
};
$('manual').onclick = async () => save(await edit({ product: { url: $('link').value || null } }));

function setShift(mm) {
  shift = Math.max(-10, Math.min(10, mm));
  $('drop').value = shift; saved('hoogte', shift); refresh();
}
$('drop').value = shift;
$('drop').oninput = () => setShift(Number($('drop').value));
$('dropReset').onclick = () => setShift(0);

// ---------- scherm ----------
/** Op een telefoon is het beeld schermvullend; het paneel komt enkel omhoog als je het vraagt. */
function panel(tab) {
  document.body.classList.toggle('open', !!tab);
  document.body.classList.remove('clean');
  if (!tab) return;
  document.body.dataset.tab = tab;
  for (const b of $('tabs').querySelectorAll('[data-tab]')) b.setAttribute('aria-pressed', b.dataset.tab === tab);
  $('side').scrollTop = 0;
  if (tab === 'brillen') $('list').querySelector('[aria-pressed=true]')?.scrollIntoView({ block: 'center' });
}
for (const b of document.querySelectorAll('[data-open]')) b.onclick = () => panel(b.dataset.open);
for (const b of $('tabs').querySelectorAll('[data-tab]')) b.onclick = () => panel(b.dataset.tab);
$('shut').onclick = () => panel(null);

// Tik op het beeld: paneel dicht, of knoppen weg/terug. Sleep op en neer: bril verschuiven.
let touch = null;
view.onpointerdown = (e) => { if (mode) { touch = { y: e.clientY, x: e.clientX, shift, moved: false }; view.setPointerCapture(e.pointerId); } };
view.onpointermove = (e) => {
  if (!touch || !pose || !ready) return;
  const dy = e.clientY - touch.y;
  if (!touch.moved && Math.hypot(dy, e.clientX - touch.x) < 10) return;
  touch.moved = true;
  const r = view.getBoundingClientRect(), fit = getComputedStyle(view).objectFit === 'cover' ? Math.max : Math.min;
  setShift(touch.shift + dy / fit(r.width / view.width, r.height / view.height) / pose.pxPerMm);
};
view.onpointerup = () => {
  if (touch && !touch.moved) { if (document.body.classList.contains('open')) panel(null); else document.body.classList.toggle('clean'); }
  touch = null;
};
view.onpointercancel = () => { touch = null; };

// ---------- maat ----------
$('pd').onchange = () => {
  const v = $('pd').valueAsNumber;
  if (v >= 45 && v <= 80) setPd(v, 'eigen');
  else { $('pdState').textContent = 'Een PD ligt tussen 45 en 80 mm.'; $('pdState').className = 'warn'; }
};
$('iris').onclick = () => {
  if (!mode) return hint('Start eerst de camera of kies een foto.');
  samples = [];
  refresh();
  if (samples) hint('Kijk even recht in de camera…');
};

let card = null;
function paintCard() {
  const c = $('cardCanvas'), x = c.getContext('2d');
  x.drawImage(card.img, 0, 0);
  x.fillStyle = '#ff2d8a';
  const u = c.width / 640;
  for (const p of card.x) { x.fillRect(p - u, 0, 2 * u, c.height); x.fillRect(p - 7 * u, card.y - 7 * u, 14 * u, 14 * u); }
  const est = pdFromCard(card.face.lm, card.R, focal(c.width, c.height), Math.abs(card.x[1] - card.x[0]));
  card.pd = est;
  const ok = est >= 45 && est <= 80;
  $('cardOk').disabled = !ok;
  $('cardOut').textContent = `Pupilafstand: ${est.toFixed(1)} mm${ok ? '' : ' — dat kan niet kloppen, versleep de lijnen'}`;
}
function takeCard() {
  const R = face && rotation(face.m);
  if (!R || !frontal(R)) { $('cardOut').textContent = 'Kijk recht in de camera en probeer opnieuw.'; return; }
  const src = mode === 'photo' ? photo : video, c = $('cardCanvas');
  const img = document.createElement('canvas');
  img.width = c.width = view.width; img.height = c.height = view.height;
  img.getContext('2d').drawImage(src, 0, 0, img.width, img.height);
  const { lm } = face, eyes = Math.hypot(lm[468].x - lm[473].x, lm[468].y - lm[473].y), mx = (lm[468].x + lm[473].x) / 2;
  card = { img, R, face: structuredClone(face), x: [mx - eyes * 0.68, mx + eyes * 0.68], y: Math.max(20, lm[10].y) };
  $('cardHelp').textContent = 'Versleep de roze lijnen tot ze precies op de linker- en rechterrand van de kaart liggen.';
  paintCard();
}
$('card').onclick = () => {
  if (!mode) return hint('Start eerst de camera of kies een foto met de kaart tegen je voorhoofd.');
  card = null; $('cardOk').disabled = true; $('cardOut').textContent = '';
  $('cardHelp').textContent = 'Hou een bankkaart liggend en plat tegen je voorhoofd, vlak boven je wenkbrauwen, en bedek het nummer. Kijk recht in de camera.';
  $('cardCanvas').width = 640; $('cardCanvas').height = 60;
  $('cardShoot').hidden = mode === 'photo';
  $('cardDlg').returnValue = '';
  $('cardDlg').showModal();
  if (mode === 'photo') takeCard();
};
$('cardShoot').onclick = async () => {
  $('cardShoot').disabled = true;
  for (let i = 3; i && $('cardDlg').open; i--) { $('cardOut').textContent = `Hou stil… ${i}`; await new Promise((r) => setTimeout(r, 1000)); }
  $('cardShoot').disabled = false;
  if ($('cardDlg').open) takeCard();
};
let grab = -1;
const cardX = (e) => { const c = $('cardCanvas'), r = c.getBoundingClientRect(); return ((e.clientX - r.left) / r.width) * c.width; };
$('cardCanvas').onpointerdown = (e) => {
  if (!card) return;
  const x = cardX(e);
  grab = Math.abs(x - card.x[0]) < Math.abs(x - card.x[1]) ? 0 : 1;
  card.x[grab] = x; paintCard(); $('cardCanvas').setPointerCapture(e.pointerId);
};
$('cardCanvas').onpointermove = (e) => { if (grab >= 0) { card.x[grab] = cardX(e); paintCard(); } };
$('cardCanvas').onpointerup = $('cardCanvas').onpointercancel = () => { grab = -1; };
$('cardDlg').onclose = () => { if ($('cardDlg').returnValue === 'ok' && card) setPd(card.pd, 'kaart'); card = null; };

// ---------- vergelijken ----------
$('snap').onclick = () => {
  const c = document.createElement('canvas');
  c.width = view.width; c.height = view.height;
  const x = c.getContext('2d');
  if (mode === 'camera') { x.translate(c.width, 0); x.scale(-1, 1); }
  x.drawImage(view, 0, 0);
  const fig = document.createElement('figure'), img = document.createElement('img'), cap = document.createElement('figcaption');
  img.src = c.toDataURL('image/jpeg', 0.93);
  $('last').hidden = false; $('last').firstElementChild.src = img.src;
  view.animate?.([{ opacity: 0.2 }, { opacity: 1 }], 250);
  cap.textContent = img.alt = ready ? current.name : 'Zonder bril';
  fig.append(img, cap, button('Wis', 'quiet', () => { fig.remove(); $('shotsBox').hidden = $('last').hidden = !$('shots').children.length; }));
  $('shots').prepend(fig);
  $('shotsBox').hidden = false;
};

$('cam').onclick = $('cam2').onclick = startCamera;
for (const id of ['photo', 'photo2', 'selfie', 'selfie2']) $(id).onchange = usePhoto;
loading.catch((e) => { console.error(e); hint('Gezichtsherkenning kon niet laden. Herlaad de pagina.'); });
showPd();
glasses = (await store.all().catch(() => [])).sort((a, b) => b.added - a.added);
if (ONLINE) {
  const list = await (await fetch('presets/presets.json')).json();
  const own = new Map(glasses.map((g) => [g.id, g])), gone = new Set(saved('gewist') ?? []);
  for (const p of list) {
    const g = own.get(p.id);
    if (!g) { if (!gone.has(p.id)) glasses.push(fromPreset(p)); continue; }
    // Eerder zelf bijgesteld met dezelfde foto: houden. Anders de actuele lijst.
    glasses[glasses.indexOf(g)] = g.src === p.image ? { ...g, brand: p.brand, kind: p.kind } : fromPreset(p);
  }
}
await select(glasses[0] ?? null);
if (ONLINE) {
  try {
    const t = await (await fetch('presets/ace-thumbs.json')).json();
    for (const [id, b] of Object.entries(t)) thumbs.set(id, URL.createObjectURL(fromBase64(b)));
    renderList();
  } catch (e) { console.error(e); }
}
