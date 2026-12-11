import Header from '@/components/Header';
import SearchBox from '@/components/SearchBox';

export default async function Suche({ searchParams }: { searchParams: Promise<{ q?: string }> }) {
  const { q = '' } = await searchParams;
  return <><Header title="Suche" /><SearchBox initial={q.slice(0, 100)} /></>;
}
