'use client';
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { post } from '@/lib/client';
import { img } from '@/lib/img';
import { InterestChips } from './ProfileEditor';
import { ICheck, IPlus } from './icons';

type T = { id: number; type: string; title: string; poster: string | null; sub: string };
export default function QuickStart({ interests, groups, preset, loadError }: { interests: any; groups: { title: string; items: T[] }[]; preset: Record<string, string>; loadError?: string | null }) {
  const router = useRouter();
  const [step, setStep] = useState(0);
  const [int, setInt] = useState(interests);
  const [sel, setSel] = useState<Record<string, string>>(preset);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');
  const all = new Map(groups.flatMap(g => g.items).map(t => [`${t.type}-${t.id}`, t]));
  const cycle = (k: string, type: string) => {
    const c = sel[k]; const n = { ...sel };
    const order = type === 'tv' ? [undefined, 'watching', 'watch'] : [undefined, 'watch'];
    const nx = order[(order.indexOf(c as any) + 1) % order.length];
    if (nx) n[k] = nx; else delete n[k];
    setSel(n);
  };
  const finish = async (skip = false) => {
    setBusy(true); setErr('');
    try {
      await post('/api/quickstart', { interests: int, picks: skip ? [] : Object.entries(sel).map(([k, list]) => { const t = all.get(k)!; return { id: t.id, type: t.type, title: t.title, poster: t.poster, list }; }) });
      router.replace('/'); router.refresh();
    } catch (e: any) { setErr(e.message); setBusy(false); }
  };
  const n = Object.keys(sel).length;
  return (
    <div style={{ position: 'absolute', inset: 0, display: 'flex', flexDirection: 'column', background: 'var(--bg)', zIndex: 5 }}>
      <div className="scr">
        {step === 0 ? <>
          <header className="hd" style={{ display: 'block' }}><p>Schritt 1 von 2</p><h1>Was interessiert dich?</h1><p>Daraus entstehen später deine Tipps. Du kannst das jederzeit im Profil ändern.</p></header>
          <InterestChips value={int} onChange={setInt} />
        </> : <>
          <header className="hd" style={{ display: 'block' }}><p>Schritt 2 von 2</p><h1>Was schaust du?</h1><p>Einmal tippen: Schaue ich. Zweimal: Merken. Dreimal: abwählen. Alles Weitere findest du über die Suche.</p></header>
          {groups.map(g => g.items.length ? (
            <section className="sec" key={g.title} style={{ marginTop: 16 }}>
              <div className="sh"><h2 style={{ fontSize: 19 }}>{g.title}</h2></div>
              <div className="grid">
                {g.items.map(t => { const k = `${t.type}-${t.id}`; const s = sel[k]; return (
                  <button key={k} className="gp" data-s={s || ''} onClick={() => cycle(k, t.type)}>
                    <span className="pt">{t.poster ? <img src={img(t.poster, 'w185')!} alt="" loading="lazy" /> : <span className="ph">{t.title}</span>}<span className="st">{s === 'watching' ? <ICheck /> : s === 'watch' ? <IPlus /> : null}</span></span>
                    <div className="ct">{t.title}</div>
                    <div className="cs" style={{ fontSize: 12 }}>{s === 'watching' ? 'Schaue ich' : s === 'watch' ? 'Merken' : t.sub}</div>
                  </button>); })}
              </div>
            </section>) : null)}
          {(err || loadError) && <div className="err">{err || loadError}</div>}
          <p className="foot-n">Daten: TMDB. Diese App nutzt die TMDB-API, ist aber nicht von TMDB unterstützt oder zertifiziert.</p>
        </>}
      </div>
      <div className="foot">
        <button className="sm" disabled={busy} onClick={() => finish(true)}>Überspringen</button>
        {step === 0 ? <button className="sm p" onClick={() => setStep(1)}>Weiter</button>
          : <button className="sm p" disabled={busy} onClick={() => finish()}>{busy ? 'Speichert …' : `Fertig${n ? ` (${n})` : ''}`}</button>}
      </div>
    </div>
  );
}
