export const COOKIE = 'sg_session';

/** Sitzungs-Token: Hash aus dem App-Passwort. Ändert sich das Passwort, sind alle Sitzungen ungültig. */
export async function sessionToken(): Promise<string | null> {
  const pw = process.env.APP_PASSWORD;
  if (!pw) return null;
  const data = new TextEncoder().encode(`streaminggott:${pw}`);
  const buf = await crypto.subtle.digest('SHA-256', data);
  return Array.from(new Uint8Array(buf)).map(b => b.toString(16).padStart(2, '0')).join('');
}

export function safeEqual(a: string, b: string) {
  if (a.length !== b.length) return false;
  let r = 0;
  for (let i = 0; i < a.length; i++) r |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return r === 0;
}

/** Geheimer Teil der Kalender-Adresse (der Kalender kann kein Passwort senden). */
export async function calToken(): Promise<string | null> {
  const pw = process.env.APP_PASSWORD;
  if (!pw) return null;
  const buf = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(`streaminggott-ical:${pw}`));
  return Array.from(new Uint8Array(buf)).slice(0, 12).map(b => b.toString(16).padStart(2, '0')).join('');
}
