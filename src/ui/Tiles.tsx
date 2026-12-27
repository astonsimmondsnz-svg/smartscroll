import { PALETTE, fullTitle, statText } from '../lib/cards';
import type { CardPost, Post } from '../lib/types';
import { SCENES } from '../scenes';
import { Thumb } from '../scenes/Thumb';
import { inks } from '../posts/Inline';
import { Icon } from './icons';
import { Still } from './Still';
function Art({ post }: { post: CardPost }) {
  const v = post.visual;
  if (v.type === 'scene' && SCENES[v.scene]) return <Thumb scene={SCENES[v.scene]} C={PALETTE[post.topic]} />;
  if (v.type === 'story' && v.panels.some((p) => p.image)) return <img src={v.panels.find((p) => p.image)!.image} alt="" loading="lazy" />;
  if (v.type === 'stat') { const n = statText(v); return <em className="n" style={{ fontSize: `${Math.min(44, 150 / n.length)}cqw` }}>{n}</em>; }
  if (v.type === 'guess' || v.type === 'myth') return <em>{('big' in v && v.big) || v.art}</em>;
  if (v.type === 'text' || v.type === 'post') return null;
  if (v.type === 'scale') { const m = Math.max(...v.items.map((i) => i.value)); return <em className="b">{v.items.slice(0, 5).map((i) => <i key={i.name} className={i.hi ? 'hi' : ''} style={{ width: `${Math.max(3, (i.value / m) * 100)}%` }} />)}</em>; }
  return <em>{v.type === 'map' ? '🗺️' : '⏳'}</em>;
}
export function Tile({ post, onOpen }: { post: Post; onOpen: () => void }) {
  const img = 'image' in post ? post.image : null;
  return <button className={`tile k-${post.kind}`} style={inks(post.topic)} onClick={onOpen}>
    {post.kind === 'video' ? <Still yt={post.yt} lazy /> : img ? <img src={img} alt="" loading="lazy" referrerPolicy="no-referrer" onError={(e) => (e.currentTarget.style.visibility = 'hidden')} /> : post.kind === 'demo' && !post.video ? <img src={post.media} alt="" loading="lazy" /> : post.kind === 'demo' ? <video src={post.media + '#t=0.5'} preload="metadata" muted playsInline /> : post.kind === 'card' ? <Art post={post} /> : null}
    <span><b>{post.kind === 'video' && <Icon name="play" size={14} fill />}{fullTitle(post)}</b></span></button>;
}
export const Grid = ({ posts, onOpen }: { posts: Post[]; onOpen: (i: number) => void }) => <div className="grid3">{posts.map((p, i) => <Tile key={p.id} post={p} onOpen={() => onOpen(i)} />)}</div>;
