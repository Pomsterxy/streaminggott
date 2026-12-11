// Trash-Radar: neue deutsche Reality-Formate und neue Staffeln bekannter Trash-Formate
// in den nächsten Monaten, auch wenn sie noch nicht in deinen Listen stehen.
import { tmdb, titleOf } from './tmdb';
import { todayDE, dayDiff } from './date';
import { TRASH_SEEDS } from './interests';

export type RadarItem = {
  id: number; title: string; poster: string | null; date: string;
  kind: 'neu' | 'staffel';
  /** z. B. „Neues Format“ oder „Staffel 5 startet“ */ label: string;
  network?: string; mine: boolean;
};

const addDays = (iso: string, n: number) => new Date(Date.parse(iso + 'T12:00:00Z') + n * 864e5).toISOString().slice(0, 10);
const isGerman = (x: any) => (x.origin_country || []).includes('DE') || x.original_language === 'de';

/** Alle angekündigten Trash-Starts von heute bis in `days` Tagen. `myIds`: TMDB-IDs aus deinen Listen. */
export async function trashRadar(myIds: Set<number>, days = 180): Promise<RadarItem[]> {
  const from = todayDE(), to = addDays(from, days);
  const ids = new Set<number>();
  const base = { with_genres: '10764', with_origin_country: 'DE' };
  const disc = async (p: Record<string, string | number>) => {
    try { (await tmdb('/discover/tv', { ...base, ...p }, 86400)).results?.forEach((x: any) => ids.add(x.id)); } catch { /* weiter */ }
  };
  await Promise.all([
    // Ganz neue Formate
    disc({ 'first_air_date.gte': from, 'first_air_date.lte': to, sort_by: 'first_air_date.asc' }),
    // Formate mit angekündigten Folgen im Zeitraum (neue Staffeln)
    disc({ 'air_date.gte': from, 'air_date.lte': to, sort_by: 'popularity.desc' }),
    disc({ 'air_date.gte': from, 'air_date.lte': to, sort_by: 'popularity.desc', page: 2 }),
    // Bekannte Trash-Formate gezielt
    ...TRASH_SEEDS.map(async q => {
      try {
        const hit = ((await tmdb('/search/tv', { query: q }, 7 * 86400)).results || []).find(isGerman);
        if (hit) ids.add(hit.id);
      } catch { /* weiter */ }
    }),
  ]);

  const out: RadarItem[] = [];
  await Promise.all([...ids].slice(0, 60).map(async id => {
    let d: any;
    try { d = await tmdb(`/tv/${id}`, {}, 86400); } catch { return; }
    if (!isGerman(d)) return;
    const network = d.networks?.[0]?.name;
    const common = { id, title: titleOf(d), poster: d.poster_path || null, network, mine: myIds.has(id) };
    const inRange = (iso?: string) => !!iso && iso >= from && iso <= to;
    if (inRange(d.first_air_date)) {
      out.push({ ...common, date: d.first_air_date, kind: 'neu', label: 'Neues Format' });
      return;
    }
    // Nächster Staffelstart: Staffel mit Datum im Zeitraum, sonst nächste Folge 1.
    const s = (d.seasons || []).find((x: any) => x.season_number > 0 && inRange(x.air_date));
    const n = d.next_episode_to_air;
    if (s) out.push({ ...common, date: s.air_date, kind: 'staffel', label: `Staffel ${s.season_number} startet` });
    else if (n && n.episode_number === 1 && inRange(n.air_date)) out.push({ ...common, date: n.air_date, kind: 'staffel', label: `Staffel ${n.season_number} startet` });
  }));
  return out.sort((a, b) => a.date.localeCompare(b.date) || a.title.localeCompare(b.title));
}

export const monthTitle = (iso: string) => new Date(iso + 'T12:00:00Z').toLocaleDateString('de-DE', { month: 'long', year: 'numeric', timeZone: 'UTC' });
export const radarWhen = (iso: string) => {
  const n = dayDiff(iso);
  const d = new Date(iso + 'T12:00:00Z').toLocaleDateString('de-DE', { weekday: 'short', day: 'numeric', month: 'numeric', timeZone: 'UTC' });
  return n === 0 ? 'Heute' : n === 1 ? 'Morgen' : d;
};
