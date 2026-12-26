import type { Topic } from './topics';
import type { CardVisual } from './cards';
interface Base { id: string; topic: Topic; tags: string[]; title: string; source: { name: string; url: string }; date?: string }
export interface VideoPost extends Base { kind: 'video'; yt: string; channel: string; text?: string; /** Views compared with this channel's usual: 2 means twice as many. */ pop?: number; /** Made by the company it is about. */ promo?: boolean }
export interface DemoPost extends Base { kind: 'demo'; media: string; video: boolean; text: string; votes: number; code?: string; page?: string }
export interface NewsPost extends Base { kind: 'news'; image: string; text: string; promo?: boolean }
export interface PicturePost extends Base { kind: 'picture'; image: string; w?: number; h?: number; text: string; credit?: string }
export interface PastPost extends Base { kind: 'past'; image: string; year: number; /** month-day, so today's can come first */ md: string; text: string; credit?: string }
export interface CardPost extends Base { kind: 'card'; text: string; learned: string; visual: CardVisual }
export type Post = VideoPost | DemoPost | NewsPost | PicturePost | PastPost | CardPost;
export type Kind = Post['kind'];
