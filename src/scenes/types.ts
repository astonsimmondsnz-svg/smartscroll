import type { Palette } from '../lib/cards';
/** Everything a scene gets for one frame. Sizes are in CSS pixels. */
export interface Kit {
  c: CanvasRenderingContext2D; w: number; h: number; /** Seconds since it started. */ t: number; dt: number; /** The slider. */ v: number; /** Finger or mouse. */ p: { x: number; y: number; down: boolean; /** Goes up by one per tap. */ taps: number }; C: Palette; /** The scene's own memory. */ s: any; // eslint-disable-line
  text(s: string, x: number, y: number, o?: { size?: number; color?: string; align?: CanvasTextAlign; weight?: number; base?: CanvasTextBaseline }): void;
  dot(x: number, y: number, r: number, color: string): void; line(x1: number, y1: number, x2: number, y2: number, color: string, width?: number, dash?: number[]): void; path(pts: number[][], color: string, width?: number, close?: boolean): void;
}
export interface Slider { min: number; max: number; step?: number; start: number; label: string; show?: (v: number) => string }
export interface Scene { draw(k: Kit): void; slider?: Slider; /** Words on the button, for scenes you tap. */ button?: string; /** Lets you touch the picture itself. */ touch?: string; live?: (s: any, v: number) => string } // eslint-disable-line
