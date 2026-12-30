// Dein Sehverhalten: was du wirklich schaust, abgeleitet aus Listen und abgehakten Folgen.
// Grundlage für „Für dich“ und die Übersicht. Ohne KI, nur gezählt und gewichtet.
import type { Tracked } from './data';
import { genreNames } from './tips';

export type Kind = 'serie' | 'doku' | 'film';
/** Doku = TMDB-Genre 99, egal ob Serie oder Film. */
export const kindOf = (type: 'tv' | 'movie', genreIds: number[]): Kind => genreIds.includes(99) ? 'doku' : type === 'tv' ? 'serie' : 'film';
export const KIND_LABEL: Record<Kind, string> = { serie: 'Serien', doku: 'Dokus', film: 'Filme' };

export type Taste = {
  /** TMDB-Genre-ID → Anteil 0..1 an deinem Sehverhalten */ genres: Record<number, number>;
  /** Deine Genre-Namen mit Anteil in Prozent, stärkste zuerst */ top: { name: string; pct: number }[];
  /** Anteile von Serien, Dokus und Filmen in Prozent */ kinds: Record<Kind, number>;
  /** Anteil deutschsprachiger Titel 0..1 */ de: number;
  /** Abgehakte Folgen der letzten 30 Tage */ recentEps: number;
  /** Titel, auf denen das Profil beruht */ basis: number;
};

const genreIdsOf = (d: any): number[] => (d?.genres || []).map((g: any) => g.id);

/** Gewicht eines Titels: Was du gerade und viel schaust, zählt mehr als die Merkliste. */
function weight(t: Tracked, recent: Map<number, number>) {
  const r = t.it.media_type === 'tv' ? recent.get(t.it.tmdb_id) || 0 : 0;
  const seen = t.p?.seen || 0;
  if (t.it.list === 'watching') return 2 + Math.min(r, 12) * 0.25 + Math.min(seen, 40) / 20;
  if (t.it.list === 'done') return 2 + Math.min(seen, 40) / 20;
  return 0.8; // Watchlist: Absicht, aber noch nicht geschaut
}

export function computeTaste(tracked: Tracked[], recent: Map<number, number>): Taste {
  const g = new Map<number, number>();
  const kinds: Record<Kind, number> = { serie: 0, doku: 0, film: 0 };
  let total = 0, de = 0, basis = 0;
  for (const t of tracked) {
    if (!t.d) continue;
    const w = weight(t, recent), ids = genreIdsOf(t.d);
    basis++; total += w;
    kinds[kindOf(t.it.media_type, ids)] += w;
    if (t.d.original_language === 'de' || (t.d.origin_country || []).includes('DE')) de += w;
    // Ein Titel verteilt sein Gewicht auf seine Genres (höchstens drei), damit Genre-reiche Titel nicht dominieren.
    const use = ids.slice(0, 3);
    use.forEach(id => g.set(id, (g.get(id) || 0) + w / use.length));
  }
  const genres: Record<number, number> = {};
  for (const [id, v] of g) genres[id] = total ? v / total : 0;
  // Für die Anzeige auf deine Genre-Namen zusammenfassen.
  const named = new Map<string, number>();
  for (const [id, share] of Object.entries(genres)) for (const n of genreNames([Number(id)])) named.set(n, (named.get(n) || 0) + share);
  const top = [...named].sort((a, b) => b[1] - a[1]).filter(([, v]) => v >= 0.05).slice(0, 4).map(([name, v]) => ({ name, pct: Math.round(v * 100) }));
  const pct = (v: number) => total ? Math.round(v / total * 100) : 0;
  return { genres, top, kinds: { serie: pct(kinds.serie), doku: pct(kinds.doku), film: pct(kinds.film) }, de: total ? de / total : 0,
    recentEps: [...recent.values()].reduce((a, b) => a + b, 0), basis };
}

/** Wie gut passt ein Titel mit diesen Genres zu deinem Sehverhalten? 0..1 */
export function affinity(taste: Taste, genreIds: number[]) {
  return Math.min(1, genreIds.reduce((a, id) => a + (taste.genres[id] || 0), 0));
}

/** Die stärksten TMDB-Genres deines Sehverhaltens (für die Suche nach neuen Titeln). */
export const topGenreIds = (taste: Taste, n = 3) =>
  Object.entries(taste.genres).sort((a, b) => b[1] - a[1]).filter(([, v]) => v >= 0.08).slice(0, n).map(([id]) => Number(id));
