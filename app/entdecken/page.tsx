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

export const dynamic = 'force-dynamic';

const LBL: Record<string, string> = { watching: 'Schaust du', watch: 'Auf der Watchlist', done: 'Fertig geschaut' };
const Skel = ({ rows = 3 }: { rows?: number }) => <div className="skel" aria-busy="true" aria-label="Lädt">{Array.from({ length: rows }, (_, i) => <div key={i} />)}</div>;

export default async function Entdecken({ searchParams }: { searchParams: Promise<{ t?: string; n?: string }> }) {
  const sp = await searchParams;
  const ndr = sp.t === 'ndr';
  return (
    <>
      <Header title="Entdecken" right={<Link href="/suche" className="icb" aria-label="Suche"><ISearch /></Link>} />
      <nav className="seg">
        <Link href="/entdecken" className={!ndr ? 'on' : ''} replace>Trash-TV läuft</Link>
        <Link href="/entdecken?t=ndr" className={ndr ? 'on' : ''} replace>NDR-Dokus</Link>
      </nav>
      <section style={{ marginTop: 6 }}>
        {ndr ? <Suspense fallback={<Skel rows={5} />}><Docs n={Math.min(150, Math.max(25, Number(sp.n) || 25))} /></Suspense>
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
