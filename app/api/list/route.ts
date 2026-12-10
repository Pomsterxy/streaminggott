import { NextRequest } from 'next/server';
import { setItem, markSeen, getSeen } from '@/lib/db';
import { getTitle, episodesBefore } from '@/lib/tmdb';
import { ok, fail, int } from '@/lib/api';

// Titel in eine Liste legen (watching | watch | done) oder entfernen (list: null).
export async function POST(req: NextRequest) {
  try {
    const b = await req.json();
    const type = b.type === 'movie' ? 'movie' : 'tv';
    const id = int(b.id);
    const list = ['watching', 'watch', 'done'].includes(b.list) ? b.list : null;
    if (!Number.isFinite(id)) return fail('Ungültige ID', 400);
    await setItem(type, id, list, String(b.title || '').slice(0, 300), b.poster ? String(b.poster).slice(0, 200) : null);
    // Neu bei "Schaue ich": frühere Staffeln gelten als gesehen, wenn noch nichts abgehakt ist.
    if (list === 'watching' && type === 'tv') {
      const seen = await getSeen(id);
      if (!seen.size) {
        const tv = await getTitle('tv', id);
        const last = tv?.last_episode_to_air;
        if (last && last.season_number > 1) await markSeen(id, episodesBefore(tv, last.season_number - 1, 9999));
      }
    }
    return ok();
  } catch (e) { return fail(e); }
}
