import { NextRequest, NextResponse } from 'next/server';
import { COOKIE, sessionToken, safeEqual } from '@/lib/auth';

export async function POST(req: NextRequest) {
  const form = await req.formData();
  const pw = String(form.get('password') || '');
  const token = await sessionToken();
  const back = (err: string) => NextResponse.redirect(new URL(`/login?f=${err}`, req.url), 303);
  if (!token) return back('nopw');
  const given = await (async () => { const b = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(`streaminggott:${pw}`)); return Array.from(new Uint8Array(b)).map(x => x.toString(16).padStart(2, '0')).join(''); })();
  if (!safeEqual(given, token)) { await new Promise(r => setTimeout(r, 600)); return back('falsch'); }
  const res = NextResponse.redirect(new URL('/', req.url), 303);
  res.cookies.set(COOKIE, token, { httpOnly: true, secure: req.nextUrl.protocol === 'https:', sameSite: 'lax', path: '/', maxAge: 60 * 60 * 24 * 365 });
  return res;
}
