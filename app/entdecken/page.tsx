import Link from 'next/link';
import { Suspense } from 'react';
import Header from '@/components/Header';
import { Poster } from '@/components/Poster';
import AddMini from '@/components/AddMini';
import { ISearch } from '@/components/icons';
import { loadTracked } from '@/lib/data';
import { trashRunning, ndrDocs, Running } from '@/lib/discover';
import { mapProviders } from '@/lib/services';
import { rel, dayDiff } from '@/lib/date';
import { getSettings } from '@/lib/db';
import { channelVideos } from '@/lib/ytchannels';
import { getVideos } from '@/lib/youtube';
import { Avatar } from '@/components/ChannelManager';
import { IPlus } from '@/components/icons';

export const dynamic = 'force-dynamic';

const LBL: Record<string, string> = { watching: 'Schaust du', watch: 'Auf der Watchlist', done: 'Fertig geschaut' };
const Skel = ({ rows = 3 }: { rows?: number }) => <div className="skel" aria-busy="true" aria-label="Lädt">{Array.from({ length: rows }, (_, i) => <div key={i} />)}</div>;

export default async function Entdecken({ searchParams }: { searchParams: Promise<{ t?: string; n?: string; c?: string; v?: string }> }) {
  const sp = await searchParams;
  const ndr = sp.t === 'ndr', yt = sp.t === 'yt';
  const n = Math.min(150, Math.max(25, Number(sp.n) || 25));
  return (
    <>
      <Header title="Entdecken" right={<Link href="/suche" className="icb" aria-label="Suche"><ISearch /></Link>} />
      <nav className="seg">
        <Link href="/entdecken" className={!ndr && !yt ? 'on' : ''} replace>Trash-TV</Link>
        <Link href="/entdecken?t=ndr" className={ndr ? 'on' : ''} replace>NDR-Dokus</Link>
        <Link href="/entdecken?t=yt" className={yt ? 'on' : ''} replace>YouTube</Link>
      </nav>
      <section style={{ marginTop: 6 }}>
        {ndr ? <Suspense fallback={<Skel rows={5} />}><Docs n={n} /></Suspense>
          : yt ? <Suspense key={`${sp.c}${sp.v}`} fallback={<Skel rows={5} />}><YouTube c={sp.c} tips={sp.v === 'tipps'} n={n} /></Suspense>
          : <Suspense fallback={<Skel rows={5} />}><Trash /></Suspense>}
      </section>
    </>
  );
}

function when(x: Running) {
  if (x.status === 'läuft') {
    const n = x.next!;
    return `Folge ${n.e}${x.episodes ? ` von ${x.episodes}` : ''} ${dayDiff(n.date) <= 1 ? '' : 'am '}${rel(n.date)}`;
  }
  if (x.status === 'startet') return `Staffel ${x.next!.s} startet ${dayDiff(x.next!.date) <= 1 ? '' : 'am '}${rel(x.next!.date)}`;
  const d = x.last!.date;
  return `Neue Folge ${dayDiff(d) < -6 ? 'am ' : ''}${rel(d)}`;
}

async function Trash() {
  let list: Running[], data;
  try { [list, data] = await Promise.all([trashRunning(), loadTracked()]); }
  catch (e: any) { return <div className="err">{e.message}</div>; }
  const hidden = new Set(data.settings.hidden || []);
  list = list.filter(x => !hidden.has(`tv-${x.id}`));
  if (!list.length) return <p className="note">Gerade läuft keine deutsche Reality-Staffel, die TMDB kennt.</p>;
  return <>{list.map(x => {
    const mine = data.tracked.find(t => t.it.media_type === 'tv' && t.it.tmdb_id === x.id);
    const prov = mapProviders(x.wp, data.settings.services).list;
    const p = prov.find(v => v.own) || prov[0];
    const href = `/titel/tv/${x.id}`;
    const where = [...x.networks.slice(0, 1), p?.name].filter((v, i, arr) => v && arr.indexOf(v) === i).join(' · ');
    return (
      <div key={x.id} className="li cmp">
        <Link href={href} aria-label={x.title}><Poster path={x.poster} title={x.title} /></Link>
        <Link href={href}>
          <div className="ct" style={{ margin: 0 }}>{x.title}</div>
          <div className="cs">{where}{mine ? ` · ${LBL[mine.it.list] || 'In deinen Listen'}` : ''}</div>
          <div className={`nx ${x.status}`}>{when(x)}</div>
        </Link>
        <AddMini type="tv" id={x.id} title={x.title} poster={x.poster} on={!!mine} />
      </div>
    );
  })}</>;
}

const dayHead = (ts: number) => {
  const iso = new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/Berlin' }).format(new Date(ts * 1000));
  const n = dayDiff(iso);
  if (n === 0) return 'Heute';
  if (n === -1) return 'Gestern';
  return new Date(iso + 'T12:00:00Z').toLocaleDateString('de-DE', { weekday: 'long', day: 'numeric', month: 'long', timeZone: 'UTC' });
};

async function Docs({ n }: { n: number }) {
  let docs;
  try { docs = await ndrDocs(); }
  catch (e: any) { return <div className="err">{e.message || 'Die NDR-Dokus konnten gerade nicht geladen werden.'}</div>; }
  if (!docs.length) return <p className="note">Gerade keine neuen NDR-Dokus gefunden.</p>;
  let last = '';
  return (
    <>
      {docs.slice(0, n).map(d => {
        const h = dayHead(d.ts), head = h !== last ? h : null;
        last = h;
        const time = new Date(d.ts * 1000).toLocaleTimeString('de-DE', { hour: '2-digit', minute: '2-digit', timeZone: 'Europe/Berlin' });
        return (
          <div key={d.id}>
            {head && <h3 className="dday">{head}</h3>}
            <a className="doc" href={d.url} target="_blank" rel="noopener noreferrer">
              <span className="still"><img src={`/api/thumb?u=${encodeURIComponent(d.url)}`} alt="" loading="lazy" decoding="async" /><b>{d.min} Min</b></span>
              <div>
                <div className="ct">{d.title}</div>
                <div className="cs">{d.topic} · {time}</div>
              </div>
            </a>
          </div>
        );
      })}
      {docs.length > n && <Link href={`/entdecken?t=ndr&n=${n + 25}`} className="more" replace scroll={false}>Ältere anzeigen</Link>}
      <p className="foot-n">NDR-Sendungen aus der ARD Mediathek, gefunden über <a href="https://mediathekviewweb.de/" target="_blank" rel="noopener">MediathekViewWeb</a>. Gezeigt werden Dokus und Reportagen ab 20 Minuten.</p>
    </>
  );
}

/* ---------- YouTube ---------- */
function ago(iso: string) {
  const m = Math.max(0, Math.round((Date.now() - Date.parse(iso)) / 60000));
  if (m < 60) return `vor ${m} Min.`;
  if (m < 24 * 60) return `vor ${Math.round(m / 60)} Std.`;
  const d = Math.round(m / 1440);
  return d === 1 ? 'gestern' : d < 7 ? `vor ${d} Tagen` : new Date(iso).toLocaleDateString('de-DE', { day: 'numeric', month: 'numeric', timeZone: 'Europe/Berlin' });
}
const views = (v: number | null) => v == null ? '' : v >= 1e6 ? ` · ${(v / 1e6).toLocaleString('de-DE', { maximumFractionDigits: 1 })} Mio. Aufrufe` : v >= 1000 ? ` · ${Math.round(v / 1000)} Tsd. Aufrufe` : '';

function VRow({ id, title, sub }: { id: string; title: string; sub: string }) {
  return (
    <a className="doc" href={`https://www.youtube.com/watch?v=${id}`} target="_blank" rel="noopener noreferrer">
      <span className="still"><img src={`https://i.ytimg.com/vi/${id}/mqdefault.jpg`} alt="" loading="lazy" decoding="async" /></span>
      <div><div className="ct">{title}</div><div className="cs">{sub}</div></div>
    </a>
  );
}

async function YouTube({ c, tips, n }: { c?: string; tips: boolean; n: number }) {
  const settings = await getSettings();
  const chans = settings.channels || [];
  const sub = (
    <div className="chips" style={{ marginTop: 10 }}>
      <Link href="/entdecken?t=yt" className="chip" aria-pressed={!tips} replace>Deine Kanäle</Link>
      <Link href="/entdecken?t=yt&v=tipps" className="chip" aria-pressed={tips} replace>Vorschläge</Link>
    </div>
  );
  if (tips) {
    const data = await loadTracked().catch(() => null);
    const vids = data ? await getVideos(data.settings, data.tracked, 20) : [];
    return <>{sub}<div style={{ marginTop: 6 }}>
      {vids === null ? <div className="card" style={{ marginTop: 10 }}><p>Für Vorschläge braucht die App einen kostenlosen YouTube-Schlüssel. Lege ihn in Vercel als Variable <b>YOUTUBE_API_KEY</b> an. Die Anleitung steht im README. Deine Kanäle funktionieren auch ohne Schlüssel.</p></div>
        : vids.length ? vids.map(v => <VRow key={v.id} id={v.id} title={v.title} sub={`${v.channel} · ${v.reason}`} />) : <p className="note">Gerade keine passenden Videos gefunden.</p>}
    </div></>;
  }
  const bar = (
    <div className="avs">
      <Link href="/entdecken/kanaele" className="av"><span className="ava add"><IPlus /></span><small>Kanäle</small></Link>
      {chans.map(x => (
        <Link key={x.id} href={c === x.id ? '/entdecken?t=yt' : `/entdecken?t=yt&c=${x.id}`} className={`av${c === x.id ? ' on' : ''}`} replace scroll={false}>
          <Avatar c={x} size={48} /><small>{x.title}</small>
        </Link>
      ))}
    </div>
  );
  if (!chans.length) return <>{sub}{bar}<div className="card" style={{ marginTop: 12 }}><p>Füge die Kanäle hinzu, denen du auf YouTube folgst. Hier siehst du dann ihre neuesten Videos, neueste zuerst.</p><Link href="/entdecken/kanaele" className="sm p" style={{ marginTop: 10, display: 'inline-flex' }}>Kanäle hinzufügen</Link></div></>;
  const { videos, failed } = await channelVideos(c ? chans.filter(x => x.id === c) : chans);
  return (
    <>
      {sub}{bar}
      {failed > 0 && <p className="note">{failed === 1 ? 'Ein Kanal konnte' : `${failed} Kanäle konnten`} gerade nicht geladen werden.</p>}
      {videos.length ? videos.slice(0, n).map(v => <VRow key={v.id} id={v.id} title={v.title} sub={`${v.channel} · ${ago(v.published)}${views(v.views)}`} />)
        : <p className="note">Keine neuen Videos.</p>}
      {videos.length > n && <Link href={`/entdecken?t=yt${c ? `&c=${c}` : ''}&n=${n + 25}`} className="more" replace scroll={false}>Ältere anzeigen</Link>}
      <p className="foot-n">Neueste Videos aus den YouTube-Feeds deiner Kanäle, ohne Shorts. Ein Tipp öffnet das Video in der YouTube-App.</p>
    </>
  );
}
