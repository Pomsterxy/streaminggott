// Tipps nach deinen Interessen – ohne KI, mit einem nachvollziehbaren Punktesystem.
import { after } from 'next/server';
import { getComputed, setComputed } from './db';
import { createHash } from 'crypto';
import { tmdb, getTitle, titleOf, yearOf } from './tmdb';
import { mapProviders, Provider } from './services';
import { todayDE, dayDiff } from './date';
import type { Settings } from './db';
import type { Tracked } from './data';
import { TRASH_SEEDS } from './interests';
import { computeTaste, affinity, topGenreIds, type Taste } from './taste';
import { seenRecently } from './db';

/* ---------- Zuordnung deiner Interessen zu TMDB-Genres ---------- */
// TMDB-Genre-IDs: Serien und Filme haben teils eigene Nummern.
const GENRE_IDS: Record<string, { tv: number[]; movie: number[] }> = {
  Reality: { tv: [10764], movie: [] },
  Krimi: { tv: [80], movie: [80] },
  Thriller: { tv: [9648], movie: [53] },
  'Sci-Fi': { tv: [10765], movie: [878] },
  Drama: { tv: [18], movie: [18] },
  Comedy: { tv: [35], movie: [35] },
  Doku: { tv: [99], movie: [99] },
  Mystery: { tv: [9648], movie: [9648] },
};
const MOOD_IDS: Record<string, number[]> = {
  trashig: [10764, 10766],
  lustig: [35],
  spannend: [80, 9648, 53, 10759, 28],
  entspannt: [10764, 99, 10751, 16],
  anspruchsvoll: [18, 99, 36, 10768],
  gruselig: [27, 9648],
};
// Themen werden über TMDB-Schlagwörter gesucht (englische Begriffe).
const TOPIC_KW: Record<string, string> = {
  'Dating-Shows': 'dating show', 'Promi-Shows': 'celebrity', 'Reality-Wettkämpfe': 'reality competition', 'Doku-Soaps': 'docusoap',
  Auswanderer: 'emigration', Weltraum: 'outer space', Wissenschaft: 'science', Geschichte: 'history', Natur: 'nature',
  Technik: 'technology', Reisen: 'travel', Familie: 'family', 'True Crime': 'true crime', Kochen: 'cooking',
};
const NOGO: Record<string, { genres?: number[]; kw?: string[] }> = {
  'Horror & Grusel': { genres: [27], kw: ['horror'] },
  Kochshows: { kw: ['cooking', 'cooking competition'] },
  Albernes: { genres: [10762], kw: ['slapstick comedy'] },
};

/** Genre-IDs → deine Genre-Namen bzw. Stimmungen (für Filter und Begründungen). */
export const genreNames = (ids: number[]) => Object.entries(GENRE_IDS).filter(([, v]) => ids.some(i => v.tv.includes(i) || v.movie.includes(i))).map(([k]) => k);
export const moodsOf = (ids: number[]) => Object.entries(MOOD_IDS).filter(([, v]) => ids.some(i => v.includes(i))).map(([k]) => k);

async function keywordId(q: string): Promise<number | null> {
  try {
    const r = await tmdb('/search/keyword', { query: q }, 7 * 86400);
    const hit = (r.results || []).find((k: any) => k.name.toLowerCase() === q) || r.results?.[0];
    return hit?.id ?? null;
  } catch { return null; }
}

export type Tip = {
  type: 'tv' | 'movie'; id: number; title: string; year: string; poster: string | null; backdrop: string | null;
  genreIds: number[]; score: number; reasons: string[]; provider: Provider | null; runtime: number | null; overview: string;
  /** Reality aus Deutschland bzw. auf Deutsch */ trash: boolean;
  /** Doku (Serie oder Film) */ doc?: boolean;
};
type Cand = Omit<Tip, 'provider' | 'runtime' | 'reasons' | 'trash'> & { reasons: Map<string, number>; pop: number; vote: number; votes: number; origin: string[]; lang: string; date: string };

/** Reality-Format aus Deutschland oder auf Deutsch? */
const isTrash = (c: { genreIds: number[]; origin: string[]; lang: string }) => c.genreIds.includes(10764) && (c.origin.includes('DE') || c.lang === 'de');

/** Berechnet deine Tipps. `limit` begrenzt das Ergebnis; Titel aus deinen Listen und ausgeblendete fallen weg. */
export async function getTips(settings: Settings, tracked: Tracked[], limit = 30, taste?: Taste): Promise<Tip[]> {
  const I = settings.interests;
  // Dein Sehverhalten: was du schaust und abhakst, zählt mehr als die angekreuzten Interessen.
  taste ||= computeTaste(tracked, await seenRecently(30).catch(() => new Map()));
  const tg = topGenreIds(taste);
  const nogoGenres = new Set(I.no.flatMap(n => NOGO[n]?.genres || []));
  const nogoKw = (await Promise.all(I.no.flatMap(n => NOGO[n]?.kw || []).map(keywordId))).filter(Boolean).join('|');
  const exclude = new Set([...tracked.map(t => `${t.it.media_type}-${t.it.tmdb_id}`), ...(settings.hidden || [])]);
  const cands = new Map<string, Cand>();

  const add = (x: any, type: 'tv' | 'movie', reason: string, pts: number) => {
    if (!x?.id || x.adult) return;
    const key = `${type}-${x.id}`;
    if (exclude.has(key)) return;
    const genreIds: number[] = x.genre_ids || (x.genres || []).map((g: any) => g.id);
    if (genreIds.some(g => nogoGenres.has(g))) return;
    let c = cands.get(key);
    if (!c) {
      c = { type, id: x.id, title: titleOf(x), year: yearOf(x), poster: x.poster_path || null, backdrop: x.backdrop_path || null, genreIds,
        score: 0, reasons: new Map(), pop: x.popularity || 0, vote: x.vote_average || 0, votes: x.vote_count || 0,
        origin: x.origin_country || [], lang: x.original_language || '', date: x.first_air_date || x.release_date || '', overview: x.overview || '' };
      cands.set(key, c);
    }
    c.reasons.set(reason, (c.reasons.get(reason) || 0) + pts);
  };

  const base = { watch_region: 'DE', with_watch_monetization_types: 'flatrate|free|ads', sort_by: 'popularity.desc', 'vote_count.gte': 3, ...(nogoKw ? { without_keywords: nogoKw } : {}) };
  const jobs: Promise<void>[] = [];
  const disc = (type: 'tv' | 'movie', params: Record<string, any>, reason: string, pts: number) =>
    jobs.push(tmdb(`/discover/${type}`, { ...base, ...params }, 86400).then(r => (r.results || []).slice(0, 20).forEach((x: any) => add(x, type, reason, pts))).catch(() => {}));

  // 1. Deine Genres (Serien und Filme)
  for (const type of ['tv', 'movie'] as const) {
    const ids = [...new Set(I.g.flatMap(g => GENRE_IDS[g]?.[type] || []))];
    if (ids.length) disc(type, { with_genres: ids.join('|') }, 'Genre', 0);
  }
  // 1b. Was du am meisten schaust (aus deinem Sehverhalten)
  for (const type of ['tv', 'movie'] as const) {
    if (!tg.length || (type === 'movie' && taste.kinds.film + taste.kinds.doku < 15)) continue;
    disc(type, { with_genres: tg.join('|'), sort_by: 'vote_count.desc', 'vote_average.gte': 7 }, 'Genre', 0);
    disc(type, { with_genres: tg.join('|') }, 'Genre', 0);
  }
  // 1c. Dokus, wenn du Dokus schaust oder sie als Genre gewählt hast
  if (taste.kinds.doku >= 10 || I.g.includes('Doku')) {
    disc('tv', { with_genres: '99', sort_by: 'vote_count.desc' }, 'Doku', 1);
    disc('tv', { with_genres: '99' }, 'Doku', 1);
    disc('movie', { with_genres: '99', sort_by: 'vote_count.desc' }, 'Doku', 1);
  }
  // 2. Trash-TV aus Deutschland, wenn Reality oder „trashig“ gewählt ist
  const focus = settings.trashFocus === true;
  if (focus || I.g.includes('Reality') || I.m.includes('trashig')) {
    disc('tv', { with_genres: '10764', with_origin_country: 'DE' }, 'Reality aus Deutschland', 2);
    disc('tv', { with_genres: '10764', with_origin_country: 'DE', sort_by: 'first_air_date.desc', 'first_air_date.lte': todayDE() }, 'Reality aus Deutschland', 2);
  }
  // 2b. Trash-TV-Fokus (nur wenn eingeschaltet): mehr deutsche Reality-Quellen und bekannte Formate
  if (focus) {
    disc('tv', { with_genres: '10764', with_original_language: 'de', sort_by: 'vote_count.desc' }, 'Reality aus Deutschland', 2);
    disc('tv', { with_genres: '10764', with_origin_country: 'DE', page: 2 }, 'Reality aus Deutschland', 2);
    jobs.push(...TRASH_SEEDS.map(async q => {
      try {
        const r = await tmdb('/search/tv', { query: q }, 7 * 86400);
        const hit = (r.results || []).find((x: any) => (x.origin_country || []).includes('DE') || x.original_language === 'de') || null;
        if (hit) add({ ...hit, genre_ids: hit.genre_ids?.length ? hit.genre_ids : [10764] }, 'tv', 'Trash-TV-Klassiker', 3);
      } catch { /* weiter */ }
    }));
  }
  // 3. Deine Themen über Schlagwörter
  jobs.push(...I.tp.slice(0, 8).map(async tp => {
    const kw = TOPIC_KW[tp] && await keywordId(TOPIC_KW[tp]);
    if (!kw) return;
    try { (await tmdb('/discover/tv', { ...base, with_keywords: kw }, 86400)).results?.slice(0, 15).forEach((x: any) => add(x, 'tv', `Thema: ${tp}`, 3)); } catch { /* weiter */ }
  }));
  // 4. Lernen aus deinen Listen: Empfehlungen zu dem, was du schaust
  for (const t of tracked) {
    if (!t.d) continue;
    const recs = (t.d.recommendations?.results?.length ? t.d.recommendations.results : t.d.similar?.results) || [];
    const pts = t.it.list === 'watching' ? 3 : t.it.list === 'done' ? 2.5 : 1.5;
    const why = t.it.list === 'watch' ? `Ähnlich wie ${t.it.title}` : `Weil du ${t.it.title} schaust`;
    recs.slice(0, 12).forEach((x: any) => add(x, x.media_type === 'movie' ? 'movie' : t.it.media_type, why, pts));
  }
  await Promise.all(jobs);

  // Punkte vergeben
  const myGenre = new Set(I.g.flatMap(g => [...(GENRE_IDS[g]?.tv || []), ...(GENRE_IDS[g]?.movie || [])]));
  const scored = [...cands.values()].map(c => {
    const why = new Map<string, number>();
    let s = 0;
    for (const [r, p] of c.reasons) {
      if (r === 'Genre' || r === 'Doku') continue;
      const v = r.startsWith('Weil') || r.startsWith('Ähnlich') ? Math.min(p, 6) : Math.min(p, 4);
      s += v; why.set(r, v);
    }
    const gm = genreNames(c.genreIds).filter(g => I.g.includes(g));
    const mm = moodsOf(c.genreIds).filter(m => I.m.includes(m));
    if (c.genreIds.some(g => myGenre.has(g))) s += Math.min(gm.length, 2) * 2;
    s += Math.min(mm.length, 2) * 1.5;
    if (gm.length || mm.length) why.set(`Passt zu: ${[...gm, ...mm].slice(0, 3).join(', ')}`, 1);
    // Sehverhalten: Genres, die du wirklich schaust, geben bis zu 5 Punkte.
    const aff = affinity(taste!, c.genreIds);
    s += aff * 5;
    if (aff >= 0.3 && taste!.top.length) {
      const hit = genreNames(c.genreIds).filter(n => taste!.top.some(t => t.name === n));
      if (hit.length) why.set(`Du schaust viel ${hit.slice(0, 2).join(' und ')}`, 1.2);
    }
    if (c.genreIds.includes(99) && (taste!.kinds.doku >= 10 || I.g.includes('Doku'))) s += 1;
    // Deutschsprachiges nur leicht bevorzugen, wenn du viel Deutsches schaust.
    if (c.lang === 'de' && taste!.de >= 0.4) s += 0.5;
    if (c.votes >= 50 && c.vote >= 7.2) s += 1;
    if (c.votes >= 30 && c.vote < 5.5) s -= 2;
    s += Math.min(1.5, Math.log10(1 + c.pop) / 2);
    if (c.date && dayDiff(c.date) <= 0 && dayDiff(c.date) > -120) { s += 1; why.set('Neu', 0.5); }
    if (focus) {
      // Deutsche Trash-Formate nach oben, fremdsprachiges Nicht-Reality nach unten.
      if (isTrash(c)) { s += 5; why.delete('Reality aus Deutschland'); if (!why.has('Trash-TV-Klassiker')) why.set('Trash-TV aus Deutschland', 0.9); }
      else if (c.genreIds.includes(10764)) s += 1;
      else if (c.lang === 'de') s += 0.5;
      else s -= 1.5;
    }
    c.score = s;
    return { c, why };
  }).filter(x => x.c.score > 1.5).sort((a, b) => b.c.score - a.c.score).slice(0, Math.max(limit + 12, 30));

  // Für die besten Kandidaten Anbieter und Laufzeit laden; eigene Dienste geben Extrapunkte.
  const out = await Promise.all(scored.map(async ({ c, why }) => {
    let provider: Provider | null = null, runtime: number | null = null, d: any = null;
    try { d = await getTitle(c.type, c.id); } catch { /* ohne Details */ }
    if (d) {
      const prov = mapProviders(d['watch/providers'], settings.services).list;
      provider = prov.find(p => p.own) || prov[0] || null;
      if (provider?.own) { c.score += 3; why.set(`Bei ${provider.name}`, 0.8); }
      else if (!prov.length) c.score -= 2;
      runtime = c.type === 'movie' ? d.runtime || null : d.episode_run_time?.[0] || d.last_episode_to_air?.runtime || null;
      if (c.type === 'movie' && runtime && runtime > 120 && I.no.includes('Überlänge (über 2 Std)')) return null;
      if (!c.overview) c.overview = d.overview || '';
    }
    // Anzeige: das Persönlichste zuerst.
    const rank = (r: string) => ['Weil', 'Du schaust', 'Ähnlich', 'Trash', 'Thema', 'Reality', 'Passt', 'Bei', 'Neu'].findIndex(p => r.startsWith(p));
    let keys = [...why.keys()].sort((a, b) => rank(a) - rank(b));
    // Mehrere „Weil du … schaust“ zusammenfassen, dann eine andere Begründung dazu.
    const because = keys.filter(r => r.startsWith('Weil du ')).map(r => r.slice(8, -8));
    const themes = keys.filter(r => r.startsWith('Thema: ')).map(r => r.slice(7));
    keys = keys.filter(r => !r.startsWith('Weil du ') && !r.startsWith('Thema: '));
    if (themes.length) keys.unshift(`Thema: ${themes.slice(0, 2).join(', ')}`);
    if (because.length) keys.unshift(`Weil du ${because.slice(0, 2).join(' und ')} schaust`);
    const reasons = keys.slice(0, 2);
    return { type: c.type, id: c.id, title: c.title, year: c.year, poster: c.poster, backdrop: c.backdrop, genreIds: c.genreIds, score: Math.round(c.score * 10) / 10, reasons, provider, runtime, overview: c.overview, trash: isTrash(c), doc: c.genreIds.includes(99) } as Tip;
  }));
  return out.filter((x): x is Tip => !!x).sort((a, b) => b.score - a.score).slice(0, limit);
}

/**
 * Wie getTips, aber sofort: Das letzte Ergebnis liegt in der Datenbank.
 * Passt es nicht mehr (Interessen, Dienste, Listen geändert oder älter als 6 Stunden), wird es trotzdem
 * gezeigt – ohne Titel aus deinen Listen und ohne ausgeblendete – und im Hintergrund neu berechnet.
 * Nur beim allerersten Mal muss gewartet werden.
 */
const running = new Set<string>();
export async function getTipsCached(settings: Settings, tracked: Tracked[], limit = 40): Promise<Tip[]> {
  const sig = createHash('sha1').update(JSON.stringify([
    settings.interests, settings.services, settings.hidden, settings.trashFocus, todayDE(),
    tracked.map(t => `${t.it.media_type}-${t.it.tmdb_id}-${t.it.list}`).sort(),
  ])).digest('hex');
  const key = 'tips-v4';
  const row = await getComputed<Tip[]>(key).catch(() => null);
  const compute = async () => { const t = await getTips(settings, tracked, 40); await setComputed(key, sig, t).catch(() => {}); return t; };
  if (row && row.sig === sig && row.age < 6 * 3600) return row.data.slice(0, limit);
  if (row) {
    if (!running.has(sig)) { running.add(sig); after(async () => { try { await compute(); } finally { running.delete(sig); } }); }
    const skip = new Set([...tracked.map(t => `${t.it.media_type}-${t.it.tmdb_id}`), ...(settings.hidden || [])]);
    return row.data.filter(x => !skip.has(`${x.type}-${x.id}`)).slice(0, limit);
  }
  return (await compute()).slice(0, limit);
}
