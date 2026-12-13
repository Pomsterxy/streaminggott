import Link from 'next/link';
import Header from '@/components/Header';
import ChannelManager from '@/components/ChannelManager';
import { getSettings } from '@/lib/db';

export const dynamic = 'force-dynamic';

export default async function Kanaele() {
  const s = await getSettings();
  return (
    <>
      <Header title="Deine Kanäle" sub="YouTube-Kanäle, denen du folgst" right={<Link href="/entdecken?t=yt" className="sm">Fertig</Link>} />
      <ChannelManager initial={s.channels || []} />
    </>
  );
}
