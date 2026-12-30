import Link from 'next/link';
import { redirect } from 'next/navigation';
import { Suspense } from 'react';
import Header from '@/components/Header';
import { getSettings, Settings } from '@/lib/db';
import type { Tracked } from '@/lib/data';
import { Poster, SvcTag } from '@/components/Poster';
import { loadTracked, upcomingOf, mainProvider } from '@/lib/data';
import { getTipsCached, type Tip } from '@/lib/tips';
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
  // Nur die Einstellungen vorab (eine schnelle Abfrage), alles andere erscheint Stück für Stück.
  let settings: Settings;
  try { settings = await getSettings(); }
  catch (e: any) { return <><Header title="Heute" sub={longToday()} /><div className="err">{e.message}</div></>; }
  if (!settings.quickstartDone) redirect('/start');
  return (
    <>
      <Header title="Heute" sub={longToday()} />
      <Suspense fallback={<Skel />}><Main /></Suspense>
      <p className="foot-n">Daten: TMDB · Verfügbarkeit: JustWatch · TV: TVmaze (CC BY-SA)</p>
    </>
  );
}

const Skel = ({ rows = 2 }: { rows?: number }) => <div className="skel" aria-busy="true" aria-label="Lädt">{Array.from({ length: rows }, (_, i) => <div key={i} />)}</div>;

async function Main() {
  let data;
  try { data = await loadTracked(); }
  catch (e: any) { return <div className="err">{e.message}</div>; }
  const { tracked, error } = data;
  const neu = tracked.filter(t => t.it.list === 'watching' && t.p && t.p.unseen > 0)
    .sort((a, b) => (b.p!.lastAir || '').localeCompare(a.p!.lastAir || ''));
  const bald = upcomingOf(tracked, 14).slice(0, 5);
  const frei = tracked.filter(t => t.it.list === 'watch' && t.it.avail_since && dayDiff(t.it.avail_since) >= -14)
    .sort((a, b) => b.it.avail_since!.localeCompare(a.it.avail_since!));
  const zurueck = tracked.filter(t => t.auto === 'zurück');
  return (
    <>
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
        })}</div> : <p className="note">Keine ungesehenen Folgen. <Link href="/suche" className="tag">Serie hinzufügen ›</Link></p>}
      </section>
      <section className="sec" style={{ marginTop: 14 }}>
        <Link href="/entscheiden" className="dec"><IDice />Kann nicht entscheiden? <i>›</i></Link>
      </section>
      <section className="sec">
        <div className="sh"><h2>Heute im TV</h2><Link href="/tv" className="tag" style={{ fontSize: 15 }}>Alle</Link></div>
        <Suspense fallback={<Skel rows={3} />}><TvToday tracked={tracked} settings={data.settings} /></Suspense>
      </section>
      <Suspense fallback={<section className="sec"><div className="sh"><h2>Für dich</h2></div><Skel /></section>}><TipsRow tracked={tracked} settings={data.settings} /></Suspense>
      <section className="sec">
        <div className="sh"><h2>Demnächst</h2><Link href="/kalender" className="tag" style={{ fontSize: 15 }}>Kalender</Link></div>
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
      <Suspense fallback={null}><AboCard tracked={tracked} settings={data.settings} items={data.items} /></Suspense>
      {tracked.length === 0 && <section className="sec"><div className="row2"><Link href="/suche" className="sm p">Serie suchen</Link><Link href="/start" className="sm">Schnellstart</Link></div></section>}
    </>
  );
}

async function TvToday({ tracked, settings }: { tracked: Tracked[]; settings: Settings }) {
  const airings = await schedule(todayDE()).catch(() => null);
  // Heute im TV: noch nicht vorbei, nach Relevanz, dann Uhrzeit.
  const tv = airings ? rateAirings(airings, tracked, settings)
    .filter(a => a.score > 0 && Date.parse(a.stamp) + a.runtime * 60000 > Date.now())
    .sort((a, b) => b.score - a.score || a.stamp.localeCompare(b.stamp)).slice(0, 3)
    .sort((a, b) => a.stamp.localeCompare(b.stamp)) : [];
  const in7 = new Date(Date.parse(todayDE() + 'T12:00:00Z') + 7 * 864e5).toISOString().slice(0, 10);
  const sport = sportBetween(todayDE(), in7);
  return (
    <>
      {tv.length ? tv.map(a => <TvRow key={a.id} a={a} />) : <p className="note">{airings ? 'Heute Abend läuft nichts, was zu deinen Interessen passt.' : 'Das TV-Programm ist gerade nicht erreichbar.'} <Link href="/tv?d=v" className="tag">Verpasst?</Link></p>}
      {sport.length > 0 && <div className="card" style={{ marginTop: 10 }}><h3>🏆 Sport</h3><p>{sport.map(e => {
        const h = (e.highlights || []).find(x => x.date >= todayDE() && x.date <= in7);
        const running = e.from <= todayDE();
        return `${e.name}: ${h ? `${h.name.replace(e.name.split(' ')[0] + ': ', '')} ${rel(h.date)}${h.time ? ` ${h.time} Uhr` : ''}` : running ? `läuft bis ${dayNum(e.to)}` : `ab ${rel(e.from)}`}${(h?.tv || e.tv) ? ` (${h?.tv || e.tv})` : ''}`;
      }).join(' · ')}</p></div>}
    </>
  );
}

function TipCards({ tips }: { tips: Tip[] }) {
  return (
    <div className="car">{tips.map(x => (
      <Link key={x.type + x.id} href={`/titel/${x.type}/${x.id}`} className="pc">
        <Poster path={x.poster} title={x.title} />
        <div className="ct">{x.title}</div>
        <div className="cs" style={{ fontSize: 12.5 }}>{x.reasons[0]}</div>
        {x.provider && <SvcTag name={x.provider.name} color={x.provider.color} />}
      </Link>))}
    </div>
  );
}

async function TipsRow({ tracked, settings }: { tracked: Tracked[]; settings: Settings }) {
  const all = await getTipsCached(settings, tracked, 40).catch(() => [] as Tip[]);
  if (!all.length) return null;
  // Für dich: Serien und Filme nach deinem Sehverhalten, Dokus in einer eigenen Reihe.
  // Mit eingeschaltetem Trash-TV-Fokus kommt deutsches Trash-TV als zusätzliche Reihe dazu.
  const docs = all.filter(x => x.doc);
  const rest = all.filter(x => !x.doc && !(settings.trashFocus && x.trash));
  const trash = settings.trashFocus ? all.filter(x => x.trash) : [];
  const main = (rest.length >= 4 ? rest : all).slice(0, 12);
  return (
    <>
      <section className="sec">
        <div className="sh"><h2>Für dich</h2><Link href="/tipps" className="tag" style={{ fontSize: 15 }}>Alle</Link></div>
        <TipCards tips={main} />
      </section>
      {docs.length >= 3 && <section className="sec">
        <div className="sh"><h2>Dokus für dich</h2><Link href="/tipps?t=doku" className="tag" style={{ fontSize: 15 }}>Alle</Link></div>
        <TipCards tips={docs.slice(0, 12)} />
      </section>}
      {trash.length >= 4 && <section className="sec">
        <div className="sh"><h2>Trash-TV</h2><Link href="/tipps?t=trash" className="tag" style={{ fontSize: 15 }}>Alle</Link></div>
        <TipCards tips={trash.slice(0, 12)} />
      </section>}
    </>
  );
}

async function AboCard({ tracked, settings, items }: { tracked: Tracked[]; settings: Settings; items: any[] }) {
  // Monatlicher Hinweis: in der ersten Woche des Monats immer, sonst nur bei kaum genutzten Abos.
  const abo = await aboCheck(tracked, settings, items).catch(() => null);
  const firstWeek = Number(todayDE().slice(8, 10)) <= 7;
  if (!abo || !abo.rows.length || !(firstWeek || abo.idle.length) || abo.knownDays < 14) return null;
  return (
    <section className="sec">
      <Link href="/abo" className="card" style={{ display: 'block' }}><h3>Abo-Check{firstWeek ? ` für ${new Date().toLocaleDateString('de-DE', { month: 'long', timeZone: 'Europe/Berlin' })}` : ''}</h3>
        <p>{eur(abo.total)} im Monat für {abo.rows.length} {abo.rows.length === 1 ? 'Abo' : 'Abos'}.{abo.idle.length ? ` Kaum genutzt: ${abo.idle.map(r => r.name).join(', ')}. Spart ${eur(abo.idleSum)} im Monat.` : ' Alle werden genutzt.'} <span className="tag">Ansehen ›</span></p></Link>
    </section>
  );
}
