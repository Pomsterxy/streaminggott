import Link from 'next/link';
import Header from './Header';
import { ISearch } from './icons';

const TABS: [string, string, string][] = [
  ['tipps', 'Für dich', '/tipps'], ['tv', 'TV', '/tv'], ['ndr', 'NDR', '/entdecken?t=ndr'], ['yt', 'YouTube', '/entdecken?t=yt'], ['trash', 'Reality', '/entdecken?t=trash'],
];

/** Kopf aller Entdecken-Bereiche: Titel, Lupe zur Suche und Umschalter. */
export default function DiscoverHead({ active }: { active: string }) {
  return (
    <>
      <Header title="Entdecken" right={<Link href="/suche" className="icb" aria-label="Suche"><ISearch /></Link>} />
      <nav className="seg dseg" aria-label="Bereiche in Entdecken">
        {TABS.map(([k, l, h]) => <Link key={k} href={h} className={active === k ? 'on' : ''} aria-current={active === k ? 'page' : undefined} replace>{l}</Link>)}
      </nav>
    </>
  );
}
