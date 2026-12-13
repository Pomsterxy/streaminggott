import Link from 'next/link';
import DiscoverHead from '@/components/DiscoverHead';
import { Poster, SvcTag } from '@/components/Poster';
import TipActions from '@/components/TipActions';
import { IDice as DiceIcon } from '@/components/icons';
import { loadTracked } from '@/lib/data';
import { getTipsCached } from '@/lib/tips';

export const dynamic = 'force-dynamic';
const SEG = [['alle', 'Alle'], ['trash', 'Trash-TV'], ['tv', 'Serien'], ['movie', 'Filme']];

export default async function Tipps({ searchParams }: { searchParams: Promise<{ t?: string }> }) {
  const { t = 'alle' } = await searchParams;
  let data;
  try { data = await loadTracked(); }
  catch (e: any) { return <><DiscoverHead active="tipps" /><div className="err">{e.message}</div></>; }
  const tips = await getTipsCached(data.settings, data.tracked, 40).catch(() => []);
  const list = tips.filter(x => t === 'alle' || (t === 'trash' ? x.trash : x.type === t));
  return (
    <>
      <DiscoverHead active="tipps" />
      {data.error && <div className="err">{data.error}</div>}
      <div className="chips" style={{ marginTop: 12 }}>
        {SEG.map(([k, l]) => <Link key={k} href={k === 'alle' ? '/tipps' : `/tipps?t=${k}`} className="chip" aria-pressed={t === k} replace>{l}</Link>)}
        <Link href="/entscheiden" className="chip"><DiceIcon />&nbsp;Entscheiden</Link>
        <Link href="/profil" className="chip">Interessen ›</Link>
      </div>
      <section className="sec" style={{ marginTop: 10 }}>
        {list.length ? list.map(x => (
          <div key={x.type + x.id} className="li tip">
            <Link href={`/titel/${x.type}/${x.id}`} aria-label={x.title}><Poster path={x.poster} title={x.title} /></Link>
            <div>
              <Link href={`/titel/${x.type}/${x.id}`}>
                <div className="ct" style={{ margin: 0 }}>{x.title}</div>
                <div className="cs">{x.type === 'movie' ? 'Film' : 'Serie'}{x.year ? ` · ${x.year}` : ''}{x.runtime ? ` · ${x.runtime} Min` : ''}</div>
                {x.provider && <SvcTag name={x.provider.name} color={x.provider.color} />}
                {x.reasons[0] && <p className="why">{x.reasons[0]}</p>}
              </Link>
              <TipActions type={x.type} id={x.id} title={x.title} poster={x.poster} />
            </div>
          </div>
        )) : <p className="note">Gerade keine Tipps. Wähle im Profil mehr Interessen oder lege Serien in deine Listen, dann lernt die App mit.</p>}
      </section>
      <p className="foot-n">Tipps werden aus deinen Interessen, deinen Listen und TMDB-Daten berechnet. Mit „Nicht für mich“ blendest du einen Titel dauerhaft aus.</p>
    </>
  );
}

