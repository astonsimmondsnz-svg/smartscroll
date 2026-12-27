import { useState } from 'react';
import { BIG, SMALL, isStub, still } from '../lib/youtube';
/** Tries each size in turn, and stays invisible until a real picture has loaded. */
function One({ yt, sizes, className, lazy }: { yt: string; sizes: string[]; className: string; lazy?: boolean }) {
  const [n, setN] = useState(0), [ok, setOk] = useState(false), next = () => setN((x) => x + 1);
  return n < sizes.length ? <img className={'still ' + className} data-ok={ok || undefined} src={still(yt, sizes[n])} alt="" draggable={false} loading={lazy ? 'lazy' : undefined} onError={next} onLoad={(e) => (isStub(e.currentTarget) ? next() : setOk(true))} /> : null;
}
/** A video's picture. The small one arrives fast; with `sharp` the full one fades in over it. */
export const Still = ({ yt, sharp, lazy }: { yt: string; sharp?: boolean; lazy?: boolean }) => <><One yt={yt} sizes={SMALL} className="small" lazy={lazy} />{sharp && <One yt={yt} sizes={BIG} className="sharp" lazy={lazy} />}</>;
