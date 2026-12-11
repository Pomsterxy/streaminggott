'use client';
import Link from 'next/link';
import { useEffect, useRef, useState } from 'react';
import { ISearch } from './icons';
import { img } from '@/lib/img';

type R = { id: number; type: string; title: string; year: string; poster: string | null; list: string | null };
const LBL: Record<string, string> = { watching: 'Schaue ich', watch: 'Watchlist', done: 'Fertig' };

export default function SearchBox({ initial = '' }: { initial?: string }) {
  const [q, setQ] = useState(initial);
  const [res, setRes] = useState<R[]>([]);
  const [state, setState] = useState<'idle' | 'load' | 'err'>('idle');
  const [err, setErr] = useState('');
  const t = useRef<any>(null);
  useEffect(() => {
    clearTimeout(t.current);
    if (q.trim().length < 2) { setRes([]); setState('idle'); return; }
    t.current = setTimeout(async () => {
      setState('load');
      try {
        const r = await fetch('/api/search?q=' + encodeURIComponent(q.trim()));
        const j = await r.json();
        if (!r.ok) throw new Error(j.error);
        setRes(j.results); setState('idle');
      } catch (e: any) { setErr(e.message); setState('err'); }
    }, 300);
  }, [q]);
  return (
    <>
      <label className="srch"><ISearch /><input type="search" placeholder="Serien, Filme, Shows …" value={q} onChange={e => setQ(e.target.value)} autoComplete="off" aria-label="Suche" autoFocus /></label>
      {state === 'err' && <div className="err">{err}</div>}
      <div style={{ marginTop: 12 }}>
        {res.map(r => (
          <Link key={r.type + r.id} href={`/titel/${r.type}/${r.id}`} className="li">
            <span className="pt">{r.poster ? <img src={img(r.poster, 'w185')!} alt="" loading="lazy" /> : <span className="ph">{r.title}</span>}</span>
            <span><div className="ct" style={{ margin: 0 }}>{r.title}</div><div className="cs">{r.type === 'tv' ? 'Serie' : 'Film'}{r.year ? ` · ${r.year}` : ''}</div></span>
            <span className={`pill ${r.list ? 'on' : ''}`}>{r.list ? LBL[r.list] : '›'}</span>
          </Link>
        ))}
        {state === 'load' && <p className="note">Suche läuft …</p>}
        {state === 'idle' && q.trim().length >= 2 && !res.length && <p className="note">Nichts gefunden.</p>}
        {q.trim().length < 2 && <p className="note">Tippe mindestens zwei Buchstaben. Gesucht wird in der ganzen TMDB-Datenbank.</p>}
      </div>
    </>
  );
}
