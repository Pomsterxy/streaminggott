// TV-Programm aus TVmaze (frei, ohne Schlüssel; Daten unter CC BY-SA, Quelle muss genannt werden).
import { todayDE, dayDiff } from './date';

export type Airing = {
  id: number; date: string; time: string; stamp: string; runtime: number;
  channel: string; publicCh: boolean; showId: number; show: string; type: string; genres: string[];
  image: string | null; ep: string; season: number | null; number: number | null; imdb: string | null; tvdb: number | null;
};

// Öffentlich-rechtliche Sender (alles andere gilt als privat).
const PUBLIC = /^(das erste|ard|zdf|zdfneo|zdfinfo|3sat|arte|one|tagesschau24|phoenix|kika|ard-alpha|br|ndr|wdr|swr|mdr|hr|rbb|sr|radio bremen)/i;

function toAiring(x: any): Airing | null {
  const s = x.show;
  const net = s?.network;
  if (!s || !net) return null;
  return {
    id: x.id, date: x.airdate, time: x.airtime || '', stamp: x.airstamp || '', runtime: x.runtime || s.runtime || s.averageRuntime || 30,
    channel: net.name, publicCh: PUBLIC.test(net.name), showId: s.id, show: s.name, type: s.type || '', genres: s.genres || [],
    image: s.image?.medium || null, ep: x.name || '', season: x.season ?? null, number: x.number ?? null,
    imdb: s.externals?.imdb || null, tvdb: s.externals?.thetvdb || null,
  };
}

/** Programm eines Tages in Deutschland, nach Uhrzeit sortiert. */
export async function schedule(date: string): Promise<Airing[]> {
  let raw: any[];
  if (process.env.TMDB_MOCK === '1') raw = (await import('./mock')).mockSchedule(date);
  else {
    const past = dayDiff(date) < 0;
    const r = await fetch(`https://api.tvmaze.com/schedule?country=DE&date=${date}`, { next: { revalidate: past ? 86400 : 3 * 3600 } });
    if (!r.ok) throw new Error(`TV-Programm nicht erreichbar (TVmaze ${r.status}).`);
    raw = await r.json();
  }
  return raw.map(toAiring).filter((a): a is Airing => !!a).sort((a, b) => a.stamp.localeCompare(b.stamp) || a.channel.localeCompare(b.channel));
}

/** Mehrere Tage ab heute (offset 0) bzw. zurück (negativ). Fehler einzelner Tage werden übergangen. */
export async function scheduleDays(from: number, to: number): Promise<Airing[]> {
  const base = Date.parse(todayDE() + 'T12:00:00Z');
  const days = Array.from({ length: to - from + 1 }, (_, i) => new Date(base + (from + i) * 864e5).toISOString().slice(0, 10));
  const res = await Promise.all(days.map(d => schedule(d).catch(() => [] as Airing[])));
  return res.flat();
}
