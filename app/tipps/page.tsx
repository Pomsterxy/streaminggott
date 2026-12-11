import Link from 'next/link';
import Header from '@/components/Header';
import { Poster, SvcTag } from '@/components/Poster';
import TipActions from '@/components/TipActions';
import { VideoRow } from '@/components/Videos';
import { IDice as DiceIcon } from '@/components/icons';
import { loadTracked } from '@/lib/data';
import { getTipsCached } from '@/lib/tips';
import { getVideos } from '@/lib/youtube';

export const dynamic = 'force-dynamic';
const SEG = [['alle', 'Alle'], ['trash', 'Trash-TV'], ['tv', 'Serien'], ['movie', 'Filme']];

export default async function Tipps({ searchParams }: { searchParams: Promise<{ t?: string }> }) {
  const { t = 'alle' } = await searchParams;
  let data;
  try { data = await loadTracked(); }
  catch (e: any) { return <><Header title="Für dich" /><div className="err">{e.message}</div></>; }
  const [tips, videos] = await Promise.all([
    getTipsCached(data.settings, data.tracked, 40).catch(() => []),
    getVideos(data.settings, data.tracked).catch(() => []),
  ]);
  const list = tips.filter(x => t === 'alle' || (t === 'trash' ? x.trash : x.type === t));
  return (
    <>
      <Header title="Für dich" sub="Nach deinen Interessen und Listen" right={<Link href="/profil" className="sm">Interessen</Link>} />
      {data.error && <div className="err">{data.error}</div>}
      <Link href="/entscheiden" className="dec" style={{ marginTop: 4 }}><DiceIcon /><div><b>Kann nicht entscheiden</b><span>Ein Vorschlag für jetzt, passend zu Zeit und Stimmung</span></div></Link>
      <nav className="seg" style={{ marginTop: 18 }}>{SEG.map(([k, l]) => <Link key={k} href={k === 'alle' ? '/tipps' : `/tipps?t=${k}`} className={t === k ? 'on' : ''}>{l}</Link>)}</nav>
      <section className="sec" style={{ marginTop: 10 }}>
        {list.length ? list.map(x => (
          <div key={x.type + x.id} className="li tip">
            <Link href={`/titel/${x.type}/${x.id}`} aria-label={x.title}><Poster path={x.poster} title={x.title} /></Link>
            <div>
              <Link href={`/titel/${x.type}/${x.id}`}>
                <div className="ct" style={{ margin: 0 }}>{x.title}</div>
                <div className="cs">{x.type === 'movie' ? 'Film' : 'Serie'}{x.year ? ` · ${x.year}` : ''}{x.runtime ? ` · ${x.runtime} Min` : ''}</div>
                {x.provider && <SvcTag name={x.provider.name} color={x.provider.color} />}
                <p className="why">{x.reasons.join(' · ')}</p>
              </Link>
              <TipActions type={x.type} id={x.id} title={x.title} poster={x.poster} />
            </div>
          </div>
        )) : <p className="note">Gerade keine Tipps. Wähle im Profil mehr Interessen oder lege Serien in deine Listen, dann lernt die App mit.</p>}
      </section>
      <section className="sec">
        <div className="sh"><h2>YouTube für dich</h2>{videos?.length ? <small>letzte 30 Tage</small> : null}</div>
        {videos === null ? <div className="card"><p>Für YouTube-Tipps braucht die App einen kostenlosen YouTube-Schlüssel. Lege ihn in Vercel als Variable <b>YOUTUBE_API_KEY</b> an. Die Anleitung steht im README.</p></div>
          : videos.length ? <VideoRow videos={videos} /> : <p className="note">Gerade keine passenden Videos gefunden.</p>}
      </section>
      <p className="foot-n">Tipps werden aus deinen Interessen, deinen Listen und TMDB-Daten berechnet. Mit „Nicht für mich“ blendest du einen Titel dauerhaft aus.</p>
    </>
  );
}

