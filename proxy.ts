import { NextRequest, NextResponse } from 'next/server';
import { COOKIE, sessionToken, safeEqual } from './lib/auth';

// Schützt die ganze App mit dem Passwort aus APP_PASSWORD.
export async function proxy(req: NextRequest) {
  const token = await sessionToken();
  const got = req.cookies.get(COOKIE)?.value || '';
  if (token && got && safeEqual(got, token)) return NextResponse.next();
  if (req.nextUrl.pathname.startsWith('/api/')) return NextResponse.json({ error: 'Nicht angemeldet' }, { status: 401 });
  const url = req.nextUrl.clone();
  url.pathname = '/login';
  url.search = '';
  return NextResponse.redirect(url);
}

export const config = {
  matcher: ['/((?!login|api/login|ical/|_next/|icons/|entwurf|manifest.webmanifest|sw.js|favicon).*)'],
};
