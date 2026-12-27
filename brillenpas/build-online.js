// Bouwt dist/: een statische versie zonder server, voor gebruik op de telefoon.
// Productlinks ophalen kan daar niet; de brillen uit presets/ zijn vooraf ingeladen.
import { cp, mkdir, readFile, rm, writeFile } from 'node:fs/promises';

const root = new URL('./', import.meta.url), dist = new URL('dist/', root), mp = new URL('node_modules/@mediapipe/tasks-vision/', root);
await rm(dist, { recursive: true, force: true });
await mkdir(new URL('vendor/wasm/', dist), { recursive: true });
await mkdir(new URL('models/', dist), { recursive: true });
for (const f of ['app.js', 'analyze.js', 'editor.js', 'fit.js', 'render.js', 'store.js', 'style.css']) await cp(new URL(`public/${f}`, root), new URL(f, dist));
await cp(new URL('presets/', root), new URL('presets/', dist), { recursive: true, filter: (f) => !/presets\/ace(\/|$)/.test(f) });
// De vele foto's van Ace & Tate gaan per 20 in één bestand.
const list = JSON.parse(await readFile(new URL('presets/presets.json', root), 'utf8')), ace = list.filter((p) => p.image.startsWith('presets/ace/'));
for (let i = 0; i < ace.length; i += 20) {
  const pack = `presets/ace-${i / 20 + 1}.json`, data = {};
  for (const p of ace.slice(i, i + 20)) { data[p.id] = (await readFile(new URL(p.image, root))).toString('base64'); p.pack = pack; }
  await writeFile(new URL(pack, dist), JSON.stringify(data));
}
await writeFile(new URL('presets/presets.json', dist), JSON.stringify(list));
await cp(new URL('presets/ace/thumbs.json', root), new URL('presets/ace-thumbs.json', dist));
// .js-bundel: sommige hosts serveren .mjs niet als script.
await cp(new URL('vision_bundle.mjs', mp), new URL('vendor/vision_bundle.js', dist));
for (const f of ['vision_wasm_internal.js', 'vision_wasm_internal.wasm']) await cp(new URL(`wasm/${f}`, mp), new URL(`vendor/wasm/${f}`, dist));
await cp(new URL('models/face_landmarker.task', root), new URL('models/face_landmarker.bin', dist));
const app = new URL('app.js', dist);
await writeFile(app, (await readFile(app, 'utf8')).replace('vision_bundle.mjs', 'vision_bundle.js'));
const html = (await readFile(new URL('public/index.html', root), 'utf8'))
  .replace('<html lang="nl">', '<html lang="nl" data-online data-theme="light">')
  .replace('</title>', '</title>\n<meta name="claude:search" content="Virtuele brillenpas (virtual try-on) in het Nederlands. Je neemt een selfie of start de camera en ziet een bril op ware grootte op je gezicht, geschaald met je pupilafstand. Je kiest uit een lijst brillen, voegt er zelf een toe en vergelijkt beelden naast elkaar.">')
  .replace('<form id="linkForm" class="row">', '<form id="linkForm" class="row" hidden>')
  .replace('<p id="onlineNote" hidden>', '<p id="onlineNote">');
await writeFile(new URL('index.html', dist), html);
console.log('dist/ klaar');
