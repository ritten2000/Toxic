import test from 'node:test';
import assert from 'node:assert/strict';
import { parseProduct, findSizes, findLabelled } from '../lib/parse.js';
import { isPrivate, safeFetch } from '../lib/safe-fetch.js';
import { analyze, photoScale, cutout } from '../public/analyze.js';
import * as fit from '../public/fit.js';

test('maten: notaties en labels in meerdere talen', () => {
  const s = { lens: 52, bridge: 18, temple: 145 };
  for (const t of ['Maat 52-18-145', '52□18 145', '52 / 18 / 145', '52 mm - 18 mm - 145 mm']) assert.deepEqual(findSizes(t), [s], t);
  assert.deepEqual(findSizes('tel 052-18-1455, 2024-12-145'), []);
  assert.deepEqual(findLabelled('Glasbreedte: 5,2 cm Neusbrug 18 mm Pootlengte: 145 mm Totale breedte 138 mm Glashoogte 41,5 mm'), { lens: 52, bridge: 18, temple: 145, height: 41.5, total: 138 });
  assert.deepEqual(findLabelled('"lensWidth":"50","bridgeWidth":"21","templeLength":"140","frameWidth":"139"'), { lens: 50, bridge: 21, temple: 140, total: 139 });
});

test('productpagina', () => {
  const p = parseProduct(`<title>x</title><meta property="og:image" content="/a/front.jpg?w=1&amp;h=2">
    <script type="application/ld+json">{"@graph":[{"@type":"Product","name":"Model A","brand":{"name":"Merk"},"image":["https://cdn.test/1.jpg"]}]}</script>
    <img src="/logo.png"><img srcset="/s.jpg 200w, /l.jpg 1200w"><table><tr><td>Lens width</td><td>49 mm</td></tr><tr><td>Bridge</td><td>20 mm</td></tr></table>`, 'https://shop.test/p');
  assert.equal(p.name, 'Model A'); assert.equal(p.brand, 'Merk');
  assert.deepEqual(p.sizes, [{ lens: 49, bridge: 20, temple: null }]);
  assert.deepEqual(p.images, [{ url: 'https://cdn.test/1.jpg', own: true }, { url: 'https://shop.test/a/front.jpg?w=1&h=2', own: true }, { url: 'https://shop.test/l.jpg', own: false }]);
});

test('foto van een andere kleur geldt niet als dit product', () => {
  const p = parseProduct('<meta property="og:image" content="/neil-large-satin-gold-flat.jpg"><img src="/neil-large-satin-black-front.jpg"><img src="/neil-large-satin-gold-front.jpg"><img src="/neil-large-satin-gold-sun-front.jpg">', 'https://shop.test/us/neil-large-satin-gold');
  assert.deepEqual(p.images.map((i) => [i.url.slice(18), i.own]), [['neil-large-satin-gold-flat.jpg', true], ['neil-large-satin-gold-front.jpg', true], ['neil-large-satin-black-front.jpg', false], ['neil-large-satin-gold-sun-front.jpg', false]]);
});

test('maten van andere modellen op de pagina worden niet gegokt', () => {
  const j = (a, b) => `<script>x=[{"lensWidthMM":47,"lensDistanceMM":21,"frameWidthMM":${a}},{"lensWidthMM":47,"lensDistanceMM":21,"frameWidthMM":${b}}]</script>`;
  assert.equal(parseProduct(j(139, 139), 'https://shop.test/p').total, 139);
  const p = parseProduct(j(139, 145), 'https://shop.test/p');
  assert.equal(p.total, null);
  assert.deepEqual(p.sizes, [{ lens: 47, bridge: 21, temple: null }]);
  const o = parseProduct('<b>Frame width:</b> 142 mm <b>Bridge:</b> 23 mm <b>Temple length:</b> 135 mm', 'https://shop.test/o');
  assert.equal(o.total, 142); assert.deepEqual(o.sizes, [{ lens: null, bridge: 23, temple: 135 }]);
});

test('interne adressen worden geweigerd', async () => {
  for (const ip of ['127.0.0.1', '10.1.2.3', '192.168.1.1', '169.254.169.254', '::1', 'fe80::1', '::ffff:127.0.0.1', '::ffff:7f00:1']) assert.ok(isPrivate(ip), ip);
  assert.ok(!isPrivate('93.184.216.34'));
  await assert.rejects(safeFetch('http://127.0.0.1:1/', { accept: '*/*', maxBytes: 1, type: /./ }), /niet toegestaan/);
});

// Synthetische bril: 5 px/mm, glas 52 mm, brug 18 mm, rand 4 mm => totaal 130 mm.
function fake(tint) {
  const w = 800, h = 400, px = new Uint8ClampedArray(w * h * 4).fill(255);
  const rect = (x0, x1, y0, y1, c) => { for (let y = y0; y < y1; y++) for (let x = x0; x < x1; x++) px.set([...c, 255], (y * w + x) * 4); };
  rect(75, 375, 100, 300, [30, 20, 20]); rect(425, 725, 100, 300, [30, 20, 20]); rect(375, 425, 140, 160, [30, 20, 20]);
  rect(95, 355, 120, 280, tint); rect(445, 705, 120, 280, tint);
  return [px, w, h];
}
test('foto: glazen en schaal', () => {
  for (const [tint, tinted] of [[[255, 255, 255], false], [[90, 110, 90], true]]) {
    const a = analyze(...fake(tint));
    assert.equal(a.tinted, tinted);
    assert.deepEqual(a.lenses, [{ x0: 95, x1: 355, y0: 120, y1: 280 }, { x0: 445, x1: 705, y0: 120, y1: 280 }]);
    const s = photoScale({ ...a, lens: 52, bridge: 18, total: 130 });
    assert.ok(Math.abs(s.width - 130) < 1e-9); assert.ok(Math.abs(s.mismatch) < 1e-9);
  }
});

test('poten die door het glas zichtbaar zijn verdwijnen, het montuur blijft', () => {
  for (const tint of [[255, 255, 255], [90, 110, 90]]) {
    const [px, w, h] = fake(tint);
    for (const x0 of [95, 675]) for (let y = 170; y < 182; y++) for (let x = x0; x < x0 + 30; x++) px.set([60, 60, 60, 255], (y * w + x) * 4);
    const a = analyze(px, w, h), cut = cutout(px, w, h, a, a.lenses, 0.8), clear = tint[0] === 255;
    for (const x of [100, 120, 680, 700]) {
      const p = (175 * w + x) * 4;
      assert.equal(cut[p + 3], clear ? 0 : 204);
      if (!clear) assert.deepEqual([...cut.slice(p, p + 3)], tint);
    }
    assert.equal(cut[(175 * w + 85) * 4 + 3], 255);
  }
});

// Simuleert een echt gezicht voor een pinhole-camera en meet het terug.
function scene({ pd, D, yaw = 0, w = 1280, h = 720 }) {
  const f = fit.focal(w, h), a = (yaw * Math.PI) / 180, near = fit.nearPd(pd, D);
  const R = [Math.cos(a), 0, Math.sin(a), 0, 1, 0, -Math.sin(a), 0, Math.cos(a)];
  const P = (x, y, z) => { const X = R[0] * x + R[2] * z, Z = D - (R[6] * x + R[8] * z); return { x: w / 2 + (f * X) / Z, y: h / 2 - (f * y) / Z }; };
  const lm = [];
  const r = fit.IRIS_MM / 2;
  for (const [i, x] of [[468, -near / 2], [473, near / 2]]) { lm[i] = P(x, 0, 0); lm[i + 1] = P(x + r, 0, 0); lm[i + 3] = P(x - r, 0, 0); }
  return { R, lm, P, f, w, h };
}
test('een bril van 140 mm wordt 140 mm groot getekend', () => {
  for (const D of [350, 500, 800]) for (const pd of [56, 63, 70]) for (const yaw of [0, 20]) {
    const s = scene({ pd, D, yaw });
    const pose = fit.makePose(s.lm, s.R, s.w, s.h, pd);
    const width = (p) => Math.hypot(p(-1).x - p(1).x, p(-1).y - p(1).y);
    const real = width((k) => s.P(...fit.framePoint(70 * k, 0, 3)));
    const drawn = width((k) => { const q = pose.project(...fit.framePoint(70 * k, 0, 3)); return { x: q[0], y: q[1] }; });
    assert.ok(Math.abs(drawn / real - 1) < 0.01, `D${D} pd${pd} yaw${yaw}: ${drawn / real}`);
  }
});
test('PD uit iris en uit kaart', () => {
  const s = scene({ pd: 63, D: 500 });
  assert.ok(Math.abs(fit.pdFromIris(s.lm, s.R, s.f) - 63) < 0.3);
  const c = fit.CARD_MM / 2, px = s.P(c, 0, 12).x - s.P(-c, 0, 12).x;
  assert.ok(Math.abs(fit.pdFromCard(s.lm, s.R, s.f, px) - 63) < 0.3);
});
test('MediaPipe-matrix (kolommen, met schaal) wordt een rotatie', () => {
  assert.deepEqual(fit.rotation([2, 0, 0, 0, 0, 2, 0, 0, 0, 0, 2, 0, 5, 6, 7, 1]), [1, 0, 0, 0, 1, 0, 0, 0, 1]);
});
