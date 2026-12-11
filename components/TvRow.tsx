import Link from 'next/link';
import type { TvPick } from '@/lib/tv';
import { catchUp } from '@/lib/tv';
import { mainProvider } from '@/lib/data';

const endOf = (a: TvPick) => Date.parse(a.stamp) + a.runtime * 60000;

/** Eine Sendung: Uhrzeit, Sender, Titel; bei „Verpasst“ mit Link zum Nachschauen. */
export default function TvRow({ a, missed, showDay }: { a: TvPick; missed?: boolean; showDay?: boolean }) {
  const now = Date.now(), start = Date.parse(a.stamp);
  const live = start <= now && now < endOf(a);
  const over = !missed && endOf(a) < now;
  const href = a.mine ? `/titel/tv/${a.mine.it.tmdb_id}` : `/suche?q=${encodeURIComponent(a.show)}`;
  const own = a.mine ? mainProvider(a.mine) : null;
  const cu = missed ? (own?.own ? { name: own.name, url: href } : catchUp(a)) : null;
  const day = new Date(a.date + 'T12:00:00Z').toLocaleDateString('de-DE', { weekday: 'short', day: 'numeric', month: 'numeric', timeZone: 'UTC' });
  return (
    <div className={`tvr${over ? ' over' : ''}`}>
      <div className="dn">{a.time}<small>{showDay ? day : `${a.runtime} Min`}</small></div>
      <div>
        <Link href={href}>
          <div className="ct" style={{ margin: 0 }}>{a.show}</div>
          <div className="cs">{a.channel}{a.season && a.number ? ` · S${a.season} F${a.number}` : ''}{a.ep && !/^(folge|episode)\s*\d+$/i.test(a.ep) ? ` · ${a.ep}` : ''}</div>
        </Link>
        <div className="tvm">
          {live && <span className="live">Läuft</span>}
          {a.why && <span className="tag">{a.why}</span>}
          {cu && (cu.url.startsWith('/') ? <Link href={cu.url} className="tag">Bei {cu.name} ›</Link> : <a href={cu.url} target="_blank" rel="noopener noreferrer" className="tag">Nachschauen: {cu.name} ›</a>)}
        </div>
      </div>
    </div>
  );
}
