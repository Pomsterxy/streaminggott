'use client';
import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { post } from '@/lib/client';
import { ISearch, IPlus } from './icons';
import type { Channel } from '@/lib/db';

export const Avatar = ({ c, size = 40 }: { c: Channel; size?: number }) =>
  <span className="ava" style={{ width: size, height: size }}>{c.thumb ? <img src={c.thumb} alt="" loading="lazy" referrerPolicy="no-referrer" /> : (c.title || '?').slice(0, 1).toUpperCase()}</span>;

/** Kanäle suchen, hinzufügen und entfernen. */
export default function ChannelManager({ initial }: { initial: Channel[] }) {
  const router = useRouter();
  const [list, setList] = useState(initial);
  const [q, setQ] = useState('');
  const [res, setRes] = useState<Channel[]>([]);
  const [state, setState] = useState<'idle' | 'load' | 'err'>('idle');
  const [err, setErr] = useState('');
  const t = useRef<any>(null);
  useEffect(() => {
    clearTimeout(t.current);
    if (q.trim().length < 2) { setRes([]); setState('idle'); return; }
    t.current = setTimeout(async () => {
      setState('load');
      try {
        const r = await fetch('/api/channels?q=' + encodeURIComponent(q.trim()));
        const j = await r.json();
        if (!r.ok) throw new Error(j.error);
        setRes(j.results); setState('idle');
      } catch (e: any) { setErr(e.message); setState('err'); }
    }, 500);
  }, [q]);
  const save = async (next: Channel[]) => {
    const prev = list;
    setList(next);
    try { await post('/api/settings', { channels: next }); router.refresh(); } catch (e: any) { setList(prev); setErr(e.message); setState('err'); }
  };
  const has = (id: string) => list.some(c => c.id === id);
  return (
    <>
      <label className="srch"><ISearch /><input type="search" placeholder="Name, @Handle oder Kanal-Link" value={q} onChange={e => setQ(e.target.value)} autoComplete="off" aria-label="Kanal suchen" /></label>
      {state === 'err' && <div className="err">{err}</div>}
      {q.trim().length >= 2 && <section style={{ marginTop: 8 }}>
        {res.map(c => (
          <div key={c.id} className="chr">
            <Avatar c={c} />
            <span className="ct">{c.title}</span>
            {has(c.id) ? <span className="cs">Folgst du</span> : <button className="addm" aria-label={`${c.title} hinzufügen`} onClick={() => save([...list, c])}><IPlus /></button>}
          </div>
        ))}
        {state === 'load' && <p className="note">Suche läuft …</p>}
        {state === 'idle' && !res.length && <p className="note">Kein Kanal gefunden. Am sichersten klappt es mit dem @Handle oder dem Link zum Kanal.</p>}
      </section>}
      <section className="sec">
        <div className="sh"><h2>Deine Kanäle</h2><small>{list.length}</small></div>
        {list.length ? list.map(c => (
          <div key={c.id} className="chr">
            <Avatar c={c} />
            <Link href={`/entdecken?t=yt&c=${c.id}`} className="ct">{c.title}</Link>
            <button className="sm" style={{ height: 32, fontSize: 13 }} onClick={() => save(list.filter(x => x.id !== c.id))}>Entfernen</button>
          </div>
        )) : <p className="note">Noch keine Kanäle. Suche oben nach Kanälen, denen du auf YouTube folgst.</p>}
      </section>
      <p className="foot-n">Tipp: Den @Handle eines Kanals findest du in der YouTube-App auf der Kanalseite unter dem Namen. Du kannst auch den Link über „Teilen“ kopieren und hier einfügen.</p>
    </>
  );
}
