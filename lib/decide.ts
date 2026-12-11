import type { Tracked } from './data';
import type { Tip } from './tips';
import { mainProvider } from './data';
import { genreNames, moodsOf } from './tips';

/** Eine Möglichkeit für „Kann nicht entscheiden“. */
export type Option = {
  key: string; href: string; title: string; sub: string; image: string | null; poster: string | null;
  runtime: number; movie: boolean; genres: string[]; moods: string[]; reason: string; provider: { name: string; color: string } | null; weight: number;
};
const ids = (d: any) => (d?.genres || []).map((g: any) => g.id);

export function decideOptions(tracked: Tracked[], tips: Tip[]): Option[] {
  const out: Option[] = [];
  for (const t of tracked) {
    if (!t.d) continue;
    const pr = mainProvider(t);
    const own = !!pr?.own;
    const g = ids(t.d);
    if (t.it.list === 'watching' && t.p?.next) {
      const n = t.p.next, ep = t.nextEp;
      out.push({
        key: `tv-${t.it.tmdb_id}`, href: `/titel/tv/${t.it.tmdb_id}?s=${n.season}`, title: t.it.title,
        sub: `S${n.season} · F${n.episode}${ep?.name && !/^(folge|episode)\s*\d+$/i.test(ep.name) ? ` · ${ep.name}` : ''}`,
        image: ep?.still_path || t.d.backdrop_path || null, poster: t.it.poster, runtime: ep?.runtime || t.d.episode_run_time?.[0] || 45, movie: false,
        genres: genreNames(g), moods: moodsOf(g), reason: t.p.unseen > 1 ? `${t.p.unseen} Folgen warten auf dich` : 'Die nächste Folge wartet', provider: pr, weight: 6 + (t.p.fresh ? 3 : 0),
      });
    } else if (t.it.list === 'watch' && own) {
      const movie = t.it.media_type === 'movie';
      out.push({
        key: `${t.it.media_type}-${t.it.tmdb_id}`, href: `/titel/${t.it.media_type}/${t.it.tmdb_id}`, title: t.it.title,
        sub: movie ? 'Film von deiner Watchlist' : 'Serie von deiner Watchlist', image: t.d.backdrop_path || null, poster: t.it.poster,
        runtime: (movie ? t.d.runtime : t.d.episode_run_time?.[0]) || (movie ? 110 : 45), movie, genres: genreNames(g), moods: moodsOf(g),
        reason: t.it.avail_since ? 'Neu verfügbar bei dir' : 'Liegt auf deiner Watchlist', provider: pr, weight: 4 + (t.it.avail_since ? 2 : 0),
      });
    }
  }
  for (const tip of tips) {
    if (!tip.provider?.own) continue;
    const movie = tip.type === 'movie';
    out.push({
      key: `${tip.type}-${tip.id}`, href: `/titel/${tip.type}/${tip.id}`, title: tip.title, sub: `${movie ? 'Film' : 'Neue Serie'}${tip.year ? ` · ${tip.year}` : ''} · Tipp`,
      image: tip.backdrop, poster: tip.poster, runtime: tip.runtime || (movie ? 110 : 45), movie, genres: genreNames(tip.genreIds), moods: moodsOf(tip.genreIds),
      reason: tip.reasons[0] || 'Tipp für dich', provider: tip.provider, weight: Math.max(1, tip.score / 3),
    });
  }
  return out;
}
