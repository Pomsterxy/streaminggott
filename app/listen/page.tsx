import Link from 'next/link';
import Header from '@/components/Header';
import { Poster, SvcTag } from '@/components/Poster';
import NextCheck from '@/components/NextCheck';
import { loadTracked, upcomingOf, mainProvider, Tracked } from '@/lib/data';
import { rel, dayNum, dayDiff } from '@/lib/date';

export const dynamic = 'force-dynamic';
const SEG = [['watching', 'Schaue ich'], ['watch', 'Watchlist'], ['neu', 'Neu'], ['bald', 'Demnächst'], ['done', 'Fertig']];

function Row({ t }: { t: Tracked }) {
  const p = t.p, pr = mainProvider(t), href = `/titel/${t.it.media_type}/${t.it.tmdb_id}${p?.next ? `?s=${p.next.season}` : ''}`;
  const pct = p && p.total ? Math.round(p.seen / p.total * 100) : 0;
  return (
    <div className="li">
      <Link href={href} aria-label={t.it.title}><Poster path={t.it.poster} title={t.it.title} /></Link>
      <Link href={href}>
        <div className="ct" style={{ margin: 0 }}>{t.it.title}</div>
        <div className="cs">{!t.d ? 'Daten nicht geladen' : t.it.media_type === 'movie' ? `Film${t.d.runtime ? ` · ${t.d.runtime} Min` : ''}` : p?.next ? `Weiter: S${p.next.season} F${p.next.episode}${p.unseen > 1 ? ` · ${p.unseen} ungesehen` : ''}` : p?.upcoming ? `Nächste Folge ${rel(p.upcoming.air_date)}` : 'Alles gesehen'}</div>
        {pr && <SvcTag name={pr.name} color={pr.color} />}
        {t.it.list === 'watch' && t.it.avail_since && <span className="tag" style={{ marginLeft: 8 }}>Neu verfügbar</span>}
        {p && p.total > 0 && t.it.list === 'watching' && <><div className="bar"><b style={{ width: `${pct}%` }} /></div><div className="cs" style={{ fontSize: 12, marginTop: 4 }}>{p.seen} von {p.total} ausgestrahlten Folgen gesehen</div></>}
      </Link>
      {t.it.list === 'watching' && p?.next ? <NextCheck id={t.it.tmdb_id} season={p.next.season} episode={p.next.episode} /> : <span />}
    </div>
  );
}

export default async function Listen({ searchParams }: { searchParams: Promise<{ l?: string }> }) {
  const { l = 'watching' } = await searchParams;
  let data;
  try { data = await loadTracked(); } catch (e: any) { return <><Header title="Listen" /><div className="err">{e.message}</div></>; }
  const { tracked, error } = data;
  let body: React.ReactNode;
  if (l === 'neu') {
    const neu = tracked.filter(t => t.it.list !== 'done' && t.p?.lastAir && dayDiff(t.p.lastAir) >= -7 && t.p.unseen > 0)
      .sort((a, b) => b.p!.lastAir!.localeCompare(a.p!.lastAir!));
    body = neu.length ? <div className="dl">{neu.map(t => (
      <Link key={t.it.tmdb_id} href={`/titel/tv/${t.it.tmdb_id}`} className="day">
        <div className="dn">{dayNum(t.p!.lastAir!)}<small>{rel(t.p!.lastAir!)}</small></div>
        <div><div className="ct" style={{ margin: 0 }}>{t.it.title}</div><div className="cs">S{t.d.last_episode_to_air.season_number} · F{t.d.last_episode_to_air.episode_number}{mainProvider(t) ? ` · ${mainProvider(t)!.name}` : ''}</div></div>
      </Link>))}</div> : <p className="note">In den letzten 7 Tagen ist bei deinen Titeln nichts Neues erschienen.</p>;
  } else if (l === 'bald') {
    const b = upcomingOf(tracked, 365);
    body = b.length ? <div className="dl">{b.map(u => (
      <Link key={u.t.it.media_type + u.t.it.tmdb_id} href={`/titel/${u.t.it.media_type}/${u.t.it.tmdb_id}`} className="day">
        <div className="dn">{dayNum(u.date)}<small>{rel(u.date)}</small></div>
        <div><div className="ct" style={{ margin: 0 }}>{u.t.it.title}</div><div className="cs">{u.label}{mainProvider(u.t) ? ` · ${mainProvider(u.t)!.name}` : ''}</div></div>
      </Link>))}</div> : <p className="note">Für deine Titel ist noch nichts angekündigt.</p>;
  } else {
    const L = tracked.filter(t => t.it.list === l);
    if (l === 'watching') L.sort((a, b) => Number((b.p?.unseen || 0) > 0) - Number((a.p?.unseen || 0) > 0) || (b.p?.lastAir || '').localeCompare(a.p?.lastAir || ''));
    body = L.length ? L.map(t => <Row key={t.it.media_type + t.it.tmdb_id} t={t} />) : <p className="note">Noch leer. Über die Suche fügst du Titel hinzu.</p>;
  }
  return (
    <>
      <Header title="Listen" sub="Termine und Folgen kommen automatisch von TMDB" />
      <nav className="seg" aria-label="Liste">{SEG.map(([k, lab]) => <Link key={k} href={`/listen?l=${k}`} className={l === k ? 'on' : ''} replace>{lab}</Link>)}</nav>
      {error && <div className="err">{error}</div>}
      <div style={{ marginTop: 14 }}>{body}</div>
    </>
  );
}
