import { NextRequest } from 'next/server';
import { getSettings, patchSettings } from '@/lib/db';
import { ok, fail, int } from '@/lib/api';

// Einen Tipp dauerhaft ausblenden ("Interessiert mich nicht").
export async function POST(req: NextRequest) {
  try {
    const b = await req.json();
    const key = `${b.type === 'movie' ? 'movie' : 'tv'}-${int(b.id)}`;
    const s = await getSettings();
    await patchSettings({ hidden: [...new Set([...(s.hidden || []), key])].slice(-500) });
    return ok();
  } catch (e) { return fail(e); }
}
