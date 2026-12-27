import http from 'node:http';
import { createReadStream, existsSync } from 'node:fs';
import { mkdir, stat, writeFile, rename } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { parseProduct } from './lib/parse.js';
import { safeFetch, FetchError } from './lib/safe-fetch.js';

const ROOT = path.dirname(fileURLToPath(import.meta.url));
const PORT = Number(process.env.PORT ?? 5178);
const MODEL = path.join(ROOT, 'models/face_landmarker.task');
const MODEL_URL = 'https://storage.googleapis.com/mediapipe-models/face_landmarker/face_landmarker/float16/1/face_landmarker.task';
const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.mjs': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.wasm': 'application/wasm', '.task': 'application/octet-stream' };
const MOUNTS = [
  ['/vendor/', path.join(ROOT, 'node_modules/@mediapipe/tasks-vision')],
  ['/models/', path.join(ROOT, 'models')],
  ['/', path.join(ROOT, 'public')],
];

async function ensureModel() {
  if (existsSync(MODEL)) return;
  console.log('Gezichtsmodel wordt eenmalig gedownload (±4 MB)…');
  const res = await fetch(MODEL_URL);
  if (!res.ok) throw new Error(`Model downloaden mislukt: HTTP ${res.status}`);
  await mkdir(path.dirname(MODEL), { recursive: true });
  await writeFile(`${MODEL}.tmp`, Buffer.from(await res.arrayBuffer()));
  await rename(`${MODEL}.tmp`, MODEL);
}

const json = (res, code, obj) => {
  res.writeHead(code, { 'content-type': 'application/json; charset=utf-8', 'x-content-type-options': 'nosniff' });
  res.end(JSON.stringify(obj));
};

async function api(req, res, url) {
  // Alleen deze app zelf mag de ophaalfunctie gebruiken, niet een andere website in je browser.
  const site = req.headers['sec-fetch-site'];
  if (site && site !== 'same-origin') return json(res, 403, { error: 'Niet toegestaan.' });
  const target = url.searchParams.get('url') ?? '';
  try {
    if (url.pathname === '/api/product') {
      const r = await safeFetch(target, { accept: 'text/html,application/xhtml+xml', maxBytes: 12e6, type: /html/i });
      return json(res, 200, parseProduct(r.body.toString('utf8'), r.url));
    }
    if (url.pathname === '/api/image') {
      const r = await safeFetch(target, { accept: 'image/webp,image/png,image/jpeg', maxBytes: 20e6, type: /^image\/(?!svg)/i });
      res.writeHead(200, { 'content-type': r.contentType, 'cache-control': 'private, max-age=3600', 'x-content-type-options': 'nosniff' });
      return res.end(r.body);
    }
    json(res, 404, { error: 'Onbekend.' });
  } catch (e) {
    if (!(e instanceof FetchError)) console.error(e);
    json(res, 502, { error: e instanceof FetchError ? e.message : 'Er ging iets mis bij het ophalen.' });
  }
}

const server = http.createServer(async (req, res) => {
  try {
    if (!/^(localhost|127\.0\.0\.1)(:\d+)?$/.test(req.headers.host ?? '')) return json(res, 403, { error: 'Niet toegestaan.' });
    if (req.method !== 'GET') return json(res, 405, { error: 'Alleen GET.' });
    const url = new URL(req.url, 'http://localhost');
    if (url.pathname.startsWith('/api/')) return await api(req, res, url);
    const pathname = decodeURIComponent(url.pathname === '/' ? '/index.html' : url.pathname);
    const [prefix, dir] = MOUNTS.find(([p]) => pathname.startsWith(p));
    const file = path.join(dir, pathname.slice(prefix.length));
    const ok = file.startsWith(dir + path.sep) && (await stat(file).catch(() => null))?.isFile();
    if (!ok) return json(res, 404, { error: 'Niet gevonden.' });
    res.writeHead(200, { 'content-type': TYPES[path.extname(file)] ?? 'application/octet-stream', 'cache-control': 'no-cache', 'x-content-type-options': 'nosniff' });
    createReadStream(file).pipe(res);
  } catch (e) {
    console.error(e);
    if (!res.headersSent) json(res, 400, { error: 'Ongeldige aanvraag.' });
  }
});

await ensureModel();
server.listen(PORT, '127.0.0.1', () => console.log(`Brillenpas draait: open http://localhost:${PORT}`));
