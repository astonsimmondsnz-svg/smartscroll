import { ART } from './art.ts';
import type { CardVisual } from '../../src/lib/cards.ts';
import type { Topic } from '../../src/lib/topics.ts';
import type { CardPost } from '../../src/lib/types.ts';
/** id, narrow topics, title, text, the one line you take away, visual, source. A source with no "http" is a Wikipedia article. */
export type Row = [id: string, tags: string, title: string, text: string, learned: string, visual: CardVisual, source: string, sourceName?: string];
export const cards = (topic: Topic, rows: Row[]): CardPost[] => rows.map(([id, tags, title, text, learned, visual, src, name]) => ({ id: 'c:' + id, kind: 'card', topic, tags: tags.split(' ').filter(Boolean), title, text, learned, visual: visual.type === 'guess' || visual.type === 'myth' ? { ...visual, art: ART[id] } : visual, source: src.startsWith('http') ? { name: name ?? new URL(src).host.replace('www.', ''), url: src } : { name: 'Wikipedia', url: `https://en.wikipedia.org/wiki/${src.replaceAll(' ', '_')}` } }));
export const scene = (s: string): CardVisual => ({ type: 'scene', scene: s });
