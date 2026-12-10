import { NextResponse } from 'next/server';
export const ok = (data: any = { ok: true }) => NextResponse.json(data);
export const fail = (e: any, status = 500) => NextResponse.json({ error: String(e?.message || e) }, { status });
export const int = (v: any) => { const n = Number(v); return Number.isInteger(n) ? n : NaN; };
