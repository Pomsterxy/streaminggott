// Alle Datumsangaben in deutscher Zeit (Server läuft in UTC).
export const todayDE = () => new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/Berlin' }).format(new Date());
export const dayDiff = (iso: string) => Math.round((Date.parse(iso + 'T12:00:00Z') - Date.parse(todayDE() + 'T12:00:00Z')) / 864e5);
const D = (iso: string) => new Date(iso + 'T12:00:00Z');
export function rel(iso: string) {
  const n = dayDiff(iso);
  if (n === 0) return 'heute';
  if (n === 1) return 'morgen';
  if (n === -1) return 'gestern';
  if (n < 0 && n > -7) return `vor ${-n} Tagen`;
  if (n > 0 && n < 7) return D(iso).toLocaleDateString('de-DE', { weekday: 'long', timeZone: 'UTC' });
  return D(iso).toLocaleDateString('de-DE', { day: 'numeric', month: 'numeric', year: n > 300 || n < -300 ? 'numeric' : undefined, timeZone: 'UTC' });
}
export const dayNum = (iso: string) => D(iso).toLocaleDateString('de-DE', { day: 'numeric', month: 'numeric', timeZone: 'UTC' });
export const longToday = () => new Date().toLocaleDateString('de-DE', { weekday: 'long', day: 'numeric', month: 'long', timeZone: 'Europe/Berlin' });
