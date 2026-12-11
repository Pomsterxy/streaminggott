// Bewertung des TV-Programms nach deinen Listen und Interessen.
import type { Airing } from './tvmaze';
import type { Tracked } from './data';
import type { Settings } from './db';
import { TRASH_SEEDS, TRASH_CHANNELS } from './interests';

const SEEDS = new Set(TRASH_SEEDS.map(x => x.toLowerCase().replace(/\(.*?\)/g, '').replace(/[^a-z0-9äöüß]+/g, '')));

const norm = (s: string) => s.toLowerCase().replace(/\(.*?\)/g, '').replace(/[^a-z0-9äöüß]+/g, '');

// TVmaze-Genres → deine Genres bzw. Themen
const GENRE: Record<string, string> = { Crime: 'Krimi', Thriller: 'Thriller', 'Science-Fiction': 'Sci-Fi', Drama: 'Drama', Comedy: 'Comedy', Mystery: 'Mystery' };
const TOPIC: Record<string, string> = { Food: 'Kochen', Travel: 'Reisen', Nature: 'Natur', History: 'Geschichte', Family: 'Familie', Romance: 'Dating-Shows' };

export type TvPick = Airing & { score: number; why: string | null; mine: Tracked | null };

export function rateAirings(list: Airing[], tracked: Tracked[], settings: Settings): TvPick[] {
  const I = settings.interests;
  const byImdb = new Map<string, Tracked>(), byName = new Map<string, Tracked>(), byTvdb = new Map<number, Tracked>();
  for (const t of tracked) {
    if (t.it.media_type !== 'tv') continue;
    const ex = t.d?.external_ids || {};
    if (ex.imdb_id) byImdb.set(ex.imdb_id, t);
    if (ex.tvdb_id) byTvdb.set(ex.tvdb_id, t);
    byName.set(norm(t.it.title), t);
    if (t.d?.original_name) byName.set(norm(t.d.original_name), t);
  }
  return list.map(a => {
    const mine = (a.imdb && byImdb.get(a.imdb)) || (a.tvdb && byTvdb.get(a.tvdb)) || byName.get(norm(a.show)) || null;
    let score = 0, why: string | null = null;
    if (mine) { score = mine.it.list === 'watch' ? 60 : 100; why = mine.it.list === 'watch' ? 'Von deiner Watchlist' : 'Deine Serie'; }
    else {
      if (I.no.includes('Kochshows') && a.genres.includes('Food')) return { ...a, score: -1, why: null, mine };
      if (I.no.includes('Horror & Grusel') && a.genres.includes('Horror')) return { ...a, score: -1, why: null, mine };
      const reasons: string[] = [];
      if (a.type === 'Reality') {
        if (I.g.includes('Reality')) { score += 3; reasons.push('Reality'); }
        if (I.m.includes('trashig')) score += 2;
        // Trash-TV-Fokus: Reality bei den Privaten und bekannte Formate deutlich nach oben.
        if (settings.trashFocus !== false && TRASH_CHANNELS.test(a.channel)) { score += 4; reasons.unshift('Trash-TV'); }
      }
      if (settings.trashFocus !== false && SEEDS.has(norm(a.show))) { score += 6; reasons.unshift('Trash-TV-Klassiker'); }
      if (a.type === 'Documentary' && I.g.includes('Doku')) { score += 2; reasons.push('Doku'); }
      for (const g of a.genres) {
        if (GENRE[g] && I.g.includes(GENRE[g])) { score += 2; reasons.push(GENRE[g]); }
        if (TOPIC[g] && I.tp.includes(TOPIC[g])) { score += 2; reasons.push(TOPIC[g]); }
      }
      if (a.type === 'News' || a.type === 'Talk Show') score -= 2;
      if (score > 0) why = [...new Set(reasons.includes('Trash-TV-Klassiker') ? reasons.filter(r => r !== 'Reality' && r !== 'Trash-TV') : reasons.includes('Trash-TV') ? reasons.filter(r => r !== 'Reality') : reasons)].slice(0, 2).join(', ') || null;
    }
    return { ...a, score, why, mine };
  });
}

/** Läuft zur besten Sendezeit (19:30–23:00)? */
export const prime = (a: Airing) => a.time >= '19:30' && a.time <= '23:00';

/** Wo man eine verpasste Sendung nachschauen kann (Suchlink beim Sender). */
export function catchUp(a: Airing): { name: string; url: string } | null {
  const q = encodeURIComponent(a.show);
  const c = a.channel.toLowerCase();
  if (/^(das erste|ard|one|tagesschau24|ndr|wdr|swr|mdr|hr|rbb|br|sr|radio bremen|ard-alpha)/.test(c)) return { name: 'ARD Mediathek', url: `https://www.ardmediathek.de/suche/${q}` };
  if (/^zdf|^3sat|^phoenix|^kika/.test(c)) return { name: 'ZDF Mediathek', url: `https://www.zdf.de/suche?q=${q}` };
  if (/^arte/.test(c)) return { name: 'arte', url: `https://www.arte.tv/de/search/?q=${q}` };
  if (/^(rtl|vox|n-tv|ntv|super rtl|nitro|rtlzwei|rtl ?2|toggo)/.test(c)) return { name: 'RTL+', url: `https://plus.rtl.de/suche?q=${q}` };
  if (/^(sat\.?1|prosieben|kabel ?eins|sixx|pro ?7|prosieben maxx|sat\.1 gold|kabel eins doku)/.test(c)) return { name: 'Joyn', url: `https://www.joyn.de/suche?q=${q}` };
  return null;
}
