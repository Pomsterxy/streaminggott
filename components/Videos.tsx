import type { Video } from '@/lib/youtube';
import { rel } from '@/lib/date';
import { IPlay } from './icons';

export function VideoRow({ videos }: { videos: Video[] }) {
  return (
    <div className="car">{videos.map(v => (
      <a key={v.id} href={`https://www.youtube.com/watch?v=${v.id}`} target="_blank" rel="noopener noreferrer" className="wide vid">
        <div className="art">{v.thumb && <img src={v.thumb} alt="" loading="lazy" />}<span className="yt"><IPlay /></span></div>
        <div className="ct">{v.title}</div>
        <div className="cs">{v.channel}{v.date ? ` · ${rel(v.date)}` : ''}</div>
        <span className="tag">{v.reason}</span>
      </a>))}
    </div>
  );
}
