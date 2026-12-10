import Link from 'next/link';
import { notFound } from 'next/navigation';
import { Poster } from '@/components/Poster';
import ListButtons from '@/components/ListButtons';
import EpisodeList from '@/components/EpisodeList';
import BackButton from '@/components/BackButton';
import { getTitle, getSeason, titleOf, yearOf, progress } from '@/lib/tmdb';
import { img } from '@/lib/img';
import { getItem, getSeen, getSettings } from '@/lib/db';
import { mapProviders } from '@/lib/services';
import { todayDE, rel } from '@/lib/date';

export const dynamic = 'force-dynamic';

export default async function Titel({ params, searchParams }: { params: Promise<{ type: string; id: string }>; searchParams: Promise<{ s?: string }> }) {
  const { type, id: idStr } = await params;
  const { s } = await searchParams;
  if (type !== 'tv' && type !== 'movie') notFound();
  const id = Number(idStr);
  if (!Number.isInteger(id)) notFound();

  let d: any, item, settings, seen: Set<string>;
  try {
    [d, item, settings, seen] = await Promise.all([getTitle(type, id), getItem(type, id), getSettings(), type === 'tv' ? getSeen(id) : Promise.resolve(new Set<string>())]);
  } catch (e: any) {
    return <><BackButton /><div style={{ height: 70 }} /><div className="err">{e.message}</div></>;
  }
  const title = titleOf(d);
  const prov = mapProviders(d['watch/providers'], settings.services);
  const p = type === 'tv' ? progress(d, seen) : null;
  const seasons = (d.seasons || []).filter((x: any) => x.season_number > 0);
  const cur = type === 'tv' && seasons.length ? (Number(s) && seasons.some((x: any) => x.season_number === Number(s)) ? Number(s) : p?.next?.season || seasons[seasons.length - 1].season_number) : null;
  let eps: any[] = [];
  if (cur) {
    try {
      const sd = await getSeason(id, cur);
      const today = todayDE();
      eps = (sd.episodes || []).map((e: any) => ({ n: e.episode_number, name: e.name, date: e.air_date || null, still: e.still_path || null, runtime: e.runtime || null, seen: seen.has(`${cur}-${e.episode_number}`), aired: !!e.air_date && e.air_date <= today }));
    } catch { /* Staffel ohne Daten */ }
  }
  const sim = ((d.recommendations?.results?.length ? d.recommendations.results : d.similar?.results) || []).slice(0, 12);
  const runtime = type === 'movie' ? d.runtime : d.episode_run_time?.[0];
  const meta = [type === 'tv' ? 'Serie' : 'Film', (d.genres || []).slice(0, 2).map((g: any) => g.name).join(', '), yearOf(d), runtime ? `${runtime} Min` : ''].filter(Boolean).join(' · ');
  const hero = img(d.backdrop_path, 'w1280');

  return (
    <>
      <BackButton />
      <div className="hero" style={{ marginTop: 'calc(-14px - env(safe-area-inset-top, 0px))' }}>{hero && <img src={hero} alt="" />}</div>
      <div className="dh"><Poster path={d.poster_path} title={title} width={96} /><div><h1>{title}</h1><div className="cs">{meta}</div></div></div>
      {d.overview && <p className="desc">{d.overview}</p>}
      {p?.upcoming && <p className="note" style={{ marginTop: 8, color: 'var(--acc2)' }}>Nächste Folge: S{p.upcoming.season_number} F{p.upcoming.episode_number}, {rel(p.upcoming.air_date)}</p>}
      <ListButtons type={type} id={id} title={title} poster={d.poster_path || null} list={item?.list || null} />

      <section className="sec">
        <div className="sh"><h2>Hier zu sehen</h2></div>
        <div className="wh">
          {prov.list.length ? prov.list.map(x => (
            <div key={x.id} className={`wr ${x.own ? '' : 'off'}`}>
              <span className="svc" style={{ color: 'var(--ink)', fontSize: 15 }}><i style={{ background: x.color }} />{x.name}</span>
              <span className={`pill ${x.own ? 'on' : ''}`}>{x.abo ? 'Im Abo' : x.free ? 'Kostenlos' : 'Kein Abo'}</span>
            </div>)) : <p className="note" style={{ padding: 0 }}>Derzeit bei keinem Streamingdienst in Deutschland im Abo oder kostenlos verfügbar (oder noch nicht erfasst).</p>}
        </div>
        {prov.link && <p className="note"><a href={prov.link} style={{ color: 'var(--acc2)' }}>Alle Angebote ansehen</a> · Daten von JustWatch</p>}
      </section>

      {cur && (
        <section className="sec">
          <div className="sh"><h2>Folgen</h2>{settings.spoiler && <small>Spoiler-Schutz an</small>}</div>
          {seasons.length > 1 && <div className="chips" style={{ marginBottom: 8 }}>{seasons.map((x: any) => <Link key={x.season_number} href={`/titel/tv/${id}?s=${x.season_number}`} replace scroll={false} className={`chip ${x.season_number === cur ? 'on' : ''}`}>Staffel {x.season_number}</Link>)}</div>}
          {eps.length ? <EpisodeList key={cur} id={id} season={cur} eps={eps} spoiler={settings.spoiler} tracked={!!item} /> : <p className="note">Für diese Staffel hat TMDB noch keine Folgen erfasst.</p>}
          {!item && eps.length > 0 && <p className="note">Tipp: Mit „Schaue ich“ verfolgst du deinen Fortschritt.</p>}
        </section>
      )}

      {sim.length > 0 && (
        <section className="sec">
          <div className="sh"><h2>Ähnliche Titel</h2></div>
          <div className="car">{sim.map((x: any) => { const t = x.media_type || type; return (
            <Link key={t + x.id} href={`/titel/${t}/${x.id}`} className="pc"><Poster path={x.poster_path} title={titleOf(x)} width={124} /><div className="ct">{titleOf(x)}</div><div className="cs" style={{ fontSize: 12 }}>{yearOf(x)}</div></Link>); })}</div>
        </section>
      )}
      <p className="foot-n">Daten: TMDB · Verfügbarkeit: JustWatch</p>
    </>
  );
}
