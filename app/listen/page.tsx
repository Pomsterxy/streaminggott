import Link from 'next/link';
import Header from '@/components/Header';
import { Poster, SvcTag } from '@/components/Poster';
import NextCheck from '@/components/NextCheck';
import { IPlus } from '@/components/icons';
import { loadTracked, mainProvider, Tracked } from '@/lib/data';
import { rel, dayNum, dayDiff } from '@/lib/date';
import { kindOf, KIND_LABEL, type Kind } from '@/lib/taste';

const kindT = (t: Tracked): Kind => kindOf(t.it.media_type, (t.d?.genres || []).map((g: any) => g.id));
const KINDS: [string, string][] = [['alle', 'Alle'], ['serie', 'Serien'], ['doku', 'Dokus'], ['film', 'Filme']];

export const dynamic = 'force-dynamic';
const SEG = [['watching', 'Schaue ich'], ['watch', 'Watchlist'], ['neu', 'Neu'], ['done', 'Fertig']];

function Row({ t }: { t: Tracked }) {
  const p = t.p, pr = mainProvider(t), href = `/titel/${t.it.media_type}/${t.it.tmdb_id}${p?.next ? `?s=${p.next.season}` : ''}`;
  const pct = p && p.total ? Math.round(p.seen / p.total * 100) : 0;
  return (
    <div className="li">
      <Link href={href} aria-label={t.it.title}><Poster path={t.it.poster} title={t.it.title} /></Link>
      <Link href={href}>
        <div className="ct" style={{ margin: 0 }}>{t.it.title}</div>
        <div className="cs">{!t.d ? 'Daten nicht geladen' : t.it.media_type === 'movie' ? `${kindT(t) === 'doku' ? 'Doku-Film' : 'Film'}${t.d.runtime ? ` · ${t.d.runtime} Min` : ''}` : p?.next ? `Weiter: S${p.next.season} F${p.next.episode}${p.unseen > 1 ? ` · ${p.unseen} ungesehen` : ''}` : p?.upcoming ? `Nächste Folge ${rel(p.upcoming.air_date)}` : 'Alles gesehen'}</div>
        {pr && <SvcTag name={pr.name} color={pr.color} />}
        {t.it.list === 'watch' && t.it.avail_since && <span className="lbl" style={{ marginLeft: 8 }}>Neu verfügbar</span>}
        {p && p.total > 0 && t.it.list === 'watching' && <div className="bar"><b style={{ width: `${pct}%` }} /></div>}
      </Link>
      {t.it.list === 'watching' && p?.next ? <NextCheck id={t.it.tmdb_id} season={p.next.season} episode={p.next.episode} /> : <span />}
    </div>
  );
}

export default async function Listen({ searchParams }: { searchParams: Promise<{ l?: string; k?: string }> }) {
  const { l = 'watching', k = 'alle' } = await searchParams;
  let data;
  try { data = await loadTracked(); } catch (e: any) { return <><Header title="Listen" /><div className="err">{e.message}</div></>; }
  const { tracked, error } = data;
  let body: React.ReactNode;
  if (l === 'neu') {
    const neu = tracked.filter(t => t.it.list !== 'done' && t.p?.lastAir && dayDiff(t.p.lastAir) >= -7 && t.p.unseen > 0)
      .sort((a, b) => b.p!.lastAir!.localeCompare(a.p!.lastAir!));
    body = neu.length ? <div className="dl">{neu.map(t => (
      <Link key={t.it.tmdb_id} href={`/titel/tv/${t.it.tmdb_id}`} className="day">
        <div className="dn">{dayNum(t.p!.lastAir!)}<small>{rel(t.p!.lastAir!)}</small></div>
        <div><div className="ct" style={{ margin: 0 }}>{t.it.title}</div><div className="cs">S{t.d.last_episode_to_air.season_number} · F{t.d.last_episode_to_air.episode_number}{mainProvider(t) ? ` · ${mainProvider(t)!.name}` : ''}</div></div>
      </Link>))}</div> : <p className="note">In den letzten 7 Tagen ist bei deinen Titeln nichts Neues erschienen.</p>;
  } else {
    const inList = tracked.filter(t => t.it.list === l);
    const L = inList.filter(t => k === 'alle' || kindT(t) === k);
    if (l === 'watching') L.sort((a, b) => Number((b.p?.unseen || 0) > 0) - Number((a.p?.unseen || 0) > 0) || (b.p?.lastAir || '').localeCompare(a.p?.lastAir || ''));
    // Übersicht: Art-Filter mit Anzahl, damit Serien und Dokus getrennt überblickbar sind.
    const count = (x: string) => x === 'alle' ? inList.length : inList.filter(t => kindT(t) === x).length;
    const chips = inList.length > 0 && (
      <div className="chips" style={{ marginBottom: 10 }}>
        {KINDS.filter(([x]) => x === 'alle' || count(x) > 0 || x === k).map(([x, lab]) => (
          <Link key={x} href={`/listen?l=${l}${x === 'alle' ? '' : `&k=${x}`}`} className="chip" aria-pressed={k === x} replace>{lab} {count(x)}</Link>))}
      </div>);
    body = <>{chips}{L.length ? L.map(t => <Row key={t.it.media_type + t.it.tmdb_id} t={t} />) : <p className="note">{inList.length ? `Keine ${KIND_LABEL[k as Kind] || 'Titel'} in dieser Liste.` : 'Noch leer.'} <Link href="/suche" className="tag">Titel hinzufügen ›</Link></p>}</>;
  }
  return (
    <>
      <Header title="Listen" right={<Link href="/suche" className="icb" aria-label="Titel hinzufügen"><IPlus /></Link>} />
      <nav className="seg" aria-label="Liste">{SEG.map(([key, lab]) => <Link key={key} href={`/listen?l=${key}${k !== 'alle' && key !== 'neu' ? `&k=${k}` : ''}`} className={l === key ? 'on' : ''} replace>{lab}</Link>)}</nav>
      {error && <div className="err">{error}</div>}
      <div style={{ marginTop: 14 }}>{body}</div>
    </>
  );
}
