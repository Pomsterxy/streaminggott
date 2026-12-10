'use client';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { IHome, IList, ICal, ISearch, IUser } from './icons';

const TABS = [
  { href: '/', label: 'Heute', Icon: IHome },
  { href: '/listen', label: 'Listen', Icon: IList },
  { href: '/kalender', label: 'Kalender', Icon: ICal },
  { href: '/suche', label: 'Suche', Icon: ISearch },
  { href: '/profil', label: 'Profil', Icon: IUser },
];

export default function TabBar() {
  const path = usePathname();
  if (path === '/login' || path === '/start') return null;
  return (
    <nav className="tabs" aria-label="Bereiche">
      {TABS.map(({ href, label, Icon }) => {
        const on = href === '/' ? path === '/' : path.startsWith(href);
        return <Link key={href} href={href} className={on ? 'on' : ''} aria-current={on ? 'page' : undefined}><Icon />{label}</Link>;
      })}
    </nav>
  );
}
