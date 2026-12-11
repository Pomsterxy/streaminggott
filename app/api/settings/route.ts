import { NextRequest } from 'next/server';
import { patchSettings } from '@/lib/db';
import { ok, fail } from '@/lib/api';

const KEYS = ['services', 'prices', 'interests', 'spoiler', 'quickstartDone', 'hidden', 'trashFocus'];
export async function POST(req: NextRequest) {
  try {
    const b = await req.json();
    const patch: any = {};
    for (const k of KEYS) if (k in b) patch[k] = b[k];
    return ok(await patchSettings(patch));
  } catch (e) { return fail(e); }
}
