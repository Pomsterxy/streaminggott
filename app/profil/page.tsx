import Link from 'next/link';
import { Suspense } from 'react';
import Diag from '@/components/Diag';
import Header from '@/components/Header';
import { InterestEditor, ServiceEditor, SpoilerToggle, SettingToggle } from '@/components/ProfileEditor';
import { ResetHidden } from '@/components/TipActions';
import { getSettings } from '@/lib/db';
import { PAID, isActive } from '@/lib/services';

export const dynamic = 'force-dynamic';

export default async function Profil() {
  let s;
  try { s = await getSettings(); } catch (e: any) { return <><Header title="Profil" /><div className="err">{e.message}</div></>; }
  const services = PAID.map(x => ({ key: x.key, name: x.name, color: x.color, active: isActive(x.key, s.services), price: s.prices[x.key] ?? x.price ?? 0 }));
  return (
    <>
      <Header title="Profil" sub="Interessen, Dienste und Einstellungen" />
      <section className="sec" style={{ marginTop: 6 }}><div className="set"><SettingToggle name="trashFocus" label="Trash-TV-Fokus" sub="Deutsche Reality- und Trash-Formate zuerst: bei Tipps, im TV-Programm und bei YouTube" initial={s.trashFocus !== false} /></div></section>
      <section className="sec"><div className="sh"><h2>Deine Interessen</h2></div><InterestEditor initial={s.interests} /></section>
      <section className="sec"><div className="sh"><h2>Deine Dienste</h2><small>Preis pro Monat</small></div><ServiceEditor services={services} />
        <div className="set" style={{ marginTop: 10 }}><Link href="/abo" className="sr" style={{ gridTemplateColumns: 'minmax(0,1fr) auto' }}><span>Abo-Check: lohnen sich deine Abos?</span><span className="cs">›</span></Link></div></section>
      <section className="sec">
        <div className="set">
          <SpoilerToggle initial={s.spoiler} />
          <ResetHidden count={(s.hidden || []).length} />
          <Link href="/start" className="sr" style={{ gridTemplateColumns: 'minmax(0,1fr) auto' }}><span>Schnellstart erneut öffnen</span><span className="cs">›</span></Link>
          <a href="/entwurf/" className="sr" style={{ gridTemplateColumns: 'minmax(0,1fr) auto' }}><span>Klickbaren Entwurf ansehen</span><span className="cs">›</span></a>
          <form method="post" action="/api/logout" style={{ display: 'contents' }}><button className="sr" style={{ gridTemplateColumns: 'minmax(0,1fr)', color: 'var(--red)' }}>Abmelden</button></form>
        </div>
      </section>
      <section className="sec"><div className="sh"><h2>Ladezeiten</h2></div><Suspense fallback={<p className="note">Misst …</p>}><Diag /></Suspense></section>
      <p className="foot-n">Streaminggott · Stufe 5<br />Film- und Seriendaten: TMDB. Diese App nutzt die TMDB-API, ist aber nicht von TMDB unterstützt oder zertifiziert. Verfügbarkeit bei Streamingdiensten: JustWatch. TV-Programm: TVmaze (CC BY-SA).</p>
    </>
  );
}
