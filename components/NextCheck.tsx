'use client';
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { post } from '@/lib/client';
import { ICheck } from './icons';

export default function NextCheck({ id, season, episode }: { id: number; season: number; episode: number }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  return (
    <button className={`ckw`} disabled={busy} aria-label={`S${season} F${episode} als gesehen markieren`}
      onClick={async () => { setBusy(true); try { await post('/api/seen', { id, season, episode }); } finally { router.refresh(); setTimeout(() => setBusy(false), 600); } }}>
      <span className={`ck ${busy ? 'on' : ''}`}><ICheck /></span><small>F{episode} gesehen</small>
    </button>
  );
}
