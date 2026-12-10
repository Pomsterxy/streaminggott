import { NextRequest } from 'next/server';
import { markSeen, unmarkSeen } from '@/lib/db';
import { getTitle, episodesBefore } from '@/lib/tmdb';
import { ok, fail, int } from '@/lib/api';

// Folge abhaken / zurücknehmen; mit upTo: alle Folgen bis hier als gesehen markieren.
export async function POST(req: NextRequest) {
  try {
    const b = await req.json();
    const id = int(b.id), s = int(b.season), e = int(b.episode);
    if (![id, s, e].every(Number.isFinite)) return fail('Ungültige Angaben', 400);
    if (b.upTo) { const tv = await getTitle('tv', id); await markSeen(id, episodesBefore(tv, s, e)); }
    else if (b.seen === false) await unmarkSeen(id, s, e);
    else await markSeen(id, [[s, e]]);
    return ok();
  } catch (err) { return fail(err); }
}
