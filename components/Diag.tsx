import { q } from '@/lib/db';
import { tmdb } from '@/lib/tmdb';

const ms = async (f: () => Promise<any>) => { const t = performance.now(); try { await f(); return Math.round(performance.now() - t); } catch { return null; } };

/** Ladezeiten-Messung fürs Profil: Wo steht der Server, wie schnell antworten Datenbank und TMDB? */
export default async function Diag() {
  const db1 = await ms(() => q('SELECT 1'));
  const db2 = await ms(() => q('SELECT 1'));
  const tm = await ms(() => tmdb('/configuration', {}, 0));
  const region = process.env.VERCEL_REGION || 'lokal';
  const fmt = (n: number | null) => n == null ? 'Fehler' : `${n} ms`;
  return (
    <div className="set">
      <div className="sr" style={{ gridTemplateColumns: 'minmax(0,1fr) auto' }}><span>Server-Standort</span><span className="cs">{region}</span></div>
      <div className="sr" style={{ gridTemplateColumns: 'minmax(0,1fr) auto' }}><span>Datenbank, erste Abfrage<div className="cs" style={{ fontSize: 13 }}>hoch, wenn die Datenbank gerade geschlafen hat</div></span><span className="cs">{fmt(db1)}</span></div>
      <div className="sr" style={{ gridTemplateColumns: 'minmax(0,1fr) auto' }}><span>Datenbank, wach</span><span className="cs">{fmt(db2)}</span></div>
      <div className="sr" style={{ gridTemplateColumns: 'minmax(0,1fr) auto' }}><span>TMDB</span><span className="cs">{fmt(tm)}</span></div>
    </div>
  );
}
