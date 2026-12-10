import QuickStart from '@/components/QuickStart';
import { getSettings, getItems } from '@/lib/db';
import { search, tmdb, titleOf, yearOf } from '@/lib/tmdb';
import { MY_SHOWS } from '@/lib/interests';

export const dynamic = 'force-dynamic';

const norm = (s: string) => s.toLowerCase().replace(/[^a-z0-9äöüß]+/g, '');
const toT = (x: any, type?: string) => ({ id: x.id, type: x.media_type || type || 'tv', title: titleOf(x), poster: x.poster_path || null, sub: [x.media_type === 'movie' ? 'Film' : 'Serie', yearOf(x)].filter(Boolean).join(' · ') });

export default async function Start() {
  let settings, items;
  try { [settings, items] = await Promise.all([getSettings(), getItems()]); }
  catch (e: any) { return <div className="err">{e.message}</div>; }

  const preset: Record<string, string> = {};
  items.forEach(i => { if (i.list === 'watching' || i.list === 'watch') preset[`${i.media_type}-${i.tmdb_id}`] = i.list; });
  const groups: { title: string; items: any[] }[] = [];
  const used = new Set<string>();
  const add = (title: string, arr: any[]) => {
    const list = arr.filter(t => !used.has(`${t.type}-${t.id}`));
    list.forEach(t => used.add(`${t.type}-${t.id}`));
    groups.push({ title, items: list });
  };
  let error: string | null = null;
  try {
    // Deine Formate: jeweils den besten Treffer der Suche vorschlagen.
    const mine: any[] = [];
    for (const m of MY_SHOWS) {
      const r = (await search(m.q)).filter((x: any) => x.media_type === 'tv');
      const hit = r.find((x: any) => norm(titleOf(x)) === norm(m.q)) || r.find((x: any) => norm(titleOf(x)).includes(norm(m.q).slice(0, 12))) || r[0];
      if (hit) { const t = toT(hit, 'tv'); mine.push(t); if (!settings.quickstartDone && !preset[`tv-${hit.id}`]) preset[`tv-${hit.id}`] = m.list; }
    }
    add('Deine Formate', mine);
    const [reality, trend] = await Promise.all([
      tmdb('/discover/tv', { with_genres: '10764', with_origin_country: 'DE', sort_by: 'popularity.desc', watch_region: 'DE' }, 86400),
      tmdb('/trending/tv/week', {}, 86400),
    ]);
    add('Reality aus Deutschland', (reality.results || []).slice(0, 15).map((x: any) => toT(x, 'tv')));
    add('Gerade beliebt', (trend.results || []).slice(0, 15).map((x: any) => toT(x, 'tv')));
  } catch (e: any) { error = e.message; }

  return (
<QuickStart interests={settings.interests} groups={groups} preset={preset} loadError={error} />
  );
}
