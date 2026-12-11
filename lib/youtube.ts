// YouTube-Videos zu deinen Shows und Themen (YouTube Data API v3, Schlüssel YOUTUBE_API_KEY).
import type { Settings } from './db';
import type { Tracked } from './data';
import { todayDE } from './date';

export type Video = { id: string; title: string; channel: string; thumb: string; date: string; reason: string };

const TOPIC_Q: Record<string, string> = {
  'Dating-Shows': 'Dating Show Trash TV', 'Promi-Shows': 'Promi Trash TV', 'Reality-Wettkämpfe': 'Reality Show Trash TV',
  'Doku-Soaps': 'Doku Soap ganze Folge', Auswanderer: 'Auswanderer Doku', Weltraum: 'Weltraum Doku', Wissenschaft: 'Wissenschaft erklärt',
  Geschichte: 'Geschichte Doku', Natur: 'Natur Doku', Technik: 'Technik Doku', Reisen: 'Reise Doku', Familie: 'Familie Doku',
  'True Crime': 'True Crime deutsch', Kochen: 'Kochen Rezept',
};

const unescape = (s: string) => s.replace(/&amp;/g, '&').replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&lt;/g, '<').replace(/&gt;/g, '>');

export const hasYouTube = () => !!(process.env.YOUTUBE_API_KEY || '').trim();

/** null = kein Schlüssel hinterlegt. Sucht Videos der letzten 30 Tage, gemischt über alle Suchanfragen. */
export async function getVideos(settings: Settings, tracked: Tracked[], max = 12): Promise<Video[] | null> {
  const key = (process.env.YOUTUBE_API_KEY || '').trim();
  if (!key) return null;
  // Deine laufenden Reality-Shows zuerst, dann deine Themen. Höchstens 6 Suchen (je 100 von 10.000 Einheiten pro Tag).
  const shows = tracked.filter(t => t.it.media_type === 'tv' && t.it.list === 'watching' && (t.d?.genres || []).some((g: any) => g.id === 10764))
    .slice(0, 3).map(t => ({ q: t.it.title, reason: `Zu ${t.it.title}` }));
  // Trash-TV-Fokus: zwei feste Suchen nach deutschem Trash-TV vorneweg.
  const trash = settings.trashFocus !== false ? [{ q: 'Trash TV Reaktion deutsch', reason: 'Trash-TV' }, { q: 'Reality TV Deutschland Folge', reason: 'Trash-TV' }] : [];
  const fixed = [...shows, ...trash];
  const topics = settings.interests.tp.filter(t => TOPIC_Q[t]).slice(0, Math.max(0, 6 - fixed.length)).map(t => ({ q: TOPIC_Q[t], reason: t }));
  const queries = [...fixed, ...topics];
  if (!queries.length) return [];
  const since = new Date(Date.parse(todayDE() + 'T00:00:00Z') - 30 * 864e5).toISOString();

  const lists = await Promise.all(queries.map(async ({ q, reason }) => {
    if (process.env.TMDB_MOCK === '1' && key === 'mock') {
      return Array.from({ length: 4 }, (_, i) => ({ id: `${reason}-${i}`.replace(/\W/g, ''), title: `${q} – Video ${i + 1} &amp; mehr`, channel: 'Testkanal', thumb: '', date: todayDE(), reason }));
    }
    const u = new URL('https://www.googleapis.com/youtube/v3/search');
    Object.entries({ part: 'snippet', type: 'video', maxResults: '6', q, relevanceLanguage: 'de', regionCode: 'DE', safeSearch: 'moderate', order: 'relevance', publishedAfter: since, videoEmbeddable: 'true', key })
      .forEach(([k, v]) => u.searchParams.set(k, v));
    try {
      const r = await fetch(u, { next: { revalidate: 6 * 3600 } });
      if (!r.ok) return [];
      const j = await r.json();
      return (j.items || []).filter((x: any) => x.id?.videoId).map((x: any) => ({
        id: x.id.videoId, title: x.snippet.title, channel: x.snippet.channelTitle, date: (x.snippet.publishedAt || '').slice(0, 10), reason,
        thumb: x.snippet.thumbnails?.high?.url || x.snippet.thumbnails?.medium?.url || '',
      }));
    } catch { return []; }
  }));
  // Reihum mischen, doppelte Videos weglassen.
  const out: Video[] = [], seen = new Set<string>();
  for (let i = 0; out.length < max && lists.some(l => l.length > i); i++) {
    for (const l of lists) {
      const v = l[i];
      if (v && !seen.has(v.id) && out.length < max) { seen.add(v.id); out.push({ ...v, title: unescape(v.title), channel: unescape(v.channel) }); }
    }
  }
  return out;
}
