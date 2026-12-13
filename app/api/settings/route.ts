import { NextRequest } from 'next/server';
import { patchSettings } from '@/lib/db';
import { ok, fail } from '@/lib/api';

const KEYS = ['services', 'prices', 'interests', 'spoiler', 'quickstartDone', 'hidden', 'trashFocus', 'channels'];
export async function POST(req: NextRequest) {
  try {
    const b = await req.json();
    const patch: any = {};
    for (const k of KEYS) if (k in b) patch[k] = b[k];
    if ('channels' in patch) patch.channels = (Array.isArray(patch.channels) ? patch.channels : [])
      .filter((c: any) => /^UC[\w-]{22}$/.test(c?.id)).slice(0, 100)
      .map((c: any) => ({ id: c.id, title: String(c.title || '').slice(0, 100), thumb: /^https:\/\//.test(c.thumb || '') ? c.thumb : null }));
    return ok(await patchSettings(patch));
  } catch (e) { return fail(e); }
}
