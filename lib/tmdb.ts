// Anbindung an The Movie Database (TMDB). Der Schlüssel liegt nur auf dem Server (TMDB_TOKEN).
import { unstable_cache } from 'next/cache';
const BASE = 'https://api.themoviedb.org/3';

export class TmdbError extends Error {}

export async function tmdb<T = any>(path: string, params: Record<string, string | number> = {}, revalidate = 6 * 3600): Promise<T> {
  if (process.env.TMDB_MOCK === '1') {
    const { mock } = await import('./mock');
    return mock(path, params) as T;
  }
  const key = (process.env.TMDB_TOKEN || process.env.TMDB_API_KEY || '').trim();
  if (!key) throw new TmdbError('Der TMDB-Schlüssel fehlt. Lege in Vercel die Variable TMDB_TOKEN an.');
  const u = new URL(BASE + path);
  u.searchParams.set('language', 'de-DE');
  for (const [k, v] of Object.entries(params)) u.searchParams.set(k, String(v));
  const headers: Record<string, string> = { accept: 'application/json' };
  // Langer Token = "API-Lesezugriffstoken" (Bearer), kurzer = klassischer API-Schlüssel.
  if (key.length > 40) headers.Authorization = `Bearer ${key}`;
  else u.searchParams.set('api_key', key);
  const r = await fetch(u, { headers, next: { revalidate } });
  if (r.status === 401) throw new TmdbError('TMDB lehnt den Schlüssel ab. Prüfe TMDB_TOKEN in Vercel.');
  if (!r.ok) throw new TmdbError(`TMDB antwortet mit Fehler ${r.status}.`);
  return r.json();
}

export { img } from './img';

export type Kind = 'tv' | 'movie';
export const titleOf = (x: any) => x?.name || x?.title || x?.original_name || x?.original_title || 'Ohne Titel';
export const yearOf = (x: any) => (x?.first_air_date || x?.release_date || '').slice(0, 4);

/* ---------- Schlanke, zwischengespeicherte Titeldaten ----------
 * TMDB liefert pro Titel bis zu einige hundert KB (Empfehlungen, Darsteller je Folge …).
 * Gespeichert wird nur, was die App braucht: das macht jedes Laden deutlich schneller. */
const pick = (o: any, keys: string[]) => o ? Object.fromEntries(keys.filter(k => o[k] !== undefined).map(k => [k, o[k]])) : o;
const EP = ['season_number', 'episode_number', 'name', 'air_date', 'runtime', 'still_path', 'overview'];
const REC = ['id', 'name', 'title', 'original_name', 'media_type', 'poster_path', 'backdrop_path', 'genre_ids', 'popularity', 'vote_average', 'vote_count', 'first_air_date', 'release_date', 'origin_country', 'original_language', 'adult'];
function slimTitle(d: any) {
  const out: any = {};
  for (const [k, v] of Object.entries(d || {})) if (v === null || typeof v !== 'object') out[k] = v;
  out.genres = d.genres || [];
  out.origin_country = d.origin_country || [];
  out.episode_run_time = d.episode_run_time || [];
  out.seasons = (d.seasons || []).map((x: any) => pick(x, ['season_number', 'episode_count', 'air_date', 'name', 'poster_path']));
  out.last_episode_to_air = pick(d.last_episode_to_air, EP) || null;
  out.next_episode_to_air = pick(d.next_episode_to_air, EP) || null;
  out.external_ids = pick(d.external_ids, ['imdb_id', 'tvdb_id']) || {};
  out.networks = (d.networks || []).map((n: any) => n.name).slice(0, 3);
  const de = d['watch/providers']?.results?.DE;
  out['watch/providers'] = { results: de ? { DE: de } : {} };
  const recs = (r: any) => ({ results: (r?.results || []).slice(0, 15).map((x: any) => ({ ...pick(x, REC), overview: (x.overview || '').slice(0, 300) })) });
  out.recommendations = recs(d.recommendations);
  out.similar = recs(d.similar);
  return out;
}
const slimSeason = (s: any) => ({ ...pick(s, ['season_number', 'name', 'air_date', 'overview']), episodes: (s.episodes || []).map((e: any) => pick(e, EP)) });

export function getTitle(type: Kind, id: number): Promise<any> {
  return unstable_cache(async () => slimTitle(await tmdb(`/${type}/${id}`, { append_to_response: 'watch/providers,recommendations,similar,external_ids' }, 0)),
    ['title-v3', type, String(id)], { revalidate: 6 * 3600 })();
}
export function getSeason(id: number, season: number): Promise<any> {
  return unstable_cache(async () => slimSeason(await tmdb(`/tv/${id}/season/${season}`, {}, 0)),
    ['season-v2', String(id), String(season)], { revalidate: 3 * 3600 })();
}
export async function search(qs: string) {
  const r = await tmdb('/search/multi', { query: qs, include_adult: 'false', region: 'DE' }, 3600);
  return (r.results || []).filter((x: any) => x.media_type === 'tv' || x.media_type === 'movie');
}

/* ---------- Fortschritt bei Serien ---------- */
import { todayDE as today } from './date';

/** Ausgestrahlte Folgen pro Staffel (ohne Specials), anhand der letzten ausgestrahlten Folge. */
export function airedPlan(tv: any): { season: number; count: number }[] {
  const last = tv?.last_episode_to_air;
  if (!last) return [];
  return (tv.seasons || [])
    .filter((s: any) => s.season_number > 0 && s.season_number <= last.season_number)
    .map((s: any) => ({ season: s.season_number, count: s.season_number < last.season_number ? s.episode_count : last.episode_number }))
    .filter((s: any) => s.count > 0);
}

export function progress(tv: any, seen: Set<string>) {
  const plan = airedPlan(tv);
  let total = 0, seenCount = 0;
  let next: { season: number; episode: number } | null = null;
  for (const s of plan) for (let e = 1; e <= s.count; e++) {
    total++;
    if (seen.has(`${s.season}-${e}`)) seenCount++;
    else if (!next) next = { season: s.season, episode: e };
  }
  const lastAir = tv?.last_episode_to_air?.air_date || null;
  const fresh = !!lastAir && lastAir >= new Date(Date.parse(today() + 'T12:00:00Z') - 7 * 864e5).toISOString().slice(0, 10);
  const upcoming = tv?.next_episode_to_air && tv.next_episode_to_air.air_date >= today() ? tv.next_episode_to_air : null;
  return { total, seen: seenCount, unseen: total - seenCount, next, lastAir, fresh, upcoming, plan };
}

/** Alle Folgen vor (Staffel s, Folge e) – für "bis hier gesehen" und "vorherige Staffeln gesehen". */
export function episodesBefore(tv: any, s: number, e: number, inclusive = true): [number, number][] {
  const out: [number, number][] = [];
  for (const x of tv.seasons || []) {
    if (x.season_number <= 0 || x.season_number > s) continue;
    const max = x.season_number < s ? x.episode_count : inclusive ? e : e - 1;
    for (let i = 1; i <= max; i++) out.push([x.season_number, i]);
  }
  return out;
}
