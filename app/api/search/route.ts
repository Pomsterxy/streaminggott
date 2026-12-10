import { NextRequest } from 'next/server';
import { search, titleOf, yearOf } from '@/lib/tmdb';
import { getItems } from '@/lib/db';
import { ok, fail } from '@/lib/api';

export async function GET(req: NextRequest) {
  try {
    const qs = (req.nextUrl.searchParams.get('q') || '').trim().slice(0, 100);
    if (qs.length < 2) return ok({ results: [] });
    const [res, items] = await Promise.all([search(qs), getItems()]);
    const lists = new Map(items.map(i => [`${i.media_type}-${i.tmdb_id}`, i.list]));
    return ok({
      results: res.slice(0, 20).map((x: any) => ({
        id: x.id, type: x.media_type, title: titleOf(x), year: yearOf(x), poster: x.poster_path || null,
        list: lists.get(`${x.media_type}-${x.id}`) || null,
      })),
    });
  } catch (e) { return fail(e); }
}
