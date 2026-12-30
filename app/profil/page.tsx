import Link from 'next/link';
import { Suspense } from 'react';
import Diag from '@/components/Diag';
import Header from '@/components/Header';
import { InterestEditor, ServiceEditor, SpoilerToggle, SettingToggle } from '@/components/ProfileEditor';
import { ResetHidden } from '@/components/TipActions';
import { getSettings } from '@/lib/db';
import { PAID, isActive } from '@/lib/services';

export const dynamic = 'force-dynamic';

const SEG: [string, string][] = [['interessen', 'Interessen'], ['dienste', 'Dienste'], ['app', 'Einstellungen']];
const row = { gridTemplateColumns: 'minmax(0,1fr) auto' };

export default async function Profil({ searchParams }: { searchParams: Promise<{ t?: string }> }) {
  const { t: raw } = await searchParams;
  const t = SEG.some(([k]) => k === raw) ? raw! : 'interessen';
  let s;
  try { s = await getSettings(); } catch (e: any) { return <><Header title="Profil" /><div className="err">{e.message}</div></>; }
  const services = PAID.map(x => ({ key: x.key, name: x.name, color: x.color, active: isActive(x.key, s.services), price: s.prices[x.key] ?? x.price ?? 0 }));
  return (
    <>
      <Header title="Profil" />
      <nav className="seg" aria-label="Bereiche im Profil">{SEG.map(([k, l]) => <Link key={k} href={k === 'interessen' ? '/profil' : `/profil?t=${k}`} className={t === k ? 'on' : ''} replace>{l}</Link>)}</nav>
      {t === 'interessen' && <>
        <section className="sec" style={{ marginTop: 14 }}><div className="set"><SettingToggle name="trashFocus" label="Trash-TV-Fokus" sub="Aus: Tipps richten sich nach den Serien und Dokus, die du schaust. An: deutsche Reality- und Trash-Formate zusätzlich nach vorne, auch im TV-Programm, bei YouTube und im Trash-Radar." initial={s.trashFocus} /></div></section>
        <section className="sec"><InterestEditor initial={s.interests} /></section>
        {(s.hidden || []).length > 0 && <section className="sec"><div className="set"><ResetHidden count={(s.hidden || []).length} /></div></section>}
      </>}
      {t === 'dienste' && <>
        <section className="sec" style={{ marginTop: 14 }}><div className="sh"><h2>Deine Dienste</h2><small>Preis pro Monat</small></div><ServiceEditor services={services} /></section>
        <section className="sec"><div className="set"><Link href="/abo" className="sr" style={row}><span>Abo-Check: lohnen sich deine Abos?</span><span className="cs">›</span></Link></div></section>
      </>}
      {t === 'app' && <>
        <section className="sec" style={{ marginTop: 14 }}>
          <div className="set">
            <SpoilerToggle initial={s.spoiler} />
            <Link href="/entdecken/kanaele" className="sr" style={row}><span>Deine YouTube-Kanäle</span><span className="cs">{(s.channels || []).length} ›</span></Link>
            <Link href="/kalender" className="sr" style={row}><span>Im iPhone-Kalender abonnieren</span><span className="cs">›</span></Link>
            <Link href="/start" className="sr" style={row}><span>Schnellstart erneut öffnen</span><span className="cs">›</span></Link>
            <form method="post" action="/api/logout" style={{ display: 'contents' }}><button className="sr" style={{ gridTemplateColumns: 'minmax(0,1fr)', color: 'var(--red)' }}>Abmelden</button></form>
          </div>
        </section>
        <section className="sec">
          <details className="tech">
            <summary>Technik und Ladezeiten</summary>
            <Suspense fallback={<p className="note">Misst …</p>}><Diag /></Suspense>
            <div className="set" style={{ marginTop: 10 }}><a href="/entwurf/" className="sr" style={row}><span>Klickbaren Entwurf ansehen</span><span className="cs">›</span></a></div>
          </details>
        </section>
        <p className="foot-n">Streaminggott<br />Film- und Seriendaten: TMDB. Diese App nutzt die TMDB-API, ist aber nicht von TMDB unterstützt oder zertifiziert. Verfügbarkeit bei Streamingdiensten: JustWatch. TV-Programm: TVmaze (CC BY-SA).</p>
      </>}
    </>
  );
}
