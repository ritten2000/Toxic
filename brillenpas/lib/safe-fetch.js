// Haalt een publieke URL op. Weigert interne adressen, ook na een redirect.
import { lookup } from 'node:dns/promises';
import { isIP, BlockList } from 'node:net';

const blocked = new BlockList();
for (const [a, p] of [['0.0.0.0', 8], ['10.0.0.0', 8], ['100.64.0.0', 10], ['127.0.0.0', 8], ['169.254.0.0', 16], ['172.16.0.0', 12], ['192.168.0.0', 16], ['224.0.0.0', 3]]) blocked.addSubnet(a, p, 'ipv4');
for (const [a, p] of [['::', 127], ['fc00::', 7], ['fe80::', 10], ['ff00::', 8]]) blocked.addSubnet(a, p, 'ipv6');

export class FetchError extends Error {}

export function isPrivate(ip) {
  const mapped = ip.match(/^::ffff:(\d+\.\d+\.\d+\.\d+)$/i)?.[1];
  if (mapped) return isPrivate(mapped);
  if (/^::ffff:/i.test(ip)) return true;
  return blocked.check(ip, isIP(ip) === 6 ? 'ipv6' : 'ipv4');
}

async function assertPublic(url) {
  if (!/^https?:$/.test(url.protocol)) throw new FetchError('Alleen http(s)-links worden ondersteund.');
  const host = url.hostname.replace(/^\[|\]$/g, '');
  let ips;
  if (isIP(host)) ips = [host];
  else {
    try { ips = (await lookup(host, { all: true })).map((r) => r.address); } catch {
      // Achter een bedrijfsproxy doet de proxy de DNS.
      if (process.env.NODE_USE_ENV_PROXY && process.env.HTTPS_PROXY && host !== 'localhost') return;
      throw new FetchError(`Website ${host} niet gevonden.`);
    }
  }
  if (ips.some(isPrivate)) throw new FetchError('Dit adres is niet toegestaan.');
}

export async function safeFetch(input, { accept, maxBytes, type }) {
  let url;
  try { url = new URL(input); } catch { throw new FetchError('Dit is geen geldige link.'); }
  const signal = AbortSignal.timeout(20000);
  for (let hop = 0; hop < 6; hop++) {
    await assertPublic(url);
    let res;
    try {
      res = await fetch(url, {
        redirect: 'manual', signal,
        headers: { accept, 'accept-language': 'nl-BE,nl;q=0.9,en;q=0.7', 'user-agent': 'Mozilla/5.0 (compatible; brillenpas/1.0)' },
      });
    } catch (e) {
      throw new FetchError(signal.aborted ? 'De website antwoordt niet (time-out).' : `Kan ${url.hostname} niet bereiken.`, { cause: e });
    }
    const loc = res.headers.get('location');
    if (res.status >= 300 && res.status < 400 && loc) {
      await res.body?.cancel();
      url = new URL(loc, url);
      continue;
    }
    if (!res.ok) {
      await res.body?.cancel();
      throw new FetchError([401, 403, 429, 503].includes(res.status)
        ? `${url.hostname} weigert automatische bezoekers (fout ${res.status}).`
        : `${url.hostname} gaf fout ${res.status}.`);
    }
    const contentType = res.headers.get('content-type') ?? '';
    if (!type.test(contentType)) { await res.body?.cancel(); throw new FetchError('Onverwacht bestandstype op deze link.'); }
    const chunks = [];
    let size = 0;
    for await (const c of res.body) {
      size += c.length;
      if (size > maxBytes) throw new FetchError('Bestand is te groot.');
      chunks.push(c);
    }
    return { body: Buffer.concat(chunks), contentType, url: url.href };
  }
  throw new FetchError('Te veel doorverwijzingen.');
}
