import { getSeason } from './tmdb';
import { todayDE, dayDiff } from './date';
import { mainProvider, type Tracked } from './data';
import { scheduleDays } from './tvmaze';
import { rateAirings } from './tv';
import { SPORT } from './sport';
import type { Settings } from './db';

export type CalEvent = {
  date: string; uid: string; kind: 'ep' | 'start' | 'movie' | 'tv' | 'sport'; label: string;
  title: string; poster?: string | null; href?: string; sub?: string; color?: string; t?: Tracked;
  /** nur bei Terminen mit Uhrzeit */ time?: string; stamp?: string; runtime?: number;
};
const fromTracked = (t: Tracked) => {
  const pr = mainProvider(t);
  return { t, title: t.it.title, poster: t.it.poster, href: `/titel/${t.it.media_type}/${t.it.tmdb_id}`, sub: pr?.name, color: pr?.color };
};

const named = (n?: string) => !!n && !/^(folge|episode)\s*\d+$/i.test(n.trim());

/** Alle angekündigten Termine deiner Titel: jede kommende Folge, Staffelstarts und Filmstarts. */
export async function calendarEvents(tracked: Tracked[], from = 0, to = 30): Promise<CalEvent[]> {
  const out: CalEvent[] = [];
  const inRange = (iso?: string) => !!iso && dayDiff(iso) >= from && dayDiff(iso) <= to;
  await Promise.all(tracked.map(async t => {
    if (!t.d) return;
    const id = t.it.tmdb_id;
    if (t.it.media_type === 'movie') {
      if (inRange(t.d.release_date)) out.push({ ...fromTracked(t), date: t.d.release_date, label: 'Filmstart', uid: `m${id}`, kind: 'movie' });
      return;
    }
    // Staffeln, die im Zeitraum laufen oder starten: Folgen einzeln laden.
    const seasons = (t.d.seasons || []).filter((s: any) => s.season_number > 0 && (
      (t.d.next_episode_to_air && s.season_number === t.d.next_episode_to_air.season_number) ||
      (s.air_date && dayDiff(s.air_date) >= from - 120 && dayDiff(s.air_date) <= to)));
    for (const s of seasons) {
      let eps: any[] = [];
      try { eps = (await getSeason(id, s.season_number)).episodes || []; } catch { /* nur Staffelstart */ }
      if (!eps.length && inRange(s.air_date)) {
        out.push({ ...fromTracked(t), date: s.air_date, label: `Staffel ${s.season_number} startet`, uid: `s${id}-${s.season_number}`, kind: 'start' });
        continue;
      }
      for (const e of eps) {
        if (!inRange(e.air_date)) continue;
        const first = e.episode_number === 1;
        out.push({
          ...fromTracked(t), date: e.air_date, uid: `e${id}-${s.season_number}-${e.episode_number}`, kind: first ? 'start' : 'ep',
          label: `${first ? `Staffel ${s.season_number} startet · ` : ''}S${s.season_number} · F${e.episode_number}${named(e.name) ? ` · ${e.name}` : ''}`,
        });
      }
    }
  }));
  return out.sort(byDate);
}
const byDate = (a: CalEvent, b: CalEvent) => a.date.localeCompare(b.date) || (a.time || '').localeCompare(b.time || '') || a.title.localeCompare(b.title);

/** TV-Ausstrahlungen deiner Serien (TVmaze, höchstens 14 Tage) und Sport-Großereignisse. */
export async function extraEvents(tracked: Tracked[], settings: Settings, from = 0, to = 30): Promise<CalEvent[]> {
  const out: CalEvent[] = [];
  const tvFrom = Math.max(from, -1), tvTo = Math.min(to, 13);
  if (tvTo >= tvFrom) {
    const air = rateAirings(await scheduleDays(tvFrom, tvTo), tracked, settings).filter(a => a.mine);
    for (const a of air) out.push({
      ...fromTracked(a.mine!), kind: 'tv', date: a.date, time: a.time, stamp: a.stamp, runtime: a.runtime, uid: `tv${a.id}`,
      sub: a.channel, color: undefined, label: `${a.time} · ${a.channel}${a.season && a.number ? ` · S${a.season} F${a.number}` : ''}`,
    });
  }
  const inRange = (iso: string) => dayDiff(iso) >= from && dayDiff(iso) <= to;
  for (const e of SPORT) {
    if (inRange(e.from)) out.push({ kind: 'sport', date: e.from, uid: `sp-${e.key}`, title: e.name, label: `Beginnt · bis ${new Date(e.to + 'T12:00:00Z').toLocaleDateString('de-DE', { day: 'numeric', month: 'numeric', timeZone: 'UTC' })}`, sub: e.tv });
    for (const [i, h] of (e.highlights || []).entries()) if (inRange(h.date)) {
      out.push({ kind: 'sport', date: h.date, time: h.time, uid: `sp-${e.key}-${i}`, title: h.name, label: h.time ? `${h.time} Uhr` : 'Sport', sub: h.tv || e.tv });
    }
  }
  return out.sort(byDate);
}

/** Alles für Kalender-Seite und Abo. */
export async function allEvents(tracked: Tracked[], settings: Settings, from: number, to: number) {
  const [a, b] = await Promise.all([calendarEvents(tracked, from, to), extraEvents(tracked, settings, from, to).catch(() => [])]);
  return [...a, ...b].sort(byDate);
}

/* ---------- iCal (.ics) ---------- */
const esc = (s: string) => s.replace(/\\/g, '\\\\').replace(/;/g, '\\;').replace(/,/g, '\\,').replace(/\r?\n/g, '\\n');
function fold(line: string) {
  // Zeilen über 75 Byte umbrechen (RFC 5545), ohne UTF-8-Zeichen zu zerteilen.
  const out: string[] = [];
  let cur = '', len = 0;
  for (const ch of line) {
    const b = Buffer.byteLength(ch);
    if (len + b > (out.length ? 74 : 75)) { out.push(cur); cur = ''; len = 0; }
    cur += ch; len += b;
  }
  out.push(cur);
  return out.join('\r\n ');
}
const ymd = (iso: string) => iso.replace(/-/g, '');
const utc = (iso: string) => new Date(iso).toISOString().replace(/[-:]/g, '').replace(/\.\d+Z$/, 'Z');
const nextDay = (iso: string) => new Date(Date.parse(iso + 'T12:00:00Z') + 864e5).toISOString().slice(0, 10);

export function toICS(events: CalEvent[], base: string) {
  const stamp = new Date().toISOString().replace(/[-:]/g, '').replace(/\.\d+Z$/, 'Z');
  const lines = [
    'BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Streaminggott//DE', 'CALSCALE:GREGORIAN', 'METHOD:PUBLISH',
    'X-WR-CALNAME:Streaminggott', 'X-WR-TIMEZONE:Europe/Berlin', 'REFRESH-INTERVAL;VALUE=DURATION:PT6H', 'X-PUBLISHED-TTL:PT6H',
  ];
  for (const ev of events) {
    const url = ev.href ? `${base}${ev.href}` : base;
    const when = ev.stamp
      ? [`DTSTART:${utc(ev.stamp)}`, `DTEND:${utc(new Date(Date.parse(ev.stamp) + (ev.runtime || 60) * 60000).toISOString())}`]
      : [`DTSTART;VALUE=DATE:${ymd(ev.date)}`, `DTEND;VALUE=DATE:${ymd(nextDay(ev.date))}`];
    const desc = ev.kind === 'tv' ? `Im TV auf ${ev.sub}` : ev.kind === 'sport' ? (ev.sub ? `Im TV: ${ev.sub}` : 'Sport-Großereignis') : ev.sub ? `Bei ${ev.sub}` : 'Anbieter noch unbekannt';
    const summary = ev.kind === 'sport' ? (ev.label.startsWith('Beginnt') ? `${ev.title} beginnt` : ev.title) : ev.kind === 'tv' ? `${ev.title} (${ev.sub})` : `${ev.title} – ${ev.label}`;
    lines.push('BEGIN:VEVENT', `UID:${ev.uid}@streaminggott`, `DTSTAMP:${stamp}`, ...when,
      `SUMMARY:${esc(summary)}`, `DESCRIPTION:${esc(`${desc}\n${url}`)}`,
      `URL:${url}`, 'TRANSP:TRANSPARENT', 'END:VEVENT');
  }
  lines.push('END:VCALENDAR');
  return lines.map(fold).join('\r\n') + '\r\n';
}
