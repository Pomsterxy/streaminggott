import { Pool } from 'pg';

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
};
export const DEFAULT_SETTINGS: Settings = {
  services: {},
  prices: {},
  interests: { g: ['Reality', 'Krimi', 'Doku'], m: ['trashig', 'spannend'], tp: ['Dating-Shows', 'Promi-Shows', 'Reality-Wettkämpfe', 'Doku-Soaps'], no: ['Kochshows'] },
  spoiler: true,
  quickstartDone: false,
};
export async function getSettings(): Promise<Settings> {
  const r = await q<{ data: any }>('SELECT data FROM settings WHERE id = 1');
  const d = r[0]?.data || {};
  return { ...DEFAULT_SETTINGS, ...d, interests: { ...DEFAULT_SETTINGS.interests, ...(d.interests || {}) } };
}
export async function patchSettings(patch: Partial<Settings>) {
  const cur = await getSettings();
  const next = { ...cur, ...patch };
  await q(`INSERT INTO settings (id, data) VALUES (1, $1) ON CONFLICT (id) DO UPDATE SET data = EXCLUDED.data`, [JSON.stringify(next)]);
  return next;
}

/* ---------- Listen ---------- */
export type Item = { media_type: 'tv' | 'movie'; tmdb_id: number; list: 'watching' | 'watch' | 'done'; title: string; poster: string | null; added_at: string };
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
