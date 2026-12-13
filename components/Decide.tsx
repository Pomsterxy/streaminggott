'use client';
import Link from 'next/link';
import { useMemo, useState } from 'react';
import type { Option } from '@/lib/decide';
import { img } from '@/lib/img';

const TIMES: [string, string, (o: Option) => boolean][] = [
  ['egal', 'Egal', () => true],
  ['30', 'Bis 30 Min', o => o.runtime <= 35],
  ['60', 'Bis 1 Std', o => o.runtime <= 65],
  ['film', 'Filmabend', o => o.movie || o.runtime >= 80],
];
const cap = (s: string) => s[0].toUpperCase() + s.slice(1);

function pick(list: Option[], skip: Set<string>) {
  const pool = list.filter(o => !skip.has(o.key));
  const from = pool.length ? pool : list;
  let r = Math.random() * from.reduce((a, o) => a + o.weight, 0);
  for (const o of from) { r -= o.weight; if (r <= 0) return o; }
  return from[0] || null;
}

export default function Decide({ options, moods, genres }: { options: Option[]; moods: string[]; genres: string[] }) {
  const [time, setTime] = useState('egal');
  const [mood, setMood] = useState<string | null>(null);
  const [genre, setGenre] = useState<string | null>(null);
  const [shown, setShown] = useState<Set<string>>(new Set());
  const [cur, setCur] = useState<Option | null>(null);

  const match = useMemo(() => options.filter(o =>
    TIMES.find(t => t[0] === time)![2](o) && (!mood || o.moods.includes(mood)) && (!genre || o.genres.includes(genre))), [options, time, mood, genre]);

  const roll = () => {
    const o = pick(match, shown);
    setCur(o);
    if (o) setShown(s => new Set(s.size + 1 >= match.length ? [o.key] : [...s, o.key]));
  };
  const reset = (f: () => void) => { f(); setCur(null); setShown(new Set()); };
  const pic = cur && (img(cur.image, 'w780') || img(cur.poster, 'w500'));

  return (
    <>
      <div className="pg"><div className="lab">Wie viel Zeit hast du?</div>
        <div className="chips wrap">{TIMES.map(([k, l]) => <button key={k} className="chip" aria-pressed={time === k} onClick={() => reset(() => setTime(k))}>{l}</button>)}</div></div>
      <div className="pg"><div className="lab">Worauf hast du Lust?</div>
        <div className="chips wrap">{moods.map(m => <button key={m} className="chip" aria-pressed={mood === m} onClick={() => reset(() => setMood(mood === m ? null : m))}>{cap(m)}</button>)}</div></div>
      <div className="pg"><div className="lab">Genre</div>
        <div className="chips wrap">{genres.map(g => <button key={g} className="chip" aria-pressed={genre === g} onClick={() => reset(() => setGenre(genre === g ? null : g))}>{g}</button>)}</div></div>
      <p className="note" style={{ marginTop: 10 }}>{match.length === 0 ? 'Dazu passt gerade nichts. Lockere einen Filter.' : `${match.length} ${match.length === 1 ? 'Möglichkeit passt' : 'Möglichkeiten passen'}.`}</p>

      {cur ? (
        <section className="sec" style={{ marginTop: 12 }}>
          <div className="pick">
            <div className="art">{pic && <img src={pic} alt="" />}</div>
            <div className="pb">
              <div className="ct" style={{ fontSize: 22, marginTop: 0 }}>{cur.title}</div>
              <div className="cs">{cur.sub} · ca. {cur.runtime} Min</div>
              <p className="why">{cur.reason}{cur.provider ? ` · bei ${cur.provider.name}` : ''}</p>
              <div className="row2" style={{ padding: 0, marginTop: 14 }}>
                <Link href={cur.href} className="sm p">Los geht's</Link>
                <button className="sm" onClick={roll} disabled={match.length < 2}>Was anderes</button>
              </div>
            </div>
          </div>
        </section>
      ) : (
        <section className="sec" style={{ marginTop: 12 }}>
          <div className="row2"><button className="sm p big" onClick={roll} disabled={!match.length}>Entscheide für mich</button></div>
        </section>
      )}
    </>
  );
}
