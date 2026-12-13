import { NextRequest, NextResponse } from 'next/server';
import { thumbFor } from '@/lib/thumb';

// Leitet auf das Standbild einer Sendung weiter; ohne Bild kommt ein schlichter Platzhalter.
const PH = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 16 9"><defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#1e3a6b"/><stop offset="1" stop-color="#0b0d14"/></linearGradient></defs><rect width="16" height="9" fill="url(#g)"/><text x="8" y="5.6" font-size="2.6" font-family="sans-serif" font-weight="700" fill="#fff" fill-opacity=".55" text-anchor="middle">NDR</text></svg>`;

export async function GET(req: NextRequest) {
  const u = req.nextUrl.searchParams.get('u') || '';
  const src = process.env.TMDB_MOCK === '1' ? '' : await thumbFor(u);
  if (src) return NextResponse.redirect(src, { status: 302, headers: { 'Cache-Control': 'private, max-age=86400' } });
  return new NextResponse(PH, { headers: { 'Content-Type': 'image/svg+xml', 'Cache-Control': 'private, max-age=3600' } });
}
