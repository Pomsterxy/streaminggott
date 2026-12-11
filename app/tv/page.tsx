import Link from 'next/link';
import Header from '@/components/Header';
import TvRow from '@/components/TvRow';
import { loadTracked } from '@/lib/data';
import { schedule, scheduleDays } from '@/lib/tvmaze';
import { rateAirings, prime, TvPick } from '@/lib/tv';
import { sportBetween } from '@/lib/sport';
import { todayDE } from '@/lib/date';

export const dynamic = 'force-dynamic';

const dayIso = (off: number) => new Date(Date.parse(todayDE() + 'T12:00:00Z') + off * 864e5).toISOString().slice(0, 10);
const dayLabel = (off: number) => off === 0 ? 'Heute' : off === 1 ? 'Morgen' : new Date(dayIso(off) + 'T12:00:00Z').toLocaleDateString('de-DE', { weekday: 'short', day: 'numeric', timeZone: 'UTC' });
const SLOTS: [string, (a: TvPick) => boolean][] = [
  ['Tagsüber', a => a.time < '17:00'], ['Vorabend', a => a.time >= '17:00' && a.time < '19:30'],
  ['Zur besten Sendezeit', prime], ['Spät', a => a.time > '23:00'],
];

export default async function Tv({ searchParams }: { searchParams: Promise<{ d?: string; a?: string; s?: string }> }) {
  const sp = await searchParams;
  const missed = sp.d === 'v';
  const off = missed ? 0 : Math.min(6, Math.max(0, Number(sp.d) || 0));
  const all = sp.a === '1', ch = sp.s === 'oeff' || sp.s === 'priv' ? sp.s : '';
  const q = (o: Record<string, string | number | undefined>) => {
    const p = new URLSearchParams();
    const v = { d: missed ? 'v' : off || undefined, a: all ? 1 : undefined, s: ch || undefined, ...o };
    Object.entries(v).forEach(([k, x]) => x !== undefined && x !== '' && x !== 0 && p.set(k, String(x)));
    const s = p.toString();
    return s ? `/tv?${s}` : '/tv';
  };

  let data, err: string | null = null, list: TvPick[] = [];
  try { data = await loadTracked(); }
  catch (e: any) { return <><Header title="TV-Programm" /><div className="err">{e.message}</div></>; }
  try {
    const raw = missed ? (await scheduleDays(-7, 0)).filter(a => Date.parse(a.stamp) + a.runtime * 60000 < Date.now()) : await schedule(dayIso(off));
    list = rateAirings(raw, data.tracked, data.settings)
      .filter(a => !ch || (ch === 'oeff' ? a.publicCh : !a.publicCh))
      .filter(a => missed ? a.score >= 2 : all || a.score > 0);
    if (missed) list = list.sort((a, b) => b.stamp.localeCompare(a.stamp)).filter((a, i, arr) => arr.findIndex(x => x.showId === a.showId) === i).slice(0, 40);
  } catch (e: any) { err = e.message; }
  const sport = missed ? [] : sportBetween(dayIso(off), dayIso(off));

  return (
    <>
      <Header title="TV-Programm" sub={missed ? 'Was du in den letzten 7 Tagen verpasst hast' : dayIso(off) === todayDE() ? 'Heute im Fernsehen' : new Date(dayIso(off) + 'T12:00:00Z').toLocaleDateString('de-DE', { weekday: 'long', day: 'numeric', month: 'long', timeZone: 'UTC' })} />
      <div className="chips">
        <Link href={q({ d: 'v', a: undefined })} className="chip" aria-pressed={missed}>Verpasst?</Link>
        {Array.from({ length: 7 }, (_, i) => <Link key={i} href={q({ d: i || undefined })} className="chip" aria-pressed={!missed && off === i}>{dayLabel(i)}</Link>)}
      </div>
      <div className="row2 tvf">
        {!missed && <nav className="seg" style={{ margin: 0, flex: 1 }}>
          <Link href={q({ a: undefined })} className={!all ? 'on' : ''}>Für dich</Link><Link href={q({ a: 1 })} className={all ? 'on' : ''}>Alles</Link>
        </nav>}
        <nav className="seg" style={{ margin: 0, flex: 1.4 }}>
          <Link href={q({ s: undefined })} className={!ch ? 'on' : ''}>Alle</Link><Link href={q({ s: 'oeff' })} className={ch === 'oeff' ? 'on' : ''}>Öffentlich</Link><Link href={q({ s: 'priv' })} className={ch === 'priv' ? 'on' : ''}>Privat</Link>
        </nav>
      </div>
      {err && <div className="err">{err}</div>}
      {sport.length > 0 && <div className="card" style={{ marginTop: 14 }}><p>🏆 {sport.map(e => `${e.name}${e.tv ? ` (${e.tv})` : ''}`).join(' · ')}</p></div>}
      {missed ? (
        <section className="sec" style={{ marginTop: 12 }}>
          {list.length ? list.map(a => <TvRow key={a.id} a={a} missed showDay />) : !err && <p className="note">Nichts verpasst, was zu dir passt.</p>}
        </section>
      ) : list.length ? SLOTS.map(([name, f]) => {
        const l = list.filter(f);
        return l.length ? <section key={name} className="sec" style={{ marginTop: 16 }}><div className="sh"><h2 style={{ fontSize: 17 }}>{name}</h2></div>{l.map(a => <TvRow key={a.id} a={a} />)}</section> : null;
      }) : !err && <p className="note" style={{ marginTop: 12 }}>{all ? 'Für diesen Tag liegt noch kein Programm vor.' : 'Heute läuft nichts, was zu deinen Interessen passt. Unter „Alles“ siehst du das ganze Programm.'}</p>}
      <p className="foot-n">TV-Programm: <a href="https://www.tvmaze.com/" target="_blank" rel="noopener">TVmaze</a> (CC BY-SA). TVmaze kennt vor allem Serien und Shows, Filme und Nachrichten fehlen teilweise.</p>
    </>
  );
}
