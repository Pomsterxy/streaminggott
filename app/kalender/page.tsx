import Link from 'next/link';
import { Suspense } from 'react';
import { headers } from 'next/headers';
import Header from '@/components/Header';
import { Poster, SvcTag } from '@/components/Poster';
import CopyLink from '@/components/CopyLink';
import { loadTracked } from '@/lib/data';
import { allEvents, CalEvent } from '@/lib/calendar';
import { calToken } from '@/lib/auth';
import { dayDiff } from '@/lib/date';
import { trashRadar, monthTitle, radarWhen } from '@/lib/radar';

export const dynamic = 'force-dynamic';

const dayTitle = (iso: string) => {
  const n = dayDiff(iso);
  const d = new Date(iso + 'T12:00:00Z').toLocaleDateString('de-DE', { weekday: 'long', day: 'numeric', month: 'long', timeZone: 'UTC' });
  return n === 0 ? `Heute · ${d.split(', ')[1]}` : n === 1 ? `Morgen · ${d.split(', ')[1]}` : d;
};

/** TV-Ausstrahlungen derselben Serie zur selben Zeit auf demselben Sender (ab 3×) als ein Eintrag. */
function foldReruns(events: CalEvent[]): CalEvent[] {
  const groups = new Map<string, CalEvent[]>();
  for (const e of events) if (e.kind === 'tv') { const k = `${e.title}|${e.time}|${e.sub}`; groups.set(k, [...(groups.get(k) || []), e]); }
  const drop = new Set<string>();
  for (const g of groups.values()) {
    if (g.length < 3) continue;
    const last = g[g.length - 1].date;
    const bis = new Date(last + 'T12:00:00Z').toLocaleDateString('de-DE', { weekday: 'short', day: 'numeric', month: 'numeric', timeZone: 'UTC' });
    g[0].label = `${g[0].time} · ${g[0].sub} · ${g.length}× bis ${bis}`;
    g.slice(1).forEach(e => drop.add(e.uid));
  }
  return events.filter(e => !drop.has(e.uid));
}

export default async function Kalender() {
  // Kopf und Abo-Karte sofort; Termine und Trash-Radar werden nachgeladen (die Seite erscheint so ohne Wartezeit).
  const h = await headers();
  const host = h.get('x-forwarded-host') || h.get('host') || 'streaminggott.vercel.app';
  const token = await calToken();
  const https = `https://${host}/ical/${token}.ics`;
  const webcal = `webcal://${host}/ical/${token}.ics`;

  return (
    <>
      <Header title="Kalender" sub="Die nächsten 30 Tage" />
      <Suspense fallback={<div className="skel" aria-busy="true" aria-label="Lädt" style={{ marginTop: 14 }}><div /><div /><div /><div /></div>}>
        <Days />
      </Suspense>
      <Suspense fallback={null}>
        <RadarSection />
      </Suspense>
      <section className="sec">
        <div className="card">
          <h3>Im iPhone-Kalender abonnieren</h3>
          <p>Alle Termine deiner Serien und Filme, ihre TV-Ausstrahlungen und große Sportereignisse landen in deinem Kalender und aktualisieren sich von selbst, auch für die nächsten Monate.</p>
          <p style={{ marginTop: 8 }}>Mit eingeschaltetem Trash-TV-Fokus stehen auch neue Trash-Formate aus dem Trash-Radar drin. Dazu kommen Erinnerungen: jeden Abend um 18 Uhr „Heute neu“ mit allen neuen Folgen des Tages, sonntags um 18 Uhr die Vorschau auf die kommende Woche und 15 Minuten vor jeder TV-Ausstrahlung deiner Serien.</p>
          {token ? <div className="row2" style={{ marginTop: 12, padding: 0 }}>
            <a href={webcal} className="sm p">Abonnieren</a>
            <CopyLink text={https} />
          </div> : <p style={{ marginTop: 8 }}>Dafür muss in Vercel APP_PASSWORD gesetzt sein.</p>}
          <p className="cs" style={{ marginTop: 10 }}>Falls „Abonnieren“ nichts tut: Link kopieren, dann Einstellungen › Apps › Kalender › Accounts › Account hinzufügen › Andere › Kalenderabo hinzufügen. Gib den Link an niemanden weiter.</p>
          <p className="cs" style={{ marginTop: 6 }}>Damit die Erinnerungen klingeln: Einstellungen › Apps › Kalender › Accounts › Abonnierte Kalender › Streaminggott, dort „Hinweise entfernen“ ausschalten.</p>
        </div>
      </section>
      <p className="foot-n">Daten: TMDB · Verfügbarkeit: JustWatch · TV-Programm: <a href="https://www.tvmaze.com/" target="_blank" rel="noopener">TVmaze</a> (CC BY-SA) · Sporttermine ohne Gewähr</p>
    </>
  );
}


async function Days() {
  let data;
  try { data = await loadTracked(); }
  catch (e: any) { return <div className="err">{e.message}</div>; }
  const events = foldReruns(await allEvents(data.tracked, data.settings, 0, 30));
  const days = new Map<string, CalEvent[]>();
  events.forEach(e => days.set(e.date, [...(days.get(e.date) || []), e]));
  return (
    <>
      {data.error && <div className="err">{data.error}</div>}
      {days.size === 0 && <p className="note">Für deine Titel ist in den nächsten 30 Tagen nichts angekündigt.</p>}
      {[...days].map(([date, evs]) => (
        <section key={date} className="sec cal" style={{ marginTop: 14 }}>
          <div className="sh"><h2 style={{ fontSize: 17 }}>{dayTitle(date)}</h2></div>
          {evs.map(e => {
            const body = <>
              {e.kind === 'sport' ? <span className="pt sp">🏆</span> : <Poster path={e.poster} title={e.title} />}
              <div>
                <div className="ct" style={{ margin: 0 }}>{e.title}</div>
                <div className="cs">{e.label}</div>
                {e.kind === 'tv' ? <span className="lbl">Im TV</span> : e.sub ? (e.color ? <SvcTag name={e.sub} color={e.color} /> : <div className="cs" style={{ fontSize: 13 }}>{e.sub}</div>) : null}
              </div>
              {e.kind === 'start' ? <span className="lbl">Start</span> : <span />}
            </>;
            return e.href ? <Link key={e.uid} href={e.href} className="li">{body}</Link> : <div key={e.uid} className="li">{body}</div>;
          })}
        </section>
      ))}
    </>
  );
}

async function RadarSection() {
  const data = await loadTracked().catch(() => null);
  // Trash-Radar nur mit eingeschaltetem Trash-TV-Fokus.
  if (!data?.settings.trashFocus) return null;
  return <Radar mine={new Set((data?.tracked || []).map(t => t.it.tmdb_id))} />;
}

/** Neue Trash-Formate und Staffelstarts der nächsten 6 Monate, nach Monaten. */
async function Radar({ mine }: { mine: Set<number> }) {
  let items;
  try { items = await trashRadar(mine, 180); } catch { return null; }
  const months = new Map<string, typeof items>();
  items.forEach(r => { const k = r.date.slice(0, 7); months.set(k, [...(months.get(k) || []), r]); });
  return (
    <>
      <section className="sec" style={{ marginTop: 22 }}>
        <div className="sh"><h2>Trash-Radar</h2><small>nächste 6 Monate</small></div>
        <p className="note" style={{ marginTop: 0 }}>Neue Formate und Staffeln aus dem deutschen Trash-TV, auch was noch nicht in deinen Listen ist.</p>
        {items.length === 0 && <p className="note">Gerade ist nichts angekündigt. Viele Sender nennen Termine erst kurz vorher.</p>}
      </section>
      {[...months].map(([m, rs]) => (
        <section key={m} className="sec cal" style={{ marginTop: 10 }}>
          <div className="sh"><h2 style={{ fontSize: 17 }}>{monthTitle(rs[0].date)}</h2></div>
          {rs.map(r => (
            <Link key={`${r.id}-${r.date}`} href={`/titel/tv/${r.id}`} className="li">
              <Poster path={r.poster} title={r.title} />
              <div>
                <div className="ct" style={{ margin: 0 }}>{r.title}</div>
                <div className="cs">{radarWhen(r.date)} · {r.label}</div>
                {r.network && <div className="cs" style={{ fontSize: 13 }}>{r.network}</div>}
              </div>
              {r.mine ? <span className="lbl">In deinen Listen</span> : r.kind === 'neu' ? <span className="lbl">Neu</span> : <span />}
            </Link>
          ))}
        </section>
      ))}
    </>
  );
}
