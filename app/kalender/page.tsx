import Link from 'next/link';
import { headers } from 'next/headers';
import Header from '@/components/Header';
import { Poster, SvcTag } from '@/components/Poster';
import CopyLink from '@/components/CopyLink';
import { loadTracked, mainProvider } from '@/lib/data';
import { calendarEvents, CalEvent } from '@/lib/calendar';
import { calToken } from '@/lib/auth';
import { dayDiff } from '@/lib/date';

export const dynamic = 'force-dynamic';

const dayTitle = (iso: string) => {
  const n = dayDiff(iso);
  const d = new Date(iso + 'T12:00:00Z').toLocaleDateString('de-DE', { weekday: 'long', day: 'numeric', month: 'long', timeZone: 'UTC' });
  return n === 0 ? `Heute · ${d.split(', ')[1]}` : n === 1 ? `Morgen · ${d.split(', ')[1]}` : d;
};

export default async function Kalender() {
  let data;
  try { data = await loadTracked(); }
  catch (e: any) { return <><Header title="Kalender" /><div className="err">{e.message}</div></>; }
  const events = await calendarEvents(data.tracked, 0, 30);
  const days = new Map<string, CalEvent[]>();
  events.forEach(e => days.set(e.date, [...(days.get(e.date) || []), e]));

  const h = await headers();
  const host = h.get('x-forwarded-host') || h.get('host') || 'streaminggott.vercel.app';
  const token = await calToken();
  const https = `https://${host}/ical/${token}.ics`;
  const webcal = `webcal://${host}/ical/${token}.ics`;

  return (
    <>
      <Header title="Kalender" sub="Die nächsten 30 Tage" />
      {data.error && <div className="err">{data.error}</div>}
      {days.size === 0 && <p className="note">Für deine Titel ist in den nächsten 30 Tagen nichts angekündigt.</p>}
      {[...days].map(([date, evs]) => (
        <section key={date} className="sec cal" style={{ marginTop: 14 }}>
          <div className="sh"><h2 style={{ fontSize: 17 }}>{dayTitle(date)}</h2></div>
          {evs.map(e => {
            const pr = mainProvider(e.t);
            return (
              <Link key={e.uid} href={`/titel/${e.t.it.media_type}/${e.t.it.tmdb_id}`} className="li">
                <Poster path={e.t.it.poster} title={e.t.it.title} />
                <div>
                  <div className="ct" style={{ margin: 0 }}>{e.t.it.title}</div>
                  <div className="cs">{e.label}</div>
                  {pr && <SvcTag name={pr.name} color={pr.color} />}
                </div>
                {e.kind === 'start' ? <span className="tag">Start</span> : <span />}
              </Link>
            );
          })}
        </section>
      ))}
      <section className="sec">
        <div className="card">
          <h3>Im iPhone-Kalender abonnieren</h3>
          <p>Alle Termine deiner Serien und Filme landen in deinem Kalender und aktualisieren sich von selbst, auch für die nächsten Monate.</p>
          {token ? <div className="row2" style={{ marginTop: 12, padding: 0 }}>
            <a href={webcal} className="sm p">Abonnieren</a>
            <CopyLink text={https} />
          </div> : <p style={{ marginTop: 8 }}>Dafür muss in Vercel APP_PASSWORD gesetzt sein.</p>}
          <p className="cs" style={{ marginTop: 10 }}>Falls „Abonnieren“ nichts tut: Link kopieren, dann Einstellungen › Apps › Kalender › Accounts › Account hinzufügen › Andere › Kalenderabo hinzufügen. Gib den Link an niemanden weiter.</p>
        </div>
      </section>
      <p className="foot-n">Daten: TMDB · Verfügbarkeit: JustWatch</p>
    </>
  );
}
