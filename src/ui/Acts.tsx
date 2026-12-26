import { useState } from 'react';
import { save, share, useStore } from '../lib/store';
import type { Post } from '../lib/types';
import { Icon } from './icons';
export type Vote = (p: Post, v: 1 | -1) => void;
/** Like, less, save, share. The same four everywhere: a row under a post, or a column beside a video. */
export function Acts({ post, onVote, className = '' }: { post: Post; onVote: Vote; className?: string }) {
  const v = useStore((s) => s.reactions.get(post.id)?.v), saved = useStore((s) => s.saved.has(post.id)), [pop, setPop] = useState(0);
  return <div className={'acts ' + className}>
    <button className={v === 1 ? 'lit' : ''} aria-pressed={v === 1} aria-label="Like: show more of this" onClick={() => { if (v !== 1) setPop(pop + 1); onVote(post, 1); }}><span key={pop} className={pop ? 'pop' : ''}><Icon name="like" fill={v === 1} /></span></button>
    <button className={v === -1 ? 'lit' : ''} aria-pressed={v === -1} aria-label="Less like this" onClick={() => onVote(post, -1)}><Icon name="less" /></button>
    <button className={saved ? 'lit' : ''} aria-pressed={saved} aria-label="Save" onClick={() => save(post)}><Icon name="saved" fill={saved} /></button>
    <button aria-label="Share" onClick={() => share(post)}><Icon name="share" /></button>
  </div>;
}
