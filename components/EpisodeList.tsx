'use client';
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { post } from '@/lib/client';
import { img } from '@/lib/img';
import { ICheck } from './icons';

type Ep = { n: number; name: string; date: string | null; still: string | null; runtime: number | null; seen: boolean; aired: boolean };
const fmt = (d: string | null) => d ? new Date(d + 'T12:00:00').toLocaleDateString('de-DE', { weekday: 'short', day: 'numeric', month: 'numeric', year: '2-digit' }) : 'Termin offen';

export default function EpisodeList({ id, season, eps, spoiler, tracked }: { id: number; season: number; eps: Ep[]; spoiler: boolean; tracked: boolean }) {
  const router = useRouter();
  const [seen, setSeen] = useState<Record<number, boolean>>(Object.fromEntries(eps.map(e => [e.n, e.seen])));
  const [shown, setShown] = useState<Set<number>>(new Set());
  const [busy, setBusy] = useState<number | null>(null);
  // Nach dem Abhaken einer späteren Folge: Frage, ob die Folgen davor auch gesehen sind.
  const [ask, setAsk] = useState<{ n: number; k: number } | null>(null);
  const toggle = async (n: number) => {
    const v = !seen[n]; setSeen({ ...seen, [n]: v }); setBusy(n); setAsk(null);
    const before = eps.filter(e => e.n < n && e.aired && !seen[e.n]).length;
    try {
      await post('/api/seen', { id, season, episode: n, seen: v });
      if (v && tracked && before > 0) setAsk({ n, k: before });
      router.refresh();
    } catch { setSeen(s => ({ ...s, [n]: !v })); } finally { setBusy(null); }
  };
  const upTo = async (n: number) => {
    const next = { ...seen }; eps.forEach(e => { if (e.n <= n) next[e.n] = true; }); setSeen(next); setBusy(n); setAsk(null);
    try { await post('/api/seen', { id, season, episode: n, upTo: true }); router.refresh(); } finally { setBusy(null); }
  };
  const firstUnseen = eps.find(e => e.aired && !seen[e.n])?.n;
  return (
    <div>
      {eps.map(e => {
        const sp = spoiler && e.aired && !seen[e.n] && !shown.has(e.n) && e.n !== firstUnseen;
        const src = img(e.still, 'w300');
        return (
          <div className="ep" key={e.n}>
            <button className={`art ${sp ? 'sp' : ''}`} onClick={() => setShown(new Set(shown).add(e.n))} aria-label={sp ? 'Bild aufdecken' : `Folge ${e.n}`}>
              {src ? <img src={src} alt="" loading="lazy" /> : <span style={{ position: 'absolute', inset: 0, display: 'grid', placeItems: 'center', fontSize: 13, color: 'var(--mut)' }}>{e.aired ? `Folge ${e.n}` : fmt(e.date)}</span>}
            </button>
            <div>
              <div className={`t ${sp ? 'sp' : ''}`}>{e.n}. {e.name || `Folge ${e.n}`}</div>
              <div className="cs" style={{ fontSize: 13 }}>{e.aired ? fmt(e.date) : `Erscheint ${fmt(e.date)}`}{e.runtime ? ` · ${e.runtime} Min` : ''}</div>
              {ask?.n === e.n && <div className="ask">Die {ask.k === 1 ? 'Folge' : `${ask.k} Folgen`} davor auch gesehen?
                <span><button onClick={() => upTo(e.n)} disabled={busy !== null}>Ja</button><button onClick={() => setAsk(null)}>Nein</button></span></div>}
            </div>
            {e.aired ? <button className={`ck ${seen[e.n] ? 'on' : ''}`} onClick={() => toggle(e.n)} disabled={busy !== null} aria-label={`Folge ${e.n} ${seen[e.n] ? 'nicht gesehen' : 'gesehen'}`}><ICheck /></button> : <span />}
          </div>
        );
      })}
    </div>
  );
}
