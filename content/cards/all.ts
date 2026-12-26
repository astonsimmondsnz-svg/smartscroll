import ai from './ai.ts'; import notes from './notes.ts'; import history from './history.ts'; import { engineering, maths, mind, nature, world } from './rest.ts'; import science from './science.ts'; import space from './space.ts';
export const CARDS = [...space, ...ai, ...history, ...science, ...nature, ...engineering, ...maths, ...mind, ...world, ...notes];
