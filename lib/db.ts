import { Pool, types } from 'pg';

// Datumsspalten als 'JJJJ-MM-TT'-Text lesen, nicht als Date-Objekt.
types.setTypeParser(1082, v => v);

// Eine Verbindung pro Server-Instanz (Neon über Vercel: DATABASE_URL bzw. POSTGRES_URL).
const g = globalThis as any;
function makePool() {
  const cs = process.env.DATABASE_URL || process.env.POSTGRES_URL;
  if (!cs) throw new Error('Keine Datenbank verbunden (DATABASE_URL fehlt).');
  const local = /localhost|127\.0\.0\.1/.test(cs);
  return new Pool({ connectionString: cs, max: 3, ssl: local ? undefined : { rejectUnauthorized: false } });
}
const pool = (): Pool => (g.__sgPool ||= makePool());

let ready: Promise<void> | null = g.__sgReady || null;
async function init() {
  await pool().query(`
    CREATE TABLE IF NOT EXISTS items (
      media_type text NOT NULL,
      tmdb_id integer NOT NULL,
      list text NOT NULL,
      title text,
      poster text,
      added_at timestamptz NOT NULL DEFAULT now(),
      PRIMARY KEY (media_type, tmdb_id)
    );
    CREATE TABLE IF NOT EXISTS seen (
      tmdb_id integer NOT NULL,
      season integer NOT NULL,
      episode integer NOT NULL,
      seen_at timestamptz NOT NULL DEFAULT now(),
      PRIMARY KEY (tmdb_id, season, episode)
    );
    CREATE TABLE IF NOT EXISTS settings (
      id integer PRIMARY KEY DEFAULT 1,
      data jsonb NOT NULL DEFAULT '{}'::jsonb
    );
    -- Stufe 2: Merker für die Automatik
    ALTER TABLE items ADD COLUMN IF NOT EXISTS aired integer;
    ALTER TABLE items ADD COLUMN IF NOT EXISTS prov text[];
    ALTER TABLE items ADD COLUMN IF NOT EXISTS avail_since date;
    -- Vorberechnete Ergebnisse (z. B. Tipps), damit Seiten sofort laden
    CREATE TABLE IF NOT EXISTS computed (
      key text PRIMARY KEY,
      sig text NOT NULL,
      data jsonb NOT NULL,
      updated_at timestamptz NOT NULL DEFAULT now()
    );
  `);
}

export async function q<T = any>(sql: string, params: any[] = []): Promise<T[]> {
  if (!ready) { ready = init().catch(e => { ready = null; g.__sgReady = null; throw e; }); g.__sgReady = ready; }
  await ready;
  const r = await pool().query(sql, params);
  return r.rows as T[];
}

/* ---------- Einstellungen ---------- */
export type Settings = {
  services: Record<string, boolean>;
  prices: Record<string, number>;
  interests: { g: string[]; m: string[]; tp: string[]; no: string[] };
  spoiler: boolean;
  quickstartDone: boolean;
  /** Ausgeblendete Tipps, z. B. 'tv-123' */ hidden: string[];
  /** Deutsche Trash-Formate bevorzugen (seit dem Umbau auf Serien und Dokus aus, nur auf Wunsch an) */ trashFocus: boolean;
  /** YouTube-Kanäle, denen du folgst */ channels: Channel[];
};
export type Channel = { id: string; title: string; thumb: string | null };
export const DEFAULT_SETTINGS: Settings = {
  services: {},
  prices: {},
  interests: { g: ['Drama', 'Krimi', 'Doku'], m: ['spannend', 'anspruchsvoll'], tp: ['Geschichte', 'Natur', 'Wissenschaft', 'True Crime'], no: ['Kochshows'] },
  spoiler: true,
  quickstartDone: false,
  hidden: [],
  trashFocus: false,
  channels: [],
};
export async function getSettings(): Promise<Settings> {
  const r = await q<{ data: any }>('SELECT data FROM settings WHERE id = 1');
  const d = r[0]?.data || {};
  // Umbau auf Serien und Dokus: Der alte Trash-TV-Fokus (früher an) gilt erst wieder, wenn du ihn danach selbst einschaltest.
  const trashFocus = d.focusV2 ? d.trashFocus === true : false;
  return { ...DEFAULT_SETTINGS, ...d, trashFocus, interests: { ...DEFAULT_SETTINGS.interests, ...(d.interests || {}) } };
}
export async function patchSettings(patch: Partial<Settings>) {
  const cur = await getSettings();
  const next = { ...cur, ...patch, focusV2: true };
  await q(`INSERT INTO settings (id, data) VALUES (1, $1) ON CONFLICT (id) DO UPDATE SET data = EXCLUDED.data`, [JSON.stringify(next)]);
  return next;
}

/* ---------- Listen ---------- */
export type Item = { media_type: 'tv' | 'movie'; tmdb_id: number; list: 'watching' | 'watch' | 'done'; title: string; poster: string | null; added_at: string;
  /** Zahl ausgestrahlter Folgen beim letzten Abgleich */ aired?: number | null;
  /** Anbieter-Schlüssel beim letzten Abgleich */ prov?: string[] | null;
  /** Seit wann bei einem deiner Dienste (nur Watchlist) */ avail_since?: string | null };
export const getItems = () => q<Item>('SELECT * FROM items ORDER BY added_at DESC');
export async function getItem(type: string, id: number) {
  return (await q<Item>('SELECT * FROM items WHERE media_type = $1 AND tmdb_id = $2', [type, id]))[0] || null;
}
export async function setItem(type: string, id: number, list: string | null, title: string, poster: string | null) {
  if (!list) return q('DELETE FROM items WHERE media_type = $1 AND tmdb_id = $2', [type, id]);
  return q(`INSERT INTO items (media_type, tmdb_id, list, title, poster) VALUES ($1,$2,$3,$4,$5)
            ON CONFLICT (media_type, tmdb_id) DO UPDATE SET list = EXCLUDED.list, title = EXCLUDED.title, poster = EXCLUDED.poster`,
    [type, id, list, title, poster]);
}

/* ---------- Gesehene Folgen ---------- */
export async function getSeen(id: number): Promise<Set<string>> {
  const r = await q<{ season: number; episode: number }>('SELECT season, episode FROM seen WHERE tmdb_id = $1', [id]);
  return new Set(r.map(x => `${x.season}-${x.episode}`));
}
export async function getSeenMany(ids: number[]): Promise<Map<number, Set<string>>> {
  const m = new Map<number, Set<string>>();
  ids.forEach(i => m.set(i, new Set()));
  if (!ids.length) return m;
  const r = await q<{ tmdb_id: number; season: number; episode: number }>('SELECT tmdb_id, season, episode FROM seen WHERE tmdb_id = ANY($1::int[])', [ids]);
  r.forEach(x => m.get(x.tmdb_id)?.add(`${x.season}-${x.episode}`));
  return m;
}
export async function markSeen(id: number, eps: [number, number][]) {
  if (!eps.length) return;
  await q(`INSERT INTO seen (tmdb_id, season, episode) SELECT $1, s, e FROM unnest($2::int[], $3::int[]) AS t(s, e) ON CONFLICT DO NOTHING`,
    [id, eps.map(x => x[0]), eps.map(x => x[1])]);
}
export const unmarkSeen = (id: number, s: number, e: number) => q('DELETE FROM seen WHERE tmdb_id = $1 AND season = $2 AND episode = $3', [id, s, e]);

/** Merker der Automatik speichern (nur gesetzte Felder). */
export async function patchItem(type: string, id: number, f: { list?: string; aired?: number; prov?: string[]; avail_since?: string | null }) {
  const cols = Object.keys(f).filter(c => ['list', 'aired', 'prov', 'avail_since'].includes(c));
  if (!cols.length) return;
  await q(`UPDATE items SET ${cols.map((c, i) => `${c} = $${i + 3}`).join(', ')} WHERE media_type = $1 AND tmdb_id = $2`,
    [type, id, ...cols.map(c => (f as any)[c])]);
}

/** Geschaute Folgen der letzten Tage pro Serie. Massen-Markierungen ("bis hier gesehen", Automatik) zählen nicht. */
export async function seenRecently(days = 30): Promise<Map<number, number>> {
  const r = await q<{ tmdb_id: number; n: string }>(`
    SELECT tmdb_id, count(*) AS n FROM seen s
    WHERE seen_at > now() - make_interval(days => $1::int)
      AND (SELECT count(*) FROM seen x WHERE x.tmdb_id = s.tmdb_id AND x.seen_at = s.seen_at) <= 3
    GROUP BY tmdb_id`, [days]);
  return new Map(r.map(x => [x.tmdb_id, Number(x.n)]));
}

/* ---------- Vorberechnete Ergebnisse ---------- */
export async function getComputed<T = any>(key: string): Promise<{ sig: string; data: T; age: number } | null> {
  const r = await q<{ sig: string; data: T; age: number }>(`SELECT sig, data, EXTRACT(EPOCH FROM now() - updated_at)::float AS age FROM computed WHERE key = $1`, [key]);
  return r[0] || null;
}
export async function setComputed(key: string, sig: string, data: any) {
  await q(`INSERT INTO computed (key, sig, data, updated_at) VALUES ($1, $2, $3, now())
           ON CONFLICT (key) DO UPDATE SET sig = EXCLUDED.sig, data = EXCLUDED.data, updated_at = now()`, [key, sig, JSON.stringify(data)]);
}
/** Alle gesehenen Folgen auf einmal (eine Abfrage). */
export async function getSeenAll(): Promise<Map<number, Set<string>>> {
  const m = new Map<number, Set<string>>();
  const r = await q<{ tmdb_id: number; season: number; episode: number }>('SELECT tmdb_id, season, episode FROM seen');
  r.forEach(x => { if (!m.has(x.tmdb_id)) m.set(x.tmdb_id, new Set()); m.get(x.tmdb_id)!.add(`${x.season}-${x.episode}`); });
  return m;
}
