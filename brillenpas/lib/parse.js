// Haalt naam, merk, foto's en maten (in mm) uit de HTML van een productpagina.

const RANGE = { lens: [35, 70], bridge: [8, 30], temple: [110, 165], height: [18, 65], total: [105, 170] };

const LABELS = {
  lens: ['lens[ _-]?width', 'glas[ _-]?breedte', 'lens[ _-]?breedte', 'breedte (?:van het )?(?:glas|lens)', 'largeur (?:du |de |des )?verres?', 'gl[aä]ser?breite', 'scheibenbreite', 'eye[ _-]?size', 'lens[ _-]?size'],
  bridge: ['bridge(?:[ _-]?(?:width|size))?', 'neusbrug(?:breedte)?', 'brug(?:[ _-]?breedte)?', '(?:largeur (?:du |de )?)?pont', 'steg(?:breite|weite)?', 'nasensteg'],
  temple: ['temple(?:[ _-]?(?:length|size|arm))?', 'arm[ _-]?length', '(?:brillen)?po(?:ot|ten)[ _-]?lengte', 'veer[ _-]?lengte', 'lengte (?:van de )?(?:poten|poot|veren)', 'longueur (?:des |de la |de )?branches?', 'b[uü]gell[aä]nge'],
  height: ['lens[ _-]?height', 'glas[ _-]?hoogte', 'lens[ _-]?hoogte', 'hauteur (?:du |de |des )?verres?', 'gl[aä]ser?h[oö]he', 'scheibenh[oö]he'],
  total: ['(?:total|frame|front)[ _-]?width', '(?:totale|montuur|frame|front)[ _-]?breedte', 'breedte (?:van het )?(?:montuur|frame)', 'largeur (?:totale|(?:de la )?(?:monture|face))', '(?:gesamt|fassungs|rahmen)breite'],
};

const inRange = (kind, v) => v >= RANGE[kind][0] && v <= RANGE[kind][1];

export function decodeEntities(s) {
  const named = { amp: '&', quot: '"', apos: "'", lt: '<', gt: '>', nbsp: ' ', ndash: '–', mdash: '—', eacute: 'é', euml: 'ë', uuml: 'ü', auml: 'ä', ouml: 'ö' };
  return s.replace(/&(#x[0-9a-f]+|#\d+|[a-z]+);/gi, (m, e) => {
    if (e[0] === '#') {
      const n = /^#x/i.test(e) ? parseInt(e.slice(2), 16) : parseInt(e.slice(1), 10);
      return n > 0 && n <= 0x10ffff ? String.fromCodePoint(n) : m;
    }
    return named[e.toLowerCase()] ?? m;
  });
}

function attrs(tag) {
  const out = {};
  for (const m of tag.matchAll(/([\w:-]+)\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s>]+))/g)) {
    out[m[1].toLowerCase()] = decodeEntities(m[2] ?? m[3] ?? m[4] ?? '');
  }
  return out;
}

function visibleText(html) {
  return decodeEntities(
    html.replace(/<(script|style|noscript|svg)\b[\s\S]*?<\/\1>/gi, ' ').replace(/<!--[\s\S]*?-->/g, ' ').replace(/<[^>]+>/g, ' '),
  ).replace(/\s+/g, ' ');
}

function products(html) {
  const found = [];
  const walk = (n) => {
    if (!n || typeof n !== 'object') return;
    if (Array.isArray(n)) return n.forEach(walk);
    if ([].concat(n['@type'] ?? []).some((t) => /^Product(Group)?$/i.test(t))) found.push(n);
    Object.values(n).forEach(walk);
  };
  for (const m of html.matchAll(/<script[^>]*application\/ld\+json[^>]*>([\s\S]*?)<\/script>/gi)) {
    try { walk(JSON.parse(m[1].trim())); } catch { /* kapotte JSON-LD komt vaak voor */ }
  }
  return found;
}

/** Alle notaties van het type 52-18-145 / 52□18 145. */
export function findSizes(text) {
  const sizes = new Map();
  const re = /(?<![\d.,-])(\d{2})\s*(?:mm)?\s*[-–—/□◻▢x×| ]\s*(\d{2})\s*(?:mm)?\s*[-–—/x×| ]\s*(\d{3})(?![\d-])/g;
  for (const m of text.matchAll(re)) {
    const [lens, bridge, temple] = m.slice(1).map(Number);
    if (lens >= 38 && inRange('lens', lens) && inRange('bridge', bridge) && inRange('temple', temple)) {
      sizes.set(`${lens}-${bridge}-${temple}`, { lens, bridge, temple });
    }
  }
  return [...sizes.values()];
}

export function findLabelled(text) {
  const out = {};
  for (const [kind, labels] of Object.entries(LABELS)) {
    const re = new RegExp(`(?<![\\p{L}])(?:${labels.join('|')})(?![\\p{L}])[^\\d]{0,40}?(\\d{1,3}(?:[.,]\\d{1,2})?)\\s*(mm|cm)?(?![\\d])`, 'giu');
    for (const m of text.matchAll(re)) {
      let v = parseFloat(m[1].replace(',', '.'));
      if (m[2]?.toLowerCase() === 'cm') v *= 10;
      if (inRange(kind, v)) { out[kind] = Math.round(v * 10) / 10; break; }
    }
  }
  return out;
}

function findImages(html, base, prods) {
  const seen = new Set();
  const out = [];
  const add = (raw) => {
    if (typeof raw !== 'string' || !raw || raw.startsWith('data:')) return;
    let u;
    try { u = new URL(decodeEntities(raw.trim()).replace(/\\\//g, '/'), base); } catch { return; }
    if (!/^https?:$/.test(u.protocol)) return;
    if (/\.(svg|gif|ico|mp4|webm|js|css)$/i.test(u.pathname)) return;
    if (/(logo|icon|sprite|payment|flag|badge|avatar|placeholder|pixel)/i.test(u.pathname)) return;
    const key = /\.(jpe?g|png|webp|avif)$/i.test(u.pathname) ? u.origin + u.pathname : u.href;
    if (seen.has(key)) return;
    seen.add(key);
    out.push(u.href);
  };
  const addAny = (v) => [].concat(v ?? []).forEach((x) => add(typeof x === 'string' ? x : x?.url ?? x?.contentUrl));
  prods.forEach((p) => addAny(p.image));
  for (const m of html.matchAll(/<meta\b[^>]*>/gi)) {
    const a = attrs(m[0]);
    if (/^(og:image(:secure_url|:url)?|twitter:image)$/i.test(a.property ?? a.name ?? '')) add(a.content);
  }
  for (const m of html.matchAll(/<(?:img|source)\b[^>]*>/gi)) {
    const a = attrs(m[0]);
    const set = a.srcset || a['data-srcset'];
    // Grootste variant uit de srcset; komma's in URL's zelf blijven intact.
    const biggest = set?.split(/,\s+/).map((s) => s.trim().split(/\s+/)).sort((x, y) => (parseFloat(y[1]) || 0) - (parseFloat(x[1]) || 0))[0]?.[0];
    add(a['data-zoom-image'] || a['data-large_image'] || biggest || a['data-src'] || a.src);
  }
  for (const m of html.matchAll(/https?:(?:\\?\/){2}[^"'\s<>()]+?\.(?:jpe?g|png|webp)(?:\?[^"'\s<>()]*)?(?=["'\s<>()\\])/gi)) add(m[0]);
  return out.slice(0, 40);
}

export function parseProduct(html, url) {
  const prods = products(html);
  const p = prods[0] ?? {};
  const meta = {};
  for (const m of html.matchAll(/<meta\b[^>]*>/gi)) {
    const a = attrs(m[0]);
    const k = (a.property ?? a.name)?.toLowerCase();
    if (k && a.content && !(k in meta)) meta[k] = a.content;
  }
  const title = html.match(/<title[^>]*>([\s\S]*?)<\/title>/i)?.[1];
  const text = visibleText(html);
  // Scripts bevatten vaak de specs als JSON: "lensWidth":"52"
  const raw = decodeEntities(html).replace(/\\"/g, '"');
  const ld = JSON.stringify(prods);

  let sizes = findSizes(text);
  if (!sizes.length) sizes = findSizes(ld);
  const labelled = { ...findLabelled(raw), ...findLabelled(text) };
  if (!sizes.length && labelled.lens && labelled.bridge) {
    sizes = [{ lens: labelled.lens, bridge: labelled.bridge, temple: labelled.temple ?? null }];
  }
  const brand = typeof p.brand === 'string' ? p.brand : p.brand?.name;
  return {
    url,
    name: decodeEntities(String(p.name ?? meta['og:title'] ?? title ?? '')).trim().slice(0, 140),
    brand: decodeEntities(String(brand ?? meta['product:brand'] ?? meta['og:site_name'] ?? '')).trim().slice(0, 60),
    sizes,
    height: labelled.height ?? null,
    total: labelled.total ?? null,
    images: findImages(html, url, prods),
  };
}
