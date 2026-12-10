'use client';
import { useRouter } from 'next/navigation';
import { useState, useTransition } from 'react';
import { post } from '@/lib/client';
import { IPlus, ICheck } from './icons';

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
  return (
    <>
      <div className="row2" style={{ marginTop: 14 }}>
        {type === 'tv' && <button className={`sm ${cur === 'watching' ? 'on' : 'p'}`} disabled={pending} onClick={() => set('watching')}>{cur === 'watching' ? <><ICheck />Schaue ich</> : 'Schaue ich'}</button>}
        <button className={`sm ${cur === 'watch' ? 'on' : ''}`} disabled={pending} onClick={() => set('watch')}>{cur === 'watch' ? <><ICheck />Auf der Watchlist</> : <><IPlus />Watchlist</>}</button>
      </div>
      {cur && <div className="row2" style={{ marginTop: 8 }}><button className={`sm ${cur === 'done' ? 'on' : ''}`} disabled={pending} onClick={() => set('done')}>{cur === 'done' ? 'Fertig geschaut' : 'Fertig / pausiert'}</button><button className="sm" disabled={pending} onClick={() => apply(null)}>Aus Listen entfernen</button></div>}
      {err && <p className="note" style={{ color: 'var(--red)' }}>{err}</p>}
    </>
  );
}
