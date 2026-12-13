import Link from 'next/link';
import Header from '@/components/Header';
import { loadTracked } from '@/lib/data';
import { aboCheck, eur } from '@/lib/abo';
import { rel } from '@/lib/date';

export const dynamic = 'force-dynamic';
const PILL = { gut: ['Lohnt sich', '#30d158'], wenig: ['Wenig genutzt', '#ff9f0a'], kaum: ['Kaum genutzt', '#ff453a'] } as const;
const names = (a: string[], n = 3) => a.slice(0, n).join(', ') + (a.length > n ? ` und ${a.length - n} weitere` : '');

export default async function Abo() {
  let data;
  try { data = await loadTracked(); }
  catch (e: any) { return <><Header title="Abo-Check" /><div className="err">{e.message}</div></>; }
  const a = await aboCheck(data.tracked, data.settings, data.items);
  // Erst nach 14 Tagen Daten wird bewertet, vorher nur Kosten und Inhalte.
  const early = a.knownDays < 14;
  const ready = new Date(Date.now() + (14 - a.knownDays) * 864e5).toLocaleDateString('de-DE', { day: 'numeric', month: 'long', timeZone: 'Europe/Berlin' });
  const month = new Date().toLocaleDateString('de-DE', { month: 'long', year: 'numeric', timeZone: 'Europe/Berlin' });
  return (
    <>
      <Header title="Abo-Check" sub={`Stand: ${month}`} right={<Link href="/profil" className="sm">Preise</Link>} />
      {data.error && <div className="err">{data.error}</div>}
      <div className="card abs">
        <div><b>{eur(a.total)}</b><span>im Monat</span></div>
        <div><b>{eur(a.total * 12)}</b><span>im Jahr</span></div>
        {early ? <div><b>{a.rows.length}</b><span>{a.rows.length === 1 ? 'Abo' : 'Abos'}</span></div>
          : <div><b style={{ color: a.idleSum ? 'var(--red)' : undefined }}>{eur(a.idleSum)}</b><span>kaum genutzt</span></div>}
      </div>
      {early ? <div className="card" style={{ marginTop: 10 }}><p>Die Bewertung deiner Abos startet am <b>{ready}</b>. Bis dahin sammelt die App, welche Folgen du abhakst. Unten siehst du schon, was du bei welchem Dienst schaust.</p></div>
        : a.knownDays < 30 && <p className="note" style={{ marginTop: 8 }}>Die App kennt dein Schauverhalten erst seit {a.knownDays} Tagen. Je länger, desto genauer wird der Check.</p>}

      <section className="sec">
        <div className="sh"><h2>Deine Abos</h2><small>letzte 30 Tage</small></div>
        {a.rows.length ? <div className="abl">{a.rows.map(r => (
          <div key={r.key} className="abr">
            <div className="abh"><span className="svc" style={{ color: 'var(--ink)', fontSize: 16, fontWeight: 650 }}><i style={{ background: r.color }} />{r.name}</span><span className="cs">{eur(r.price)}</span></div>
            {!early && <span className="pill" style={{ background: PILL[r.verdict][1] + '33', color: PILL[r.verdict][1] }}>{PILL[r.verdict][0]}</span>}
            <div className="cs" style={{ marginTop: 8 }}>{r.eps30} {r.eps30 === 1 ? 'Folge' : 'Folgen'} geschaut{r.perEp ? ` · ${eur(r.perEp)} pro Folge` : ''}</div>
            {r.watching.length > 0 && <div className="cs">Schaue ich: {names(r.watching)}</div>}
            {r.watchAvail.length > 0 && <div className="cs">Watchlist: {names(r.watchAvail)}</div>}
            {r.next && <div className="cs">Nächster Termin: {r.next.title} {rel(r.next.date)}</div>}
            {r.hint && !early && <p className="why">{r.hint}</p>}
          </div>))}</div> : <p className="note">Du hast keine bezahlten Abos eingetragen. Im Profil kannst du sie einschalten.</p>}
      </section>

      {a.tempting.length > 0 && <section className="sec">
        <div className="sh"><h2>Nicht abonniert</h2></div>
        <div className="abl">{a.tempting.map(r => (
          <div key={r.key} className="abr">
            <div className="abh"><span className="svc" style={{ color: 'var(--ink)', fontSize: 16, fontWeight: 650 }}><i style={{ background: r.color }} />{r.name}</span><span className="cs">{eur(r.price)}</span></div>
            <div className="cs" style={{ marginTop: 4 }}>Nur hier: {names(r.onlyHere)}</div>
            <p className="why">{r.hint}</p>
          </div>))}</div>
      </section>}
      {a.freeCount > 0 && <p className="note" style={{ marginTop: 16 }}>{a.freeCount} {a.freeCount === 1 ? 'Titel' : 'Titel'} deiner Listen {a.freeCount === 1 ? 'läuft' : 'laufen'} kostenlos (Mediatheken, YouTube oder mit Werbung).</p>}
      <p className="foot-n">Gezählt werden Folgen, die du einzeln abhakst. „Bis hier gesehen“ zählt nicht mit, damit Nachträge den Check nicht verfälschen. Preise änderst du im Profil.</p>
    </>
  );
}
