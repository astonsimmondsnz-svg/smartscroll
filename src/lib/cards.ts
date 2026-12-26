import type { Topic } from './topics';
/** What a visual card can show. Everything is drawn by code; only stories and comparisons use pictures. */
export type CardVisual =
  | { type: 'guess'; options: string[]; answer: number; reveal: string; big?: string; art?: string }
  | { type: 'myth'; truth: string; is?: 'myth' | 'fact' | 'half'; art?: string }
  | { type: 'scale'; mode: 'bars' | 'circles'; unit: string; items: { name: string; value: number; show?: string; hi?: boolean }[] }
  | { type: 'timeline'; events: { at: number; label: string; hi?: boolean; show?: string }[]; gap?: string }
  | { type: 'map'; points: { lat: number; lon: number; label?: string; hi?: boolean; side?: 'l' | 'r' }[]; route?: boolean; box?: [number, number, number, number] }
  | { type: 'stat'; value: number; decimals?: number; prefix?: string; suffix?: string; /** Straight after the number. */ unit?: string; /** A year: no comma. */ year?: boolean; dots?: { of: number; on: number; label: string } }
  | { type: 'compare'; a: { image: string; label: string }; b: { image: string; label: string }; credit: string }
  | { type: 'story'; panels: { image?: string; text: string }[]; credit?: string }
  | { type: 'scene'; scene: string };
/** One poster colour set per topic. bg: background, ink: text, pop and alt: accents. */
export interface Palette { bg: string; ink: string; pop: string; alt: string; soft: string }
export const PALETTE: Record<Topic, Palette> = {
  ai: { bg: '#c9f24b', ink: '#12160a', pop: '#2b2ce6', alt: '#ff4f1f', soft: '#a9d02f' },
  space: { bg: '#0d1640', ink: '#f5f0de', pop: '#ffb21e', alt: '#7f97ff', soft: '#22307a' },
  history: { bg: '#74172a', ink: '#fff1dc', pop: '#ffc83d', alt: '#ff8f6b', soft: '#94293f' },
  science: { bg: '#f7c600', ink: '#1a1400', pop: '#c81e3a', alt: '#1540e0', soft: '#dba900' },
  nature: { bg: '#0f5239', ink: '#f2f8df', pop: '#ff9d57', alt: '#a6ea6a', soft: '#1f6e50' },
  engineering: { bg: '#f4671d', ink: '#1b0b03', pop: '#fff3df', alt: '#0e2c4b', soft: '#d9530f' },
  maths: { bg: '#e9edf3', ink: '#0f1317', pop: '#e6291c', alt: '#1448e8', soft: '#c6cedb' },
  mind: { bg: '#ffb0c6', ink: '#2a0818', pop: '#b0002f', alt: '#4527cf', soft: '#f08cab' },
  cities: { bg: '#24344d', ink: '#f7f1e3', pop: '#ff8a3d', alt: '#8ec5ff', soft: '#3a4f70' },
  fitness: { bg: '#7de0c0', ink: '#04211a', pop: '#d4260f', alt: '#1b3fd6', soft: '#57c4a2' },
  world: { bg: '#0a5f68', ink: '#f6faee', pop: '#ffd23f', alt: '#8fe3d4', soft: '#1a7a84' },
};

export const statText = (v: Extract<CardVisual, { type: 'stat' }>) => `${v.prefix ?? ''}${v.year ? v.value : v.value.toLocaleString(undefined, { maximumFractionDigits: v.decimals ?? 0 }).replace('-', '−')}${v.unit ?? ''}`;
/** Some number cards read on from the number: "99.86%" then "of everything in the solar system". Away from the card, the title needs the number too. */
export const fullTitle = (p: { title: string; kind: string; visual?: CardVisual }) => (p.visual?.type === 'stat' && /^[a-z]/.test(p.title) ? `${statText(p.visual)} ${p.title}` : p.title);
