import Header from '@/components/Header';
import Decide from '@/components/Decide';
import { loadTracked } from '@/lib/data';
import { getTipsCached } from '@/lib/tips';
import { decideOptions } from '@/lib/decide';
import { GENRES, MOODS } from '@/lib/interests';

export const dynamic = 'force-dynamic';

export default async function Entscheiden() {
  let data;
  try { data = await loadTracked(); }
  catch (e: any) { return <><Header title="Kann nicht entscheiden" /><div className="err">{e.message}</div></>; }
  const tips = await getTipsCached(data.settings, data.tracked, 40).catch(() => []);
  const options = decideOptions(data.tracked, tips.slice(0, 25));
  // Deine Stimmungen und Genres zuerst, die übrigen dahinter.
  const order = (all: string[], mine: string[]) => [...all.filter(x => mine.includes(x)), ...all.filter(x => !mine.includes(x))];
  const moods = order(MOODS, data.settings.interests.m).filter(m => options.some(o => o.moods.includes(m)));
  const genres = order(GENRES, data.settings.interests.g).filter(g => options.some(o => o.genres.includes(g)));
  return (
    <>
      <Header title="Was schaue ich?" sub="Sag kurz, worauf du Lust hast" />
      {data.error && <div className="err">{data.error}</div>}
      {options.length ? <Decide options={options} moods={moods} genres={genres} />
        : <p className="note">Noch nichts zur Auswahl. Lege Serien unter „Schaue ich“ ab oder fülle deine Watchlist, dann schlägt die App etwas vor.</p>}
    </>
  );
}
