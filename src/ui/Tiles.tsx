import type { CSSProperties } from 'react';
import { PALETTE } from '../lib/cards';
import { TOPICS } from '../lib/topics';
import type { Post } from '../lib/types';
import { Icon } from './icons';
export const colours = (p: Post['topic']) => { const c = PALETTE[p]; return { '--c-bg': c.bg, '--c-ink': c.ink, '--c-pop': c.pop, '--c-alt': c.alt, '--c-soft': c.soft } as CSSProperties; };
export function Tile({ post, onOpen }: { post: Post; onOpen: () => void }) {
  const img = post.kind === 'video' ? `https://i.ytimg.com/vi/${post.yt}/oar2.jpg` : 'image' in post ? post.image : null;
  return <button className={`tile k-${post.kind}`} style={colours(post.topic)} onClick={onOpen}>
    {img ? <img src={img} alt="" loading="lazy" referrerPolicy={post.kind === 'news' ? 'no-referrer' : undefined} onError={(e) => { const i = e.currentTarget; if (post.kind === 'video' && !i.src.includes('hqdefault')) i.src = `https://i.ytimg.com/vi/${post.yt}/hqdefault.jpg`; else i.style.visibility = 'hidden'; }} /> : post.kind === 'demo' && !post.video ? <img src={post.media} alt="" loading="lazy" /> : post.kind === 'demo' ? <video src={post.media + '#t=0.5'} preload="metadata" muted playsInline /> : null}
    <span>{post.kind === 'video' && <Icon name="play" size={14} fill />}{post.title}</span></button>;
}
export const Grid = ({ posts, onOpen }: { posts: Post[]; onOpen: (i: number) => void }) => <div className="grid3">{posts.map((p, i) => <Tile key={p.id} post={p} onOpen={() => onOpen(i)} />)}</div>;
export const topicName = (p: Post) => TOPICS[p.topic].name;
