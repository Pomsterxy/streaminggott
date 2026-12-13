import { NextRequest } from 'next/server';
import { patchSettings, setItem, getSeen, markSeen } from '@/lib/db';
import { getTitle, episodesBefore } from '@/lib/tmdb';
import { ok, fail, int } from '@/lib/api';

export async function POST(req: NextRequest) {
  try {
    const b = await req.json();
    if (b.interests) await patchSettings({ interests: b.interests });
    for (const p of (b.picks || []).slice(0, 60)) {
      const id = int(p.id); const type = p.type === 'movie' ? 'movie' : 'tv';
      const list = ['watching', 'watch'].includes(p.list) ? p.list : null;
      if (!Number.isFinite(id) || !list) continue;
      await setItem(type, id, list, String(p.title || '').slice(0, 300), p.poster || null);
      if (list === 'watching' && type === 'tv' && !(await getSeen(id)).size) {
        try {
          const tv = await getTitle('tv', id); const last = tv?.last_episode_to_air;
          // Auf dem aktuellen Stand: alles bis zur letzten ausgestrahlten Folge; sonst nur frühere Staffeln.
          if (last && b.upToDate) await markSeen(id, episodesBefore(tv, last.season_number, last.episode_number));
          else if (last && last.season_number > 1) await markSeen(id, episodesBefore(tv, last.season_number - 1, 9999));
        } catch { /* Fortschritt kann später gesetzt werden */ }
      }
    }
    await patchSettings({ quickstartDone: true });
    return ok();
  } catch (e) { return fail(e); }
}
