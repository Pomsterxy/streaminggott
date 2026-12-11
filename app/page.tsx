import Link from 'next/link';
import { redirect } from 'next/navigation';
import Header from '@/components/Header';
import { Poster, SvcTag } from '@/components/Poster';
import { loadTracked, upcomingOf, mainProvider } from '@/lib/data';
import { getTips } from '@/lib/tips';
import { IDice } from '@/components/icons';
import { img } from '@/lib/img';
import { rel, dayNum, longToday, dayDiff } from '@/lib/date';

export const dynamic = 'force-dynamic';

export default async function Heute() {
  let data;
  try { data = await loadTracked(); }
  catch (e: any) { return <><Header title="Heute" sub={longToday()} /><div className="err">{e.message}</div></>; }
  if (!data.settings.quickstartDone) redirect('/start');
  const { tracked, error } = data;
  const neu = tracked.filter(t => t.it.list === 'watching' && t.p && t.p.unseen > 0)
    .sort((a, b) => (b.p!.lastAir || '').localeCompare(a.p!.lastAir || ''));
  const bald = upcomingOf(tracked, 14);
  const frei = tracked.filter(t => t.it.list === 'watch' && t.it.avail_since && dayDiff(t.it.avail_since) >= -14)
    .sort((a, b) => b.it.avail_since!.localeCompare(a.it.avail_since!));
  const zurueck = tracked.filter(t => t.auto === 'zurück');
  const tips = await getTips(data.settings, tracked, 10).catch(() => []);
  return (
    <>
      <Header title="Heute" sub={longToday()} />
      {error && <div className="err">{error}</div>}
      {zurueck.length > 0 && <div className="card" style={{ marginTop: 8 }}><p>{zurueck.map(t => t.it.title).join(', ')} {zurueck.length === 1 ? 'hat' : 'haben'} neue Folgen und {zurueck.length === 1 ? 'ist' : 'sind'} zurück in „Schaue ich“.</p></div>}
      <section className="sec" style={{ marginTop: 8 }}>
        <div className="sh"><h2>Neue Folgen</h2>{neu.length > 0 && <small>{neu.length} {neu.length === 1 ? 'Serie' : 'Serien'}</small>}</div>
        {neu.length ? <div className="car">{neu.map(t => {
          const p = t.p!, n = p.next!, ep = t.nextEp, pr = mainProvider(t);
          const still = img(ep?.still_path, 'w780') || img(t.d.backdrop_path, 'w780');
          return (
            <Link key={t.it.tmdb_id} href={`/titel/tv/${t.it.tmdb_id}?s=${n.season}`} className="wide">
              <div className="art">{still && <img src={still} alt="" loading="lazy" />}<span className="badge">{p.unseen > 30 ? 'Weiter' : `${p.unseen} neu`}</span></div>
              <div className="ct">{t.it.title}</div>
              <div className="cs">S{n.season} · F{n.episode}{ep?.runtime ? ` · ${ep.runtime} Min` : ''}{p.lastAir ? ` · zuletzt ${rel(p.lastAir)}` : ''}</div>
              {pr && <SvcTag name={pr.name} color={pr.color} />}
            </Link>);
        })}</div> : <p className="note">Keine ungesehenen Folgen. Serien legst du über die Suche unter „Schaue ich“ ab.</p>}
      </section>
      <section className="sec">
        <Link href="/entscheiden" className="dec"><IDice /><div><b>Kann nicht entscheiden?</b><span>Ein Vorschlag für heute Abend</span></div></Link>
      </section>
      {tips.length > 0 && <section className="sec">
        <div className="sh"><h2>Für dich</h2><Link href="/tipps" className="tag" style={{ fontSize: 15 }}>Alle</Link></div>
        <div className="car">{tips.map(x => (
          <Link key={x.type + x.id} href={`/titel/${x.type}/${x.id}`} className="pc">
            <Poster path={x.poster} title={x.title} />
            <div className="ct">{x.title}</div>
            <div className="cs" style={{ fontSize: 12.5 }}>{x.reasons[0]}</div>
            {x.provider && <SvcTag name={x.provider.name} color={x.provider.color} />}
          </Link>))}
        </div>
      </section>}
      <section className="sec">
        <div className="sh"><h2>Demnächst</h2><small>14 Tage</small></div>
        <div className="dl">{bald.length ? bald.map(u => (
          <Link key={u.t.it.media_type + u.t.it.tmdb_id + u.date} href={`/titel/${u.t.it.media_type}/${u.t.it.tmdb_id}`} className="day">
            <div className="dn">{dayNum(u.date)}<small>{rel(u.date)}</small></div>
            <div><div className="ct" style={{ margin: 0 }}>{u.t.it.title}</div><div className="cs">{u.label}{mainProvider(u.t) ? ` · ${mainProvider(u.t)!.name}` : ''}</div></div>
          </Link>)) : <p className="note" style={{ padding: 0 }}>In den nächsten 14 Tagen ist nichts angekündigt.</p>}</div>
      </section>
      {frei.length > 0 && <section className="sec">
        <div className="sh"><h2>Neu verfügbar</h2><small>aus deiner Watchlist</small></div>
        <div className="car">{frei.map(t => {
          const pr = t.prov.find(p => p.own) || mainProvider(t);
          return (
            <Link key={t.it.media_type + t.it.tmdb_id} href={`/titel/${t.it.media_type}/${t.it.tmdb_id}`} className="pc">
              <Poster path={t.it.poster} title={t.it.title} />
              <div className="ct">{t.it.title}</div>
              <div className="cs">seit {rel(t.it.avail_since!)}</div>
              {pr && <SvcTag name={pr.name} color={pr.color} />}
            </Link>);
        })}</div>
      </section>}
      <section className="sec">
        <div className="card"><h3>Noch im Aufbau</h3><p>Das TV-Programm und der Abo-Check kommen in den nächsten Stufen.</p></div>
      </section>
      {tracked.length === 0 && <section className="sec"><div className="row2"><Link href="/suche" className="sm p">Serie suchen</Link><Link href="/start" className="sm">Schnellstart</Link></div></section>}
      <p className="foot-n">Daten: TMDB · Verfügbarkeit: JustWatch</p>
    </>
  );
}
