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
  | { type: 'scene'; scene: string }
  /** Only words: the title is the post. */
  | { type: 'text' }
  /** A post from one of the app's own accounts: the title is its first line. */
  | { type: 'post' };
/** The app's own accounts, one per topic. No picture, and always marked as written by AI. */
export const ACCOUNTS: Record<Topic, string> = { ai: 'SmartScroll AI', space: 'SmartScroll Space', history: 'SmartScroll History', science: 'SmartScroll Science', nature: 'SmartScroll Nature', engineering: 'SmartScroll Engineering', maths: 'SmartScroll Maths', mind: 'SmartScroll Body & Mind', cities: 'SmartScroll Cities', fitness: 'SmartScroll Fitness', world: 'SmartScroll World' };
/** What the drawings use, made for dark. pop and alt: bright marks. soft: quiet shapes. glow: the light behind the app. */
export interface Palette { bg: string; ink: string; pop: string; alt: string; soft: string; glow: string }
const BASE = { bg: '#14171b', ink: '#f4f3f0' };
export const PALETTE: Record<Topic, Palette> = {
  ai: { ...BASE, pop: '#7ee0b8', alt: '#ff9d7a', soft: '#2d4a44', glow: '#1d8f74' },
  space: { ...BASE, pop: '#ffbe4d', alt: '#8ea5ff', soft: '#333e72', glow: '#3346b8' },
  history: { ...BASE, pop: '#ff9b78', alt: '#ffd27a', soft: '#5c3436', glow: '#a8362f' },
  science: { ...BASE, pop: '#ffd84a', alt: '#7db4ff', soft: '#4d4526', glow: '#a88400' },
  nature: { ...BASE, pop: '#a4e06c', alt: '#ffb27a', soft: '#2c4e38', glow: '#1f8a50' },
  engineering: { ...BASE, pop: '#ff9450', alt: '#8cc8ff', soft: '#56382a', glow: '#c2521a' },
  maths: { ...BASE, pop: '#7fb0ff', alt: '#ff8f86', soft: '#34435f', glow: '#2f62c8' },
  mind: { ...BASE, pop: '#ff95b8', alt: '#b3a2ff', soft: '#573448', glow: '#b83a6c' },
  cities: { ...BASE, pop: '#8ccfff', alt: '#ffb074', soft: '#31475e', glow: '#2c78b0' },
  fitness: { ...BASE, pop: '#64e0c4', alt: '#ff9f8a', soft: '#24504a', glow: '#128f7c' },
  world: { ...BASE, pop: '#ffcf5c', alt: '#7fdccb', soft: '#264c50', glow: '#167a80' },
};

export const statText = (v: Extract<CardVisual, { type: 'stat' }>) => `${v.prefix ?? ''}${v.year ? v.value : v.value.toLocaleString(undefined, { maximumFractionDigits: v.decimals ?? 0 }).replace('-', '−')}${v.unit ?? ''}`;
/** Some number cards read on from the number: "99.86%" then "of everything in the solar system". Away from the card, the title needs the number too. */
export const fullTitle = (p: { title: string; kind: string; visual?: CardVisual }) => (p.visual?.type === 'stat' && /^[a-z]/.test(p.title) ? `${statText(p.visual)} ${p.title}` : p.title);
