import Link from 'next/link';
import { redirect } from 'next/navigation';
import Header from '@/components/Header';
import { Poster, SvcTag } from '@/components/Poster';
import { loadTracked, upcomingOf, mainProvider } from '@/lib/data';
import { getTips } from '@/lib/tips';
import { schedule } from '@/lib/tvmaze';
import { rateAirings } from '@/lib/tv';
import { sportBetween } from '@/lib/sport';
import { todayDE } from '@/lib/date';
import TvRow from '@/components/TvRow';
import { aboCheck, eur } from '@/lib/abo';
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
  const [tips, airings] = await Promise.all([
    getTips(data.settings, tracked, 10).catch(() => []),
    schedule(todayDE()).catch(() => null),
  ]);
  // Heute im TV: noch nicht vorbei, nach Relevanz, dann Uhrzeit.
  const tv = airings ? rateAirings(airings, tracked, data.settings)
    .filter(a => a.score > 0 && Date.parse(a.stamp) + a.runtime * 60000 > Date.now())
    .sort((a, b) => b.score - a.score || a.stamp.localeCompare(b.stamp)).slice(0, 6)
    .sort((a, b) => a.stamp.localeCompare(b.stamp)) : [];
  const in7 = new Date(Date.parse(todayDE() + 'T12:00:00Z') + 7 * 864e5).toISOString().slice(0, 10);
  const sport = sportBetween(todayDE(), in7);
  // Monatlicher Hinweis: in der ersten Woche des Monats immer, sonst nur bei kaum genutzten Abos.
  const abo = await aboCheck(tracked, data.settings, data.items).catch(() => null);
  const firstWeek = Number(todayDE().slice(8, 10)) <= 7;
  const showAbo = abo && abo.rows.length > 0 && (firstWeek || abo.idle.length > 0) && abo.knownDays >= 14;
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
      <section className="sec">
        <div className="sh"><h2>Heute im TV</h2><Link href="/tv" className="tag" style={{ fontSize: 15 }}>Programm</Link></div>
        {tv.length ? tv.map(a => <TvRow key={a.id} a={a} />) : <p className="note">{airings ? 'Heute Abend läuft nichts, was zu deinen Interessen passt.' : 'Das TV-Programm ist gerade nicht erreichbar.'} <Link href="/tv?d=v" className="tag">Verpasst?</Link></p>}
        {sport.length > 0 && <div className="card" style={{ marginTop: 10 }}><h3>🏆 Sport</h3><p>{sport.map(e => {
          const h = (e.highlights || []).find(x => x.date >= todayDE() && x.date <= in7);
          const running = e.from <= todayDE();
          return `${e.name}: ${h ? `${h.name.replace(e.name.split(' ')[0] + ': ', '')} ${rel(h.date)}${h.time ? ` ${h.time} Uhr` : ''}` : running ? `läuft bis ${dayNum(e.to)}` : `ab ${rel(e.from)}`}${(h?.tv || e.tv) ? ` (${h?.tv || e.tv})` : ''}`;
        }).join(' · ')}</p></div>}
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
{showAbo && <section className="sec">
        <Link href="/abo" className="card" style={{ display: 'block' }}><h3>Abo-Check{firstWeek ? ` für ${new Date().toLocaleDateString('de-DE', { month: 'long', timeZone: 'Europe/Berlin' })}` : ''}</h3>
          <p>{eur(abo!.total)} im Monat für {abo!.rows.length} {abo!.rows.length === 1 ? 'Abo' : 'Abos'}.{abo!.idle.length ? ` Kaum genutzt: ${abo!.idle.map(r => r.name).join(', ')}. Spart ${eur(abo!.idleSum)} im Monat.` : ' Alle werden genutzt.'} <span className="tag">Ansehen ›</span></p></Link>
      </section>}
      {tracked.length === 0 && <section className="sec"><div className="row2"><Link href="/suche" className="sm p">Serie suchen</Link><Link href="/start" className="sm">Schnellstart</Link></div></section>}
      <p className="foot-n">Daten: TMDB · Verfügbarkeit: JustWatch · TV: TVmaze (CC BY-SA)</p>
    </>
  );
}
