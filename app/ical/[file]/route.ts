import { calToken, safeEqual } from '@/lib/auth';
import { loadTracked } from '@/lib/data';
import { allEvents, radarEvents, toICS } from '@/lib/calendar';
import { trashRadar } from '@/lib/radar';

export const dynamic = 'force-dynamic';

// Kalender-Abo fürs iPhone: /ical/<geheimer-schlüssel>.ics
export async function GET(req: Request, { params }: { params: Promise<{ file: string }> }) {
  const { file } = await params;
  const token = await calToken();
  const got = file.replace(/\.ics$/, '');
  if (!token || !safeEqual(got, token)) return new Response('Nicht gefunden', { status: 404 });
  try {
    const { tracked, settings } = await loadTracked();
    const mine = new Set(tracked.map(t => t.it.tmdb_id));
    const [own, radar] = await Promise.all([allEvents(tracked, settings, -14, 120), settings.trashFocus ? trashRadar(mine, 120).catch(() => []) : []]);
    const events = [...own, ...radarEvents(radar)].sort((a, b) => a.date.localeCompare(b.date));
    const base = new URL(req.url).origin;
    return new Response(toICS(events, base), {
      headers: { 'content-type': 'text/calendar; charset=utf-8', 'cache-control': 'private, max-age=900', 'content-disposition': 'inline; filename="streaminggott.ics"' },
    });
  } catch (e: any) {
    return new Response(`Kalender gerade nicht verfügbar: ${e.message}`, { status: 503 });
  }
}
