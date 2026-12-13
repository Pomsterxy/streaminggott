// Vorschaubilder (Standbilder) für Sendungen aus der ARD Mediathek bzw. von ndr.de.
import { unstable_cache } from 'next/cache';

const ALLOWED = /^https:\/\/(www\.)?(ardmediathek\.de|ndr\.de)\//i;
const W = 320;
const UA = { 'User-Agent': 'Mozilla/5.0 (Streaminggott)', accept: 'text/html,application/json' };

function fromJson(j: any): string | null {
  // Seite der ARD Mediathek: das erste Bild im ersten Widget, mit Platzhalter {width}.
  const src = j?.widgets?.[0]?.image?.src || j?.image?.src || null;
  return src ? String(src).replace('{width}', String(W)) : null;
}

const meta = (html: string) =>
  html.match(/<meta[^>]+property=["']og:image["'][^>]+content=["']([^"']+)["']/i)?.[1]
  || html.match(/<meta[^>]+content=["']([^"']+)["'][^>]+property=["']og:image["']/i)?.[1] || null;

async function resolve(url: string): Promise<string | null> {
  if (!ALLOWED.test(url)) return null;
  const sig = AbortSignal.timeout(5000);
  // 1. ARD Mediathek: die ID am Ende der Adresse über die Mediathek-Schnittstelle abfragen.
  const id = /ardmediathek\.de/i.test(url) ? new URL(url).pathname.split('/').filter(Boolean).pop() : null;
  if (id) {
    try {
      const r = await fetch(`https://api.ardmediathek.de/page-gateway/pages/ard/item/${encodeURIComponent(id)}?devicetype=pc`, { headers: UA, signal: sig, cache: 'no-store' });
      if (r.ok) { const s = fromJson(await r.json()); if (s) return s; }
    } catch { /* weiter mit der Seite */ }
  }
  // 2. Sonst das Vorschaubild (og:image) der Webseite.
  try {
    const r = await fetch(url, { headers: UA, signal: AbortSignal.timeout(5000), cache: 'no-store' });
    if (!r.ok) return null;
    const img = meta((await r.text()).slice(0, 300_000));
    return img ? new URL(img.replace(/&amp;/g, '&'), url).toString() : null;
  } catch { return null; }
}

/** Bildadresse zu einer Sendungsseite, eine Woche zwischengespeichert ('' = kein Bild). */
export const thumbFor = (url: string) =>
  unstable_cache(async () => (await resolve(url)) || '', ['thumb-v1', url], { revalidate: 7 * 86400 })();
