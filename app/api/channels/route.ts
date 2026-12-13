import { NextRequest } from 'next/server';
import { findChannels } from '@/lib/ytchannels';
import { ok, fail } from '@/lib/api';

export async function GET(req: NextRequest) {
  try { return ok({ results: await findChannels((req.nextUrl.searchParams.get('q') || '').slice(0, 200)) }); }
  catch (e) { return fail(e); }
}
