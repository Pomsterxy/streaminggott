'use client';
import { useState } from 'react';
import { post } from '@/lib/client';
import { IPlus, ICheck } from './icons';

/** Kleiner runder Knopf: Titel auf die Watchlist legen. */
export default function AddMini({ type, id, title, poster, on = false }: { type: string; id: number; title: string; poster: string | null; on?: boolean }) {
  const [state, setState] = useState<'' | 'busy' | 'on'>(on ? 'on' : '');
  return (
    <button className={`addm${state === 'on' ? ' on' : ''}`} disabled={state !== ''} aria-label={state === 'on' ? `${title} ist in deinen Listen` : `${title} auf die Watchlist`}
      onClick={async () => { setState('busy'); try { await post('/api/list', { type, id, title, poster, list: 'watch' }); setState('on'); } catch { setState(''); } }}>
      {state === 'on' ? <ICheck /> : <IPlus />}
    </button>
  );
}
