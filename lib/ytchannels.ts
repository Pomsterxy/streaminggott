// Deine YouTube-Kanäle: Kanal finden und die neuesten Videos über den öffentlichen RSS-Feed laden
// (ohne Anmeldung, belastet das Kontingent des YouTube-Schlüssels nicht).
import { unstable_cache } from 'next/cache';
import type { Channel } from './db';

export type ChVideo = { id: string; title: string; channelId: string; channel: string; published: string; views: number | null; short: boolean };

const MOCK = () => process.env.TMDB_MOCK === '1';
const KEY = () => (process.env.YOUTUBE_API_KEY || '').trim();
const ID = /^UC[\w-]{22}$/;
const unesc = (s: string) => s.replace(/&amp;/g, '&').replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&lt;/g, '<').replace(/&gt;/g, '>');
// Ohne diese Cookies leitet YouTube aus der EU auf die Einwilligungsseite um.
const HDR = { 'User-Agent': 'Mozilla/5.0 (Streaminggott)', 'Accept-Language': 'de-DE,de;q=0.9', Cookie: 'SOCS=CAI; CONSENT=YES+1' };

/** Sucht Kanäle zu einem Namen, @Handle, Kanal-Link oder einer Kanal-ID. */
export async function findChannels(input: string): Promise<Channel[]> {
  const q = input.trim();
  if (q.length < 2) return [];
  if (MOCK()) return [1, 2, 3].map(i => ({ id: `UC${(q.replace(/\W/g, '') + 'xxxxxxxxxxxxxxxxxxxxxx').slice(0, 21)}${i}`, title: `${q} Kanal ${i}`, thumb: null }));
  const id = q.match(/(UC[\w-]{22})/)?.[1];
  if (id) return [await channelInfo(id)].filter((c): c is Channel => !!c);
  const handle = q.match(/youtube\.com\/(@[\w.\-]+)/i)?.[1] || (q.startsWith('@') ? q.split(/\s/)[0] : null);
  const key = KEY();
  if (key) {
    try {
      const u = new URL('https://www.googleapis.com/youtube/v3/' + (handle ? 'channels' : 'search'));
      const p: Record<string, string> = handle ? { part: 'snippet', forHandle: handle, key } : { part: 'snippet', type: 'channel', q, maxResults: '8', regionCode: 'DE', relevanceLanguage: 'de', key };
      Object.entries(p).forEach(([k, v]) => u.searchParams.set(k, v));
      const r = await fetch(u, { cache: 'no-store' });
      if (r.ok) {
        const j = await r.json();
        const out = (j.items || []).map((x: any) => ({ id: x.id?.channelId || x.id, title: unesc(x.snippet?.title || x.snippet?.channelTitle || ''), thumb: x.snippet?.thumbnails?.default?.url || null }))
          .filter((c: Channel) => ID.test(c.id));
        if (out.length) return out;
      }
    } catch { /* weiter ohne Schlüssel */ }
  }
  // Ohne Schlüssel: den Namen als @Handle versuchen und die Kanalseite lesen.
  const h = handle || '@' + q.replace(/\s+/g, '');
  const c = await fromPage(`https://www.youtube.com/${h}`);
  return c ? [c] : [];
}

async function fromPage(url: string): Promise<Channel | null> {
  try {
    const r = await fetch(url, { headers: HDR, cache: 'no-store', signal: AbortSignal.timeout(6000) });
    if (!r.ok) return null;
    const html = await r.text();
    const id = html.match(/<link rel="canonical" href="https:\/\/www\.youtube\.com\/channel\/(UC[\w-]{22})"/)?.[1]
      || html.match(/"(?:channelId|externalId)":"(UC[\w-]{22})"/)?.[1];
    if (!id) return null;
    const title = html.match(/<meta property="og:title" content="([^"]*)"/)?.[1];
    const thumb = html.match(/<meta property="og:image" content="([^"]*)"/)?.[1] || null;
    return { id, title: unesc(title || 'YouTube-Kanal'), thumb };
  } catch { return null; }
}

async function channelInfo(id: string): Promise<Channel | null> {
  const page = await fromPage(`https://www.youtube.com/channel/${id}`);
  if (page) return page;
  const feed = await rawFeed(id).catch(() => null);
  return feed ? { id, title: feed.title, thumb: null } : null;
}

async function rawFeed(id: string): Promise<{ title: string; videos: ChVideo[] }> {
  if (MOCK()) {
    const n = Number(id.slice(-1)) || 1;
    return { title: `Kanal ${n}`, videos: Array.from({ length: 6 }, (_, i) => ({ id: `v${n}${i}`, title: `Video ${i + 1} von Kanal ${n} &amp; Gästen`.replace('&amp;', '&'), channelId: id, channel: `Kanal ${n}`, published: new Date(Date.now() - (i * 26 + n * 5) * 3600e3).toISOString(), views: 1000 * (i + 1), short: i === 2 })) };
  }
  const r = await fetch(`https://www.youtube.com/feeds/videos.xml?channel_id=${id}`, { headers: HDR, cache: 'no-store', signal: AbortSignal.timeout(6000) });
  if (!r.ok) throw new Error(`YouTube-Feed ${r.status}`);
  const xml = await r.text();
  const title = unesc(xml.match(/<title>([^<]*)<\/title>/)?.[1] || '');
  const videos = [...xml.matchAll(/<entry>([\s\S]*?)<\/entry>/g)].map(([, e]) => ({
    id: e.match(/<yt:videoId>([^<]+)</)?.[1] || '',
    title: unesc(e.match(/<title>([^<]*)<\/title>/)?.[1] || ''),
    channelId: id, channel: title,
    published: e.match(/<published>([^<]+)</)?.[1] || '',
    views: Number(e.match(/<media:statistics views="(\d+)"/)?.[1]) || null,
    short: /href="https:\/\/www\.youtube\.com\/shorts\//.test(e),
  })).filter(v => v.id);
  return { title, videos };
}

const feed = (id: string) => unstable_cache(() => rawFeed(id), ['yt-feed-v1', id], { revalidate: 1800 })();

/** Die neuesten Videos deiner Kanäle, neueste zuerst. Shorts fallen weg. */
export async function channelVideos(channels: Channel[]): Promise<{ videos: ChVideo[]; failed: number }> {
  let failed = 0;
  const lists = await Promise.all(channels.slice(0, 60).map(c => feed(c.id).then(f => f.videos.map(v => ({ ...v, channel: c.title || v.channel }))).catch(() => { failed++; return [] as ChVideo[]; })));
  const videos = lists.flat().filter(v => !v.short).sort((a, b) => b.published.localeCompare(a.published));
  return { videos, failed };
}
