// Entdecken: deutsches Trash-TV mit laufender Staffel und neue NDR-Dokus.
import { unstable_cache } from 'next/cache';
import { tmdb, getTitle, titleOf } from './tmdb';
import { todayDE, dayDiff } from './date';
import { TRASH_SEEDS } from './interests';

/* ---------- Trash-TV: Was läuft gerade? ---------- */
export type Running = {
  id: number; title: string; poster: string | null; networks: string[]; wp: any;
  season: number | null; status: 'läuft' | 'startet' | 'neu';
  next: { date: string; s: number; e: number } | null;
  last: { date: string; s: number; e: number } | null;
  episodes: number | null;
};

const shift = (n: number) => new Date(Date.parse(todayDE() + 'T12:00:00Z') + n * 864e5).toISOString().slice(0, 10);
const ep = (x: any) => x?.air_date ? { date: x.air_date as string, s: x.season_number as number, e: x.episode_number as number } : null;
const german = (x: any) => (x.origin_country || []).includes('DE') || x.original_language === 'de';

async function candidates(): Promise<number[]> {
  const ids = new Set<number>();
  const base = { with_genres: 10764, 'air_date.gte': shift(-21), 'air_date.lte': shift(14), sort_by: 'popularity.desc', include_adult: 'false' };
  const jobs: Promise<void>[] = [];
  for (const f of [{ with_origin_country: 'DE' }, { with_original_language: 'de' }])
    for (const page of [1, 2])
      jobs.push(tmdb('/discover/tv', { ...base, ...f, page }, 6 * 3600).then(r => { for (const x of r.results || []) ids.add(x.id); }).catch(() => {}));
  // Bekannte Formate zusätzlich direkt suchen: TMDB pflegt Genre und Sendetermine nicht immer.
  jobs.push(...TRASH_SEEDS.map(q => tmdb('/search/tv', { query: q }, 7 * 86400).then(r => {
    const hit = (r.results || []).find(german);
    if (hit) ids.add(hit.id);
  }).catch(() => {})));
  await Promise.all(jobs);
  return [...ids];
}

async function computeRunning(): Promise<Running[]> {
  const ids = await candidates();
  const out = await Promise.all(ids.slice(0, 80).map(async id => {
    try {
      const d = await getTitle('tv', id);
      if (!german(d)) return null;
      const next = ep(d.next_episode_to_air), last = ep(d.last_episode_to_air);
      const nIn = next ? dayDiff(next.date) : null, lAgo = last ? -dayDiff(last.date) : null;
      let status: Running['status'] | null = null;
      if (nIn != null && nIn >= 0 && nIn <= 14 && lAgo != null && lAgo <= 21 && last!.s === next!.s) status = 'läuft';
      else if (nIn != null && nIn >= 0 && nIn <= 14) status = 'startet';
      else if (lAgo != null && lAgo >= 0 && lAgo <= 10) status = 'neu';
      if (!status) return null;
      const season = (next || last)!.s;
      return {
        id, title: titleOf(d), poster: d.poster_path || null, networks: d.networks || [], wp: d['watch/providers'], season, status, next, last,
        episodes: (d.seasons || []).find((x: any) => x.season_number === season)?.episode_count ?? null,
      } as Running;
    } catch { return null; }
  }));
  const rank = { läuft: 0, startet: 1, neu: 2 };
  return out.filter((x): x is Running => !!x).sort((a, b) =>
    rank[a.status] - rank[b.status] || (a.next?.date || '').localeCompare(b.next?.date || '') || (b.last?.date || '').localeCompare(a.last?.date || ''));
}

export const trashRunning = () => unstable_cache(computeRunning, ['trash-running-v1', todayDE()], { revalidate: 3 * 3600 })();

/* ---------- NDR-Dokus aus der Mediathek (über MediathekViewWeb) ---------- */
export type Doc = { id: string; topic: string; title: string; desc: string; ts: number; min: number; url: string };

// Reportage- und Doku-Reihen des NDR sowie typische Wörter in Titel und Beschreibung.
const DOC = /doku|reportage|reporter|nordstory|ndr story|die story|45 min|expeditionen ins tierreich|unsere geschichte|7 tage|typisch!|wildes |länder.? menschen|abenteuer|porträt|portrait|die geschichte/i;
// Nachrichten, Magazine, Talk, Serien und Fassungen mit Gebärdensprache oder Audiodeskription.
const NOT = /audiodeskription|gebärdensprache|hörfassung|trailer|teaser|vorschau|tagesschau|ndr info|hallo niedersachsen|nordmagazin|schleswig-holstein magazin|hamburg journal|buten un binnen|sportclub|talk ?show|quiz|rote rosen|sturm der liebe|visite|^markt$|zapp|extra 3|mein nachmittag|das!|ndr kultur|konzert|plattdeutsch/i;

function isDoc(x: any) {
  const head = `${x.topic} ${x.title}`;
  if (NOT.test(head)) return false;
  return DOC.test(head) || /\b(dokumentation|reportage|dokumentarfilm)\b/i.test(x.description || '');
}

async function fetchDocs(): Promise<Doc[]> {
  let results: any[];
  if (process.env.TMDB_MOCK === '1') results = (await import('./mock')).mockMediathek();
  else {
    const body = { queries: [{ fields: ['channel'], query: 'ndr' }], sortBy: 'timestamp', sortOrder: 'desc', future: false, offset: 0, size: 400, duration_min: 20 * 60 };
    const r = await fetch('https://mediathekviewweb.de/api/query', { method: 'POST', headers: { 'Content-Type': 'text/plain' }, body: JSON.stringify(body), cache: 'no-store' });
    if (!r.ok) throw new Error(`Die Mediathek-Suche antwortet mit Fehler ${r.status}.`);
    const j = await r.json();
    if (j.err) throw new Error('Die Mediathek-Suche meldet einen Fehler.');
    results = j.result?.results || [];
  }
  const seen = new Set<string>();
  const out: Doc[] = [];
  for (const x of results) {
    if (!/ndr/i.test(x.channel || '') || !isDoc(x)) continue;
    const key = `${x.topic}|${String(x.title).replace(/\s*\(.*?\)\s*$/, '')}`.toLowerCase();
    if (seen.has(key)) continue;
    seen.add(key);
    out.push({ id: String(x.id || key), topic: x.topic || '', title: x.title || '', desc: String(x.description || '').slice(0, 260), ts: Number(x.timestamp) || 0, min: Math.round((Number(x.duration) || 0) / 60), url: x.url_website || x.url_video || '' });
  }
  return out.sort((a, b) => b.ts - a.ts).slice(0, 80);
}

export const ndrDocs = unstable_cache(fetchDocs, ['ndr-docs-v1'], { revalidate: 1800 });
