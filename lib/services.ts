// Streamingdienste: Zuordnung der TMDB-/JustWatch-Anbieternamen zu "deinen" Diensten.
export type Service = { key: string; name: string; color: string; match: RegExp; abo?: boolean; free?: boolean; price?: number };

export const SERVICES: Service[] = [
  { key: 'prime', name: 'Prime Video', color: '#1aa3e8', match: /amazon prime video|^prime video/i, abo: true, price: 8.99 },
  { key: 'disney', name: 'Disney+', color: '#4f6bff', match: /disney/i, abo: true, price: 9.99 },
  { key: 'apple', name: 'Apple TV+', color: '#e5e5ea', match: /apple tv\+|apple tv plus/i, abo: true, price: 9.99 },
  { key: 'rtl', name: 'RTL+', color: '#ff453a', match: /^rtl\+|^rtl plus/i, abo: true, price: 6.99 },
  { key: 'joyn', name: 'Joyn', color: '#ffd60a', match: /^joyn/i, abo: true, price: 6.99 },
  { key: 'netflix', name: 'Netflix', color: '#e50914', match: /netflix/i, price: 13.99 },
  { key: 'wow', name: 'WOW', color: '#bf5af2', match: /^wow\b/i, price: 9.99 },
  { key: 'yt', name: 'YouTube', color: '#ff2d2d', match: /^youtube(?! premium)/i, free: true },
  { key: 'ard', name: 'ARD Mediathek', color: '#5b9bff', match: /\bard\b/i, free: true },
  { key: 'zdf', name: 'ZDF Mediathek', color: '#ff9f0a', match: /\bzdf/i, free: true },
  { key: 'arte', name: 'arte', color: '#ff6b3d', match: /\barte\b/i, free: true },
  { key: '3sat', name: '3sat', color: '#c8c8c8', match: /3sat/i, free: true },
];

export const PAID = SERVICES.filter(s => !s.free);

export type Provider = { id: number; name: string; logo: string | null; key: string | null; color: string; free: boolean; own: boolean; abo: boolean };

export function mapProviders(wp: any, active: Record<string, boolean>): { list: Provider[]; link: string | null } {
  const de = wp?.results?.DE;
  if (!de) return { list: [], link: null };
  const seen = new Set<number>();
  const list: Provider[] = [];
  for (const cat of ['flatrate', 'free', 'ads']) {
    for (const p of de[cat] || []) {
      if (seen.has(p.provider_id)) continue;
      seen.add(p.provider_id);
      const s = SERVICES.find(x => x.match.test(p.provider_name));
      const abo = !!s && !s.free && isActive(s.key, active);
      const free = cat !== 'flatrate' || !!s?.free;
      // Bei gleichem Dienst (z. B. "Netflix" und "Netflix mit Werbung") nur einen Eintrag zeigen.
      if (s && list.some(l => l.key === s.key)) continue;
      list.push({ id: p.provider_id, name: s?.name || p.provider_name, logo: p.logo_path || null, key: s?.key || null, color: s?.color || '#8e8e93', free, abo, own: abo || free });
    }
  }
  list.sort((a, b) => Number(b.own) - Number(a.own) || Number(b.abo) - Number(a.abo));
  return { list, link: de.link || null };
}

export function isActive(key: string, active: Record<string, boolean>) {
  if (active && key in active) return !!active[key];
  return !!SERVICES.find(s => s.key === key)?.abo;
}
