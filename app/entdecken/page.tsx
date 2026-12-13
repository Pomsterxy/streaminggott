import Link from 'next/link';
import { Suspense } from 'react';
import Header from '@/components/Header';
import { Poster, SvcTag } from '@/components/Poster';
import TipActions from '@/components/TipActions';
import { ISearch } from '@/components/icons';
import { loadTracked } from '@/lib/data';
import { trashRunning, ndrDocs, Running } from '@/lib/discover';
import { mapProviders } from '@/lib/services';
import { rel, dayDiff } from '@/lib/date';

export const dynamic = 'force-dynamic';

const LBL: Record<string, string> = { watching: 'Schaust du', watch: 'Auf der Watchlist', done: 'Fertig geschaut' };
const Skel = ({ rows = 3 }: { rows?: number }) => <div className="skel" aria-busy="true" aria-label="Lädt">{Array.from({ length: rows }, (_, i) => <div key={i} />)}</div>;

export default function Entdecken() {
  return (
    <>
      <Header title="Entdecken" />
      <Link href="/suche" className="srch" aria-label="Suche öffnen"><ISearch /><span className="srch-ph">Serien, Filme, Shows …</span></Link>
      <div className="chips" style={{ marginTop: 12 }}>
        <a href="#trash" className="chip">Trash-TV läuft gerade</a>
        <a href="#ndr" className="chip">NDR-Dokus</a>
      </div>
      <section className="sec" id="trash">
        <div className="sh"><h2>Trash-TV läuft gerade</h2></div>
        <Suspense fallback={<Skel />}><Trash /></Suspense>
      </section>
      <section className="sec" id="ndr">
        <div className="sh"><h2>NDR-Dokus</h2><small>neueste zuerst</small></div>
        <Suspense fallback={<Skel rows={4} />}><Docs /></Suspense>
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
    return (
      <div key={x.id} className="li tip">
        <Link href={href} aria-label={x.title}><Poster path={x.poster} title={x.title} /></Link>
        <div>
          <Link href={href}>
            <div className="ct" style={{ margin: 0 }}>{x.title}</div>
            <div className="cs">{[x.season ? `Staffel ${x.season}` : '', ...x.networks.slice(0, 2)].filter(Boolean).join(' · ')}</div>
            {p && <SvcTag name={p.name} color={p.color} />}
            <p className="why">{x.status === 'neu' ? '' : x.status === 'läuft' ? '▶︎ ' : '★ '}{when(x)}</p>
          </Link>
          {mine ? <Link href={href} className="tag">{LBL[mine.it.list] || 'In deinen Listen'} ✓</Link> : <TipActions type="tv" id={x.id} title={x.title} poster={x.poster} />}
        </div>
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

async function Docs() {
  let docs;
  try { docs = await ndrDocs(); }
  catch (e: any) { return <div className="err">{e.message || 'Die NDR-Dokus konnten gerade nicht geladen werden.'}</div>; }
  if (!docs.length) return <p className="note">Gerade keine neuen NDR-Dokus gefunden.</p>;
  let last = '';
  return (
    <>
      {docs.map(d => {
        const h = dayHead(d.ts), head = h !== last ? h : null;
        last = h;
        const time = new Date(d.ts * 1000).toLocaleTimeString('de-DE', { hour: '2-digit', minute: '2-digit', timeZone: 'Europe/Berlin' });
        return (
          <div key={d.id}>
            {head && <h3 className="dday">{head}</h3>}
            <a className="doc" href={d.url} target="_blank" rel="noopener noreferrer">
              <span className="still"><img src={`/api/thumb?u=${encodeURIComponent(d.url)}`} alt="" loading="lazy" decoding="async" /><b>{d.min} Min</b></span>
              <div>
                <div className="cs">{d.topic}</div>
                <div className="ct" style={{ margin: 0 }}>{d.title}</div>
                {d.desc && <p>{d.desc}</p>}
                <div className="tag">{time} Uhr · ARD Mediathek ›</div>
              </div>
            </a>
          </div>
        );
      })}
      <p className="foot-n">NDR-Sendungen aus der ARD Mediathek, gefunden über <a href="https://mediathekviewweb.de/" target="_blank" rel="noopener">MediathekViewWeb</a>. Gezeigt werden Dokus und Reportagen ab 20 Minuten.</p>
    </>
  );
}
