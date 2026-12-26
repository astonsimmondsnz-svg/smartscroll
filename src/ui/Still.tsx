import { isStub, nextStill, stillUrl } from '../lib/youtube';
/** A video's picture, whichever size YouTube has. It stays invisible until a real one has loaded. */
export function Still({ yt, className, lazy }: { yt: string; className?: string; lazy?: boolean }) {
  const next = (i: HTMLImageElement) => { if (nextStill(yt, i.src)) i.src = stillUrl(yt); else i.style.visibility = 'hidden'; };
  return <img className={'still ' + (className ?? '')} src={stillUrl(yt)} alt="" draggable={false} loading={lazy ? 'lazy' : undefined} onError={(e) => next(e.currentTarget)} onLoad={(e) => { if (isStub(e.currentTarget)) next(e.currentTarget); else e.currentTarget.dataset.ok = ''; }} />;
}
