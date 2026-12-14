import { unstable_cache } from 'next/cache';
import { getSeason } from './tmdb';
import { todayDE, dayDiff } from './date';
import { mainProvider, type Tracked } from './data';
import { scheduleDays } from './tvmaze';
import { rateAirings } from './tv';
import { SPORT } from './sport';
import type { Settings } from './db';
import type { RadarItem } from './radar';

export type CalEvent = {
  date: string; uid: string; kind: 'ep' | 'start' | 'movie' | 'tv' | 'sport' | 'radar'; label: string;
  title: string; poster?: string | null; href?: string; sub?: string; color?: string; t?: Tracked;
  /** nur bei Terminen mit Uhrzeit */ time?: string; stamp?: string; runtime?: number;
};
const fromTracked = (t: Tracked) => {
  const pr = mainProvider(t);
  return { t, title: t.it.title, poster: t.it.poster, href: `/titel/${t.it.media_type}/${t.it.tmdb_id}`, sub: pr?.name, color: pr?.color };
};

const named = (n?: string) => !!n && !/^(folge|episode)\s*\d+$/i.test(n.trim());

type MyAiring = { id: number; key: string; date: string; time: string; stamp: string; runtime: number; channel: string; season: number | null; number: number | null };
/**
 * TV-Ausstrahlungen deiner Titel. Das Durchsuchen des Programms vieler Tage ist der teuerste Schritt
 * im Kalender; das schlanke Ergebnis wird deshalb 3 Stunden gespeichert (neu bei geänderten Listen).
 */
function myAirings(tracked: Tracked[], settings: Settings, from: number, to: number): Promise<MyAiring[]> {
  const sig = tracked.map(t => `${t.it.media_type}-${t.it.tmdb_id}`).sort().join(',');
  return unstable_cache(async () => rateAirings(await scheduleDays(from, to), tracked, settings).filter(a => a.mine).map(a => ({
    id: a.id, key: `${a.mine!.it.media_type}-${a.mine!.it.tmdb_id}`, date: a.date, time: a.time, stamp: a.stamp, runtime: a.runtime,
    channel: a.channel, season: a.season, number: a.number,
  })), ['my-airings-v1', todayDE(), String(from), String(to), sig], { revalidate: 3 * 3600 })();
}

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
    const byId = new Map(tracked.map(t => [`${t.it.media_type}-${t.it.tmdb_id}`, t]));
    for (const a of await myAirings(tracked, settings, tvFrom, tvTo)) {
      const t = byId.get(a.key);
      if (t) out.push({
      ...fromTracked(t), kind: 'tv', date: a.date, time: a.time, stamp: a.stamp, runtime: a.runtime, uid: `tv${a.id}`,
      sub: a.channel, color: undefined, label: `${a.time} · ${a.channel}${a.season && a.number ? ` · S${a.season} F${a.number}` : ''}`,
    });
    }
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

/** Trash-Radar als Kalendertermine (nur Titel, die noch nicht in deinen Listen sind). */
export const radarEvents = (items: RadarItem[]): CalEvent[] => items.filter(r => !r.mine).map(r => ({
  kind: 'radar', date: r.date, uid: `radar-${r.id}-${r.date}`, title: r.title, poster: r.poster,
  href: `/titel/tv/${r.id}`, label: r.label, sub: r.network,
}));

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
    const desc = ev.kind === 'radar' ? `Trash-Radar${ev.sub ? ` · ${ev.sub}` : ''}` : ev.kind === 'tv' ? `Im TV auf ${ev.sub}` : ev.kind === 'sport' ? (ev.sub ? `Im TV: ${ev.sub}` : 'Sport-Großereignis') : ev.sub ? `Bei ${ev.sub}` : 'Anbieter noch unbekannt';
    const summary = ev.kind === 'sport' ? (ev.label.startsWith('Beginnt') ? `${ev.title} beginnt` : ev.title) : ev.kind === 'tv' ? `${ev.title} (${ev.sub})` : `${ev.title} – ${ev.label}`;
    // TV-Ausstrahlungen mit Uhrzeit: Erinnerung 15 Minuten vorher.
    const alarm = ev.kind === 'tv' && ev.stamp ? valarm('-PT15M', `Gleich im TV: ${summary}`) : [];
    lines.push('BEGIN:VEVENT', `UID:${ev.uid}@streaminggott`, `DTSTAMP:${stamp}`, ...when,
      `SUMMARY:${esc(summary)}`, `DESCRIPTION:${esc(`${desc}\n${url}`)}`,
      `URL:${url}`, 'TRANSP:TRANSPARENT', ...alarm, 'END:VEVENT');
  }
  for (const d of digests(events)) {
    // Ortszeit ohne Zeitzone: Das iPhone nimmt die eigene Zeit, also immer 18:00 bei dir.
    lines.push('BEGIN:VEVENT', `UID:${d.uid}@streaminggott`, `DTSTAMP:${stamp}`,
      `DTSTART:${ymd(d.date)}T180000`, `DTEND:${ymd(d.date)}T181500`,
      `SUMMARY:${esc(d.summary)}`, `DESCRIPTION:${esc(`${d.lines.join('\n')}\n${base}`)}`,
      `URL:${base}${d.href}`, 'TRANSP:TRANSPARENT', ...valarm('PT0M', d.summary), 'END:VEVENT');
  }
  lines.push('END:VCALENDAR');
  return lines.map(fold).join('\r\n') + '\r\n';
}

function valarm(trigger: string, text: string) {
  return ['BEGIN:VALARM', 'ACTION:DISPLAY', `TRIGGER:${trigger}`, `DESCRIPTION:${esc(text)}`, 'END:VALARM'];
}

/* ---------- Vorschau: „Heute neu“ jeden Abend und „Diese Woche“ jeden Sonntag ---------- */
type Digest = { uid: string; date: string; summary: string; lines: string[]; href: string };
const wday = (iso: string) => new Date(iso + 'T12:00:00Z').getUTCDay();
const addDays = (iso: string, n: number) => new Date(Date.parse(iso + 'T12:00:00Z') + n * 864e5).toISOString().slice(0, 10);
const shortDay = (iso: string) => new Date(iso + 'T12:00:00Z').toLocaleDateString('de-DE', { weekday: 'short', day: 'numeric', month: 'numeric', timeZone: 'UTC' });
const line = (e: CalEvent) => e.kind === 'sport' ? `${e.title}${e.time ? ` (${e.time})` : ''}` : `${e.title} – ${e.label}${e.sub ? ` (${e.sub})` : ''}`;

/** Sammeltermine um 18 Uhr mit Erinnerung, statt bei jeder einzelnen Folge zu klingeln. */
export function digests(events: CalEvent[]): Digest[] {
  const today = todayDE();
  const streams = events.filter(e => e.kind === 'ep' || e.kind === 'start' || e.kind === 'movie' || e.kind === 'radar');
  const out: Digest[] = [];
  const byDay = new Map<string, CalEvent[]>();
  for (const e of streams) if (e.date >= today) byDay.set(e.date, [...(byDay.get(e.date) || []), e]);
  for (const [date, evs] of byDay) {
    const n = evs.length;
    out.push({
      uid: `heute-${date}`, date, href: '/',
      summary: `Heute neu: ${n <= 2 ? evs.map(e => e.title).join(' und ') : `${evs[0].title}, ${evs[1].title} und ${n - 2} weitere`}`,
      lines: evs.map(line),
    });
  }
  // Wochenvorschau jeden Sonntag für Montag bis Sonntag.
  const last = events.reduce((m, e) => e.date > m ? e.date : m, today);
  for (let d = addDays(today, (7 - wday(today)) % 7); d <= last; d = addDays(d, 7)) {
    const from = addDays(d, 1), to = addDays(d, 7);
    const week = events.filter(e => e.kind !== 'tv' && e.date >= from && e.date <= to);
    if (!week.length) continue;
    const lines: string[] = [];
    let cur = '';
    for (const e of week) {
      if (e.date !== cur) { cur = e.date; lines.push(`${shortDay(e.date)}:`); }
      lines.push(`  ${line(e)}`);
    }
    const starts = week.filter(e => e.kind === 'start').length;
    out.push({
      uid: `woche-${from}`, date: d, href: '/kalender',
      summary: `Diese Woche: ${week.length} ${week.length === 1 ? 'Termin' : 'Termine'}${starts ? `, ${starts} ${starts === 1 ? 'Start' : 'Starts'}` : ''}`,
      lines,
    });
  }
  return out;
}
