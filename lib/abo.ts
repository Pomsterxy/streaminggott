// Abo-Check: Was kostet welcher Dienst, und wie viel nutzt du ihn?
import { SERVICES, PAID, isActive } from './services';
import { seenRecently, type Settings } from './db';
import { upcomingOf, type Tracked } from './data';
import { dayDiff } from './date';

export type Verdict = 'gut' | 'wenig' | 'kaum';
export type AboRow = {
  key: string; name: string; color: string; price: number; active: boolean;
  eps30: number; perEp: number | null; watching: string[]; watchAvail: string[]; onlyHere: string[];
  next: { title: string; date: string; label: string } | null; comeback: { title: string; date: string } | null;
  verdict: Verdict; hint: string;
};

const eur = (n: number) => n.toLocaleString('de-DE', { style: 'currency', currency: 'EUR' });

/** Welcher eigene Dienst gilt als „der“ Dienst eines Titels (erster eigener, sonst erster überhaupt). */
const serviceOf = (t: Tracked) => (t.prov.find(p => p.own && p.key) || t.prov.find(p => p.key))?.key || null;

export async function aboCheck(tracked: Tracked[], settings: Settings, items: { added_at: string }[]) {
  const seen = await seenRecently(30);
  const upcoming = upcomingOf(tracked, 365);
  // added_at kommt aus Postgres als Date-Objekt: einheitlich als ISO-Text vergleichen.
  const oldest = items.reduce((m, i) => { const d = new Date(i.added_at as any).toISOString(); return d < m ? d : m; }, new Date().toISOString());
  const knownDays = Math.max(0, -dayDiff(oldest.slice(0, 10)));

  const rows: AboRow[] = PAID.map(s => {
    const active = isActive(s.key, settings.services);
    const price = settings.prices[s.key] ?? s.price ?? 0;
    const mine = tracked.filter(t => t.d && serviceOf(t) === s.key);
    const eps30 = mine.reduce((n, t) => n + (seen.get(t.it.tmdb_id) || 0), 0);
    const watching = mine.filter(t => t.it.list === 'watching').map(t => t.it.title);
    const watchAvail = mine.filter(t => t.it.list === 'watch').map(t => t.it.title);
    // Titel deiner Listen, die es nur bei diesem (nicht abonnierten) Dienst gibt.
    const onlyHere = active ? [] : tracked.filter(t => t.it.list !== 'done' && t.prov.length && !t.prov.some(p => p.own) && t.prov.some(p => p.key === s.key)).map(t => t.it.title);
    const ups = upcoming.filter(u => serviceOf(u.t) === s.key && u.t.it.list !== 'watch');
    const nextU = ups.find(u => dayDiff(u.date) <= 30) || null;
    const comebackU = ups.find(u => dayDiff(u.date) > 30) || null;
    const busy = watching.length > 0 && (nextU || mine.some(t => t.it.list === 'watching' && (t.p?.unseen || 0) > 0));

    let verdict: Verdict = 'kaum', hint = '';
    if (!active) {
      hint = onlyHere.length ? `${onlyHere.length} ${onlyHere.length === 1 ? 'Titel' : 'Titel'} deiner Listen gibt es nur hier. Ein Monat für ${eur(price)} reicht, um ${onlyHere.length === 1 ? 'ihn' : 'sie'} am Stück zu schauen.` : '';
      verdict = onlyHere.length ? 'wenig' : 'kaum';
    } else if (eps30 >= 4 || busy) {
      verdict = 'gut';
      hint = eps30 ? `${eur(price / Math.max(eps30, 1))} pro Folge in den letzten 30 Tagen.` : 'Du hast hier gerade Serien am Laufen.';
    } else if (eps30 > 0 || watching.length || watchAvail.length) {
      verdict = 'wenig';
      hint = watchAvail.length && !watching.length ? `Nur Watchlist-Titel. Pausieren, bis du Zeit dafür hast, spart ${eur(price)} im Monat.` : 'Behalte im Blick, ob du hier bald etwas Neues anfängst.';
    } else {
      verdict = 'kaum';
      hint = `Kündigen oder Pausieren spart ${eur(price)} im Monat${comebackU ? `. Wieder abonnieren ab ${new Date(comebackU.date + 'T12:00:00Z').toLocaleDateString('de-DE', { day: 'numeric', month: 'long', timeZone: 'UTC' })} für ${comebackU.t.it.title}` : ''}.`;
    }
    return {
      key: s.key, name: s.name, color: s.color, price, active, eps30, perEp: eps30 ? price / eps30 : null, watching, watchAvail, onlyHere,
      next: nextU ? { title: nextU.t.it.title, date: nextU.date, label: nextU.label } : null,
      comeback: comebackU ? { title: comebackU.t.it.title, date: comebackU.date } : null, verdict, hint,
    };
  });

  const act = rows.filter(r => r.active);
  const total = act.reduce((a, r) => a + r.price, 0);
  const idle = act.filter(r => r.verdict === 'kaum');
  return {
    rows: act.sort((a, b) => ['kaum', 'wenig', 'gut'].indexOf(a.verdict) - ['kaum', 'wenig', 'gut'].indexOf(b.verdict) || b.price - a.price),
    tempting: rows.filter(r => !r.active && r.onlyHere.length).sort((a, b) => b.onlyHere.length - a.onlyHere.length),
    total, idleSum: idle.reduce((a, r) => a + r.price, 0), idle, knownDays,
    freeCount: tracked.filter(t => t.prov.some(p => p.own && !p.abo) && !t.prov.some(p => p.abo)).length,
  };
}
export { eur, SERVICES };
