'use client';
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { post } from '@/lib/client';
import { IPlus, ICheck } from './icons';

/** „+ Watchlist“ und „Nicht interessiert“ direkt am Tipp. */
export default function TipActions({ type, id, title, poster }: { type: string; id: number; title: string; poster: string | null }) {
  const router = useRouter();
  const [state, setState] = useState<'' | 'added' | 'hidden' | 'busy'>('');
  const run = async (what: 'added' | 'hidden') => {
    setState('busy');
    try {
      if (what === 'added') await post('/api/list', { type, id, title, poster, list: 'watch' });
      else await post('/api/hide', { type, id });
      setState(what);
      setTimeout(() => router.refresh(), 700);
    } catch { setState(''); }
  };
  if (state === 'added') return <span className="tag">Auf der Watchlist ✓</span>;
  if (state === 'hidden') return <span className="cs">Ausgeblendet</span>;
  return (
    <div className="ta">
      <button className="sm" disabled={state === 'busy'} onClick={() => run('added')}><IPlus />Watchlist</button>
      <button className="sm" disabled={state === 'busy'} onClick={() => run('hidden')} aria-label={`${title}: nicht interessiert`}>Nicht für mich</button>
    </div>
  );
}

export function ResetHidden({ count }: { count: number }) {
  const router = useRouter();
  const [done, setDone] = useState(false);
  if (!count) return null;
  return <button className="sr" style={{ gridTemplateColumns: 'minmax(0,1fr) auto' }} disabled={done}
    onClick={async () => { await post('/api/settings', { hidden: [] }); setDone(true); router.refresh(); }}>
    <span>{done ? 'Ausgeblendete Tipps sind wieder da' : `Ausgeblendete Tipps zurückholen (${count})`}</span><span className="cs">{done ? <ICheck /> : '›'}</span>
  </button>;
}
