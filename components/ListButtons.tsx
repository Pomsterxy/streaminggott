'use client';
import { useRouter } from 'next/navigation';
import { useState, useTransition } from 'react';
import { post } from '@/lib/client';
import { ICheck } from './icons';

export default function ListButtons({ type, id, title, poster, list }: { type: string; id: number; title: string; poster: string | null; list: string | null }) {
  const router = useRouter();
  const [cur, setCur] = useState(list);
  const [pending, start] = useTransition();
  const [err, setErr] = useState('');
  const set = (l: string | null) => apply(cur === l ? null : l);
  const apply = (next: string | null) => {
    const prev = cur;
    setCur(next); setErr('');
    start(async () => { try { await post('/api/list', { type, id, title, poster, list: next }); router.refresh(); } catch (e: any) { setErr(e.message); setCur(prev); } });
  };
  // Ein Status-Umschalter statt vier Knöpfen; erneutes Tippen auf den aktiven Status hebt ihn auf.
  const opts: [string, string][] = type === 'tv' ? [['watching', 'Schaue ich'], ['watch', 'Watchlist'], ['done', 'Fertig']] : [['watch', 'Watchlist'], ['done', 'Gesehen']];
  return (
    <>
      <nav className="seg stat" aria-label="Status" style={{ marginTop: 14 }}>
        {opts.map(([k, l]) => <button key={k} className={cur === k ? 'on' : ''} disabled={pending} aria-pressed={cur === k} onClick={() => set(k)}>{cur === k && <ICheck />}{l}</button>)}
      </nav>
      {cur ? <button className="lnk" disabled={pending} onClick={() => apply(null)}>Aus deinen Listen entfernen</button>
        : <p className="note" style={{ marginTop: 6 }}>Noch in keiner Liste. Tippe auf einen Status.</p>}
      {err && <p className="note" style={{ color: 'var(--red)' }}>{err}</p>}
    </>
  );
}
