'use client';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { useEffect, useRef, useState } from 'react';
import { IHome, IList, ICal, ICompass, IUser } from './icons';

const TABS = [
  { href: '/', label: 'Heute', Icon: IHome },
  { href: '/listen', label: 'Listen', Icon: IList },
  { href: '/kalender', label: 'Kalender', Icon: ICal },
  { href: '/tipps', label: 'Entdecken', Icon: ICompass, also: ['/suche', '/entdecken', '/tv'] },
  { href: '/profil', label: 'Profil', Icon: IUser },
];
const isOn = (t: (typeof TABS)[number], path: string) =>
  t.href === '/' ? path === '/' : path.startsWith(t.href) || (t.also || []).some(a => path.startsWith(a));

export default function TabBar() {
  const path = usePathname();
  const router = useRouter();
  // Angetippter Tab: sofort hervorheben, bis die Seite da ist (sonst wirkt ein Tipp bei langsamer Antwort verschluckt).
  const [pending, setPending] = useState<string | null>(null);
  const touch = useRef<{ x: number; y: number; href: string } | null>(null);
  useEffect(() => { setPending(null); }, [path]);
  // Die vorbereiteten Ladebildschirme der Tabs verfallen nach einigen Minuten. Ohne sie wartet ein Tipp
  // auf die ganze Seite. Deshalb beim Start, beim Zurückkehren in die App und alle 4 Minuten neu vorbereiten.
  useEffect(() => {
    const warm = () => { if (document.visibilityState === 'visible') TABS.forEach(t => router.prefetch(t.href)); };
    warm();
    const iv = setInterval(warm, 4 * 60 * 1000);
    document.addEventListener('visibilitychange', warm);
    addEventListener('pageshow', warm);
    return () => { clearInterval(iv); document.removeEventListener('visibilitychange', warm); removeEventListener('pageshow', warm); };
  }, [router]);
  useEffect(() => {
    if (!pending) return;
    // Auch Wechsel, die nur die Adresse hinter „?“ ändern (z. B. Entdecken › NDR zurück zu Reality), beenden das Warten.
    const iv = setInterval(() => { if (location.pathname + location.search === pending) setPending(null); }, 120);
    const t = setTimeout(() => setPending(null), 15000);
    return () => { clearInterval(iv); clearTimeout(t); };
  }, [pending]);
  if (path === '/login' || path === '/start') return null;

  const go = (href: string) => {
    // Erneutes Tippen auf die geöffnete Seite: nach oben scrollen statt neu laden.
    if (location.pathname + location.search === href) { document.getElementById('main')?.scrollTo({ top: 0, behavior: 'smooth' }); return; }
    setPending(href);
    router.push(href);
  };
  return (
    <>
      {pending && <div className="navprog" aria-hidden="true" />}
      <nav className="tabs" aria-label="Bereiche">
        {TABS.map(t => {
          const on = pending ? pending === t.href : isOn(t, path);
          return (
            <Link key={t.href} href={t.href} className={on ? 'on' : ''} aria-current={on ? 'page' : undefined}
              // iPhone: schon beim Loslassen des Fingers wechseln, nicht erst beim nachgelagerten Klick.
              onTouchStart={e => { const p = e.touches[0]; touch.current = { x: p.clientX, y: p.clientY, href: t.href }; }}
              onTouchEnd={e => {
                const s = touch.current, p = e.changedTouches[0];
                touch.current = null;
                if (!s || s.href !== t.href || Math.abs(p.clientX - s.x) > 12 || Math.abs(p.clientY - s.y) > 12) return;
                e.preventDefault();
                go(t.href);
              }}
              onClick={e => { if (e.metaKey || e.ctrlKey || e.shiftKey) return; e.preventDefault(); go(t.href); }}>
              <t.Icon />{t.label}
            </Link>
          );
        })}
      </nav>
    </>
  );
}
