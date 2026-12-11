import { getSeason } from './tmdb';
import { todayDE, dayDiff } from './date';
import { mainProvider, type Tracked } from './data';

export type CalEvent = { date: string; t: Tracked; label: string; uid: string; kind: 'ep' | 'start' | 'movie' };

const named = (n?: string) => !!n && !/^(folge|episode)\s*\d+$/i.test(n.trim());

/** Alle angekündigten Termine deiner Titel: jede kommende Folge, Staffelstarts und Filmstarts. */
export async function calendarEvents(tracked: Tracked[], from = 0, to = 30): Promise<CalEvent[]> {
  const out: CalEvent[] = [];
  const inRange = (iso?: string) => !!iso && dayDiff(iso) >= from && dayDiff(iso) <= to;
  await Promise.all(tracked.map(async t => {
    if (!t.d) return;
    const id = t.it.tmdb_id;
    if (t.it.media_type === 'movie') {
      if (inRange(t.d.release_date)) out.push({ date: t.d.release_date, t, label: 'Filmstart', uid: `m${id}`, kind: 'movie' });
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
        out.push({ date: s.air_date, t, label: `Staffel ${s.season_number} startet`, uid: `s${id}-${s.season_number}`, kind: 'start' });
        continue;
      }
      for (const e of eps) {
        if (!inRange(e.air_date)) continue;
        const first = e.episode_number === 1;
        out.push({
          date: e.air_date, t, uid: `e${id}-${s.season_number}-${e.episode_number}`, kind: first ? 'start' : 'ep',
          label: `${first ? `Staffel ${s.season_number} startet · ` : ''}S${s.season_number} · F${e.episode_number}${named(e.name) ? ` · ${e.name}` : ''}`,
        });
      }
    }
  }));
  return out.sort((a, b) => a.date.localeCompare(b.date) || a.t.it.title.localeCompare(b.t.it.title));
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
const nextDay = (iso: string) => new Date(Date.parse(iso + 'T12:00:00Z') + 864e5).toISOString().slice(0, 10);

export function toICS(events: CalEvent[], base: string) {
  const stamp = new Date().toISOString().replace(/[-:]/g, '').replace(/\.\d+Z$/, 'Z');
  const lines = [
    'BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Streaminggott//DE', 'CALSCALE:GREGORIAN', 'METHOD:PUBLISH',
    'X-WR-CALNAME:Streaminggott', 'X-WR-TIMEZONE:Europe/Berlin', 'REFRESH-INTERVAL;VALUE=DURATION:PT6H', 'X-PUBLISHED-TTL:PT6H',
  ];
  for (const ev of events) {
    const pr = mainProvider(ev.t);
    const url = `${base}/titel/${ev.t.it.media_type}/${ev.t.it.tmdb_id}`;
    lines.push('BEGIN:VEVENT', `UID:${ev.uid}@streaminggott`, `DTSTAMP:${stamp}`,
      `DTSTART;VALUE=DATE:${ymd(ev.date)}`, `DTEND;VALUE=DATE:${ymd(nextDay(ev.date))}`,
      `SUMMARY:${esc(`${ev.t.it.title} – ${ev.label}`)}`,
      `DESCRIPTION:${esc(`${pr ? `Bei ${pr.name}` : 'Anbieter noch unbekannt'}\n${url}`)}`,
      `URL:${url}`, 'TRANSP:TRANSPARENT', 'END:VEVENT');
  }
  lines.push('END:VCALENDAR');
  return lines.map(fold).join('\r\n') + '\r\n';
}
