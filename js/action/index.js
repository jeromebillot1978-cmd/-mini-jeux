import { robots } from './robots.js'; import { rue } from './rue.js'; import { chars } from './chars.js'; import { ring } from './ring.js'; import { saloon } from './saloon.js'; import { avions } from './avions.js';
export const ACTION = [rue, robots, ring, chars, saloon, avions];
export const actionById = Object.fromEntries(ACTION.map((g) => [g.id, g]));
