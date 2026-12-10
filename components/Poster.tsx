import { img } from '@/lib/img';

export function Poster({ path, title, width }: { path?: string | null; title: string; width?: number }) {
  const src = img(path, 'w342');
  return (
    <span className="pt" style={width ? { width } : undefined}>
      {src ? <img src={src} alt="" loading="lazy" /> : <span className="ph">{title}</span>}
    </span>
  );
}

export function Still({ path, alt = '' }: { path?: string | null; alt?: string }) {
  const src = img(path, 'w780');
  return src ? <img src={src} alt={alt} loading="lazy" /> : null;
}

export function SvcTag({ name, color }: { name: string; color: string }) {
  return <span className="svc"><i style={{ background: color }} />{name}</span>;
}
