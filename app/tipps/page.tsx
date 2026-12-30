import Link from 'next/link';
import DiscoverHead from '@/components/DiscoverHead';
import { Poster, SvcTag } from '@/components/Poster';
import TipActions from '@/components/TipActions';
import { IDice as DiceIcon } from '@/components/icons';
import { loadTracked } from '@/lib/data';
import { getTipsCached } from '@/lib/tips';
import { computeTaste, type Taste } from '@/lib/taste';
import { seenRecently } from '@/lib/db';

export const dynamic = 'force-dynamic';
const SEG = [['alle', 'Alle'], ['tv', 'Serien'], ['doku', 'Dokus'], ['movie', 'Filme'], ['trash', 'Trash-TV']];

/** Kurzfassung deines Sehverhaltens, damit die Tipps nachvollziehbar sind. */
function TasteCard({ taste }: { taste: Taste }) {
  if (taste.basis < 2) return <div className="card" style={{ marginTop: 12 }}><h3>Dein Sehverhalten</h3><p>Lege Serien und Dokus in „Schaue ich“ und hake Folgen ab. Je mehr du schaust, desto genauer werden die Tipps.</p></div>;
  const k = taste.kinds;
  const mix = ([['serie', 'Serien'], ['doku', 'Dokus'], ['film', 'Filme']] as const).filter(([x]) => k[x] > 0).map(([x, l]) => `${k[x]} % ${l}`).join(' · ');
  return (
    <div className="card" style={{ marginTop: 12 }}>
      <h3>Dein Sehverhalten</h3>
      <p>{taste.top.length ? <>Du schaust vor allem {taste.top.map((t, i) => <span key={t.name}>{i ? (i === taste.top.length - 1 ? ' und ' : ', ') : ''}<b>{t.name}</b> ({t.pct} %)</span>)}. </> : null}
        {mix}.{taste.recentEps > 0 ? ` In den letzten 30 Tagen hast du ${taste.recentEps} ${taste.recentEps === 1 ? 'Folge' : 'Folgen'} abgehakt.` : ''}</p>
    </div>
  );
}

export default async function Tipps({ searchParams }: { searchParams: Promise<{ t?: string }> }) {
  const { t = 'alle' } = await searchParams;
  let data;
  try { data = await loadTracked(); }
  catch (e: any) { return <><DiscoverHead active="tipps" /><div className="err">{e.message}</div></>; }
  const [tips, recent] = await Promise.all([getTipsCached(data.settings, data.tracked, 40).catch(() => []), seenRecently(30).catch(() => new Map<number, number>())]);
  const taste = computeTaste(data.tracked, recent);
  const list = tips.filter(x => t === 'alle' || (t === 'trash' ? x.trash : t === 'doku' ? x.doc : !x.doc && x.type === t));
  const seg = SEG.filter(([k]) => k !== 'trash' || data.settings.trashFocus || t === 'trash');
  return (
    <>
      <DiscoverHead active="tipps" />
      {data.error && <div className="err">{data.error}</div>}
      <div className="chips" style={{ marginTop: 12 }}>
        {seg.map(([k, l]) => <Link key={k} href={k === 'alle' ? '/tipps' : `/tipps?t=${k}`} className="chip" aria-pressed={t === k} replace>{l}</Link>)}
        <Link href="/entscheiden" className="chip"><DiceIcon />&nbsp;Entscheiden</Link>
        <Link href="/profil" className="chip">Interessen ›</Link>
      </div>
      {t === 'alle' && <TasteCard taste={taste} />}
      <section className="sec" style={{ marginTop: 10 }}>
        {list.length ? list.map(x => (
          <div key={x.type + x.id} className="li tip">
            <Link href={`/titel/${x.type}/${x.id}`} aria-label={x.title}><Poster path={x.poster} title={x.title} /></Link>
            <div>
              <Link href={`/titel/${x.type}/${x.id}`}>
                <div className="ct" style={{ margin: 0 }}>{x.title}</div>
                <div className="cs">{x.doc ? (x.type === 'movie' ? 'Doku-Film' : 'Doku-Serie') : x.type === 'movie' ? 'Film' : 'Serie'}{x.year ? ` · ${x.year}` : ''}{x.runtime ? ` · ${x.runtime} Min` : ''}</div>
                {x.provider && <SvcTag name={x.provider.name} color={x.provider.color} />}
                {x.reasons[0] && <p className="why">{x.reasons[0]}</p>}
              </Link>
              <TipActions type={x.type} id={x.id} title={x.title} poster={x.poster} />
            </div>
          </div>
        )) : <p className="note">Gerade keine Tipps. Wähle im Profil mehr Interessen oder lege Serien in deine Listen, dann lernt die App mit.</p>}
      </section>
      <p className="foot-n">Tipps werden aus dem berechnet, was du schaust und abhakst, dazu aus deinen Interessen und TMDB-Daten. Mit „Nicht für mich“ blendest du einen Titel dauerhaft aus.</p>
    </>
  );
}

