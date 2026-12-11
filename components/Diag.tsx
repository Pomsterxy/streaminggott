import { q } from '@/lib/db';
import { tmdb } from '@/lib/tmdb';
import { loadTracked } from '@/lib/data';

// Neon-Adressen enthalten die Region, z. B. ep-xyz.eu-central-1.aws.neon.tech
const dbRegion = () => { const m = (process.env.DATABASE_URL || process.env.POSTGRES_URL || '').match(/\.([a-z]{2}-[a-z]+-\d)\.aws/); return m ? m[1] : 'unbekannt'; };
const NAMES: Record<string, string> = { fra1: 'Frankfurt', iad1: 'Washington (USA)', cdg1: 'Paris', lhr1: 'London', arn1: 'Stockholm', dub1: 'Dublin', 'eu-central-1': 'Frankfurt', 'us-east-1': 'Virginia (USA)', 'us-east-2': 'Ohio (USA)', 'us-west-2': 'Oregon (USA)', 'eu-west-2': 'London', 'ap-southeast-1': 'Singapur' };
const where = (r: string) => NAMES[r] ? `${NAMES[r]} (${r})` : r;

const ms = async (f: () => Promise<any>) => { const t = performance.now(); try { await f(); return Math.round(performance.now() - t); } catch { return null; } };

/** Ladezeiten-Messung fürs Profil: Wo steht der Server, wie schnell antworten Datenbank und TMDB? */
export default async function Diag() {
  const db1 = await ms(() => q('SELECT 1'));
  const db2 = await ms(() => q('SELECT 1'));
  const tm = await ms(() => tmdb('/configuration', {}, 0));
  const lists = await ms(() => loadTracked());
  const region = process.env.VERCEL_REGION || 'lokal';
  const fmt = (n: number | null) => n == null ? 'Fehler' : `${n} ms`;
  return (
    <div className="set">
      <div className="sr" style={{ gridTemplateColumns: 'minmax(0,1fr) auto' }}><span>Server-Standort</span><span className="cs">{where(region)}</span></div>
      <div className="sr" style={{ gridTemplateColumns: 'minmax(0,1fr) auto' }}><span>Datenbank-Standort</span><span className="cs">{where(dbRegion())}</span></div>
      <div className="sr" style={{ gridTemplateColumns: 'minmax(0,1fr) auto' }}><span>Datenbank, erste Abfrage<div className="cs" style={{ fontSize: 13 }}>hoch, wenn die Datenbank gerade geschlafen hat</div></span><span className="cs">{fmt(db1)}</span></div>
      <div className="sr" style={{ gridTemplateColumns: 'minmax(0,1fr) auto' }}><span>Datenbank, wach</span><span className="cs">{fmt(db2)}</span></div>
      <div className="sr" style={{ gridTemplateColumns: 'minmax(0,1fr) auto' }}><span>TMDB</span><span className="cs">{fmt(tm)}</span></div>
      <div className="sr" style={{ gridTemplateColumns: 'minmax(0,1fr) auto' }}><span>Deine Listen laden<div className="cs" style={{ fontSize: 13 }}>alle Titel mit Folgen und Anbietern</div></span><span className="cs">{fmt(lists)}</span></div>
    </div>
  );
}
