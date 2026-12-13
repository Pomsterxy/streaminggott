'use client';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { IHome, IList, ICal, ICompass, IUser } from './icons';

const TABS = [
  { href: '/', label: 'Heute', Icon: IHome },
  { href: '/listen', label: 'Listen', Icon: IList },
  { href: '/kalender', label: 'Kalender', Icon: ICal },
  { href: '/entdecken', label: 'Entdecken', Icon: ICompass, also: ['/suche', '/tipps', '/tv'] },
  { href: '/profil', label: 'Profil', Icon: IUser },
];

export default function TabBar() {
  const path = usePathname();
  if (path === '/login' || path === '/start') return null;
  return (
    <nav className="tabs" aria-label="Bereiche">
      {TABS.map(({ href, label, Icon, also }: any) => {
        const on = href === '/' ? path === '/' : path.startsWith(href) || (also || []).some((a: string) => path.startsWith(a));
        return <Link key={href} href={href} className={on ? 'on' : ''} aria-current={on ? 'page' : undefined}><Icon />{label}</Link>;
      })}
    </nav>
  );
}
