import { getItems, getSeenAll, getSettings, Item } from './db';
import { cache } from 'react';
import { getTitle, getSeason, progress } from './tmdb';
import { mapProviders } from './services';
import { todayDE, dayDiff } from './date';
import { applyAutomations } from './auto';

export type Tracked = { it: Item; d: any; p: ReturnType<typeof progress> | null; prov: ReturnType<typeof mapProviders>['list']; nextEp?: any; auto?: 'zurück' | 'verfügbar' };

/** Lädt alle Titel aus deinen Listen mit TMDB-Daten, Fortschritt und Anbietern. */
export const loadTracked = cache(loadTrackedRaw);
async function loadTrackedRaw() {
  // Drei Abfragen gleichzeitig statt nacheinander.
  const [items, settings, seen] = await Promise.all([getItems(), getSettings(), getSeenAll()]);
  const errors: string[] = [];
  const tracked: Tracked[] = await Promise.all(items.map(async it => {
    try {
      const d = await getTitle(it.media_type, it.tmdb_id);
      const p = it.media_type === 'tv' ? progress(d, seen.get(it.tmdb_id) || new Set()) : null;
      const prov = mapProviders(d['watch/providers'], settings.services).list;
      return { it, d, p, prov };
    } catch (e: any) { errors.push(e.message); return { it, d: null, p: null, prov: [] }; }
  }));
  await applyAutomations(tracked, seen);
  await Promise.all(tracked.map(async t => {
    if (!t.p?.next || t.it.list !== 'watching') return;
    try { const s = await getSeason(t.it.tmdb_id, t.p.next.season); t.nextEp = (s.episodes || []).find((e: any) => e.episode_number === t.p!.next!.episode) || null; } catch { /* ohne Folgendetails */ }
  }));
  return { items, tracked, settings, error: errors[0] || null };
}

export type Upcoming = { date: string; t: Tracked; label: string };
export function upcomingOf(tracked: Tracked[], days = 60): Upcoming[] {
  const out: Upcoming[] = [];
  const today = todayDE();
  for (const t of tracked) {
    if (!t.d || t.it.list === 'done' && !t.p?.upcoming) continue;
    if (t.p?.upcoming) {
      const u = t.p.upcoming;
      const first = u.episode_number === 1;
      out.push({ date: u.air_date, t, label: first ? `Staffel ${u.season_number} startet` : `S${u.season_number} · F${u.episode_number}${u.name && !/^(folge|episode)\s*\d+$/i.test(u.name) ? ` · ${u.name}` : ''}` });
    } else if (t.it.media_type === 'movie' && t.d.release_date && t.d.release_date > today) {
      out.push({ date: t.d.release_date, t, label: 'Filmstart' });
    }
  }
  return out.filter(u => dayDiff(u.date) <= days).sort((a, b) => a.date.localeCompare(b.date));
}

export const mainProvider = (t: Tracked) => t.prov.find(p => p.own) || t.prov[0] || null;
