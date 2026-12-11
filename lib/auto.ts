import { patchItem, markSeen } from './db';
import { todayDE } from './date';
import { progress } from './tmdb';
import type { Tracked } from './data';

/**
 * Automatik – läuft bei jedem Laden der Listen (kein Zeitplan nötig):
 * 1. Fertige Serien mit neuen Folgen wandern zurück nach „Schaue ich“.
 *    Die bisher ausgestrahlten Folgen gelten dabei als gesehen.
 * 2. Watchlist-Titel, die neu bei einem deiner Dienste laufen, bekommen „Neu verfügbar“.
 */
export async function applyAutomations(tracked: Tracked[], seen: Map<number, Set<string>>) {
  const today = todayDE();
  await Promise.all(tracked.map(async t => {
    if (!t.d) return;
    const it = t.it, f: Parameters<typeof patchItem>[2] = {};
    try {
      if (it.media_type === 'tv' && t.p) {
        const total = t.p.total;
        if (it.aired == null) f.aired = total;
        else if (total !== it.aired) {
          f.aired = total;
          if (it.list === 'done' && total > it.aired) {
            // Bisher Ausgestrahltes als gesehen merken, dann zurück nach „Schaue ich“.
            const old: [number, number][] = [];
            let n = 0;
            for (const s of t.p.plan) for (let e = 1; e <= s.count && n < it.aired; e++, n++) old.push([s.season, e]);
            await markSeen(it.tmdb_id, old);
            const set = seen.get(it.tmdb_id) || new Set<string>();
            old.forEach(([s, e]) => set.add(`${s}-${e}`));
            t.p = progress(t.d, set);
            f.list = 'watching';
          }
        }
      }
      const keys = [...new Set(t.prov.map(p => p.key || `id${p.id}`))].sort();
      const own = t.prov.filter(p => p.own && p.key).map(p => p.key!);
      if (it.prov == null) f.prov = keys;
      else if (keys.join() !== [...it.prov].sort().join()) {
        f.prov = keys;
        if (it.list === 'watch' && own.some(k => !it.prov!.includes(k))) f.avail_since = today;
      }
      if (it.list === 'watch' && it.avail_since && !own.length) f.avail_since = null;
      if (Object.keys(f).length) {
        await patchItem(it.media_type, it.tmdb_id, f);
        Object.assign(it, f);
        t.auto = f.list === 'watching' ? 'zurück' : f.avail_since ? 'verfügbar' : t.auto;
      }
    } catch { /* Automatik darf das Laden nie blockieren */ }
  }));
}
