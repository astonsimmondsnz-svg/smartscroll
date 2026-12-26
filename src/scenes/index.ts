import ai from './ai'; import maths from './maths'; import mind from './mind'; import science from './science'; import space from './space'; import world from './world';
import type { Scene } from './types';
export const SCENES: Record<string, Scene> = { ...space, ...ai, ...science, ...maths, ...world, ...mind };
