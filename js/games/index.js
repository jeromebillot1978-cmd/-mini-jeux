// Registre des 25 mini-jeux. Pour en ajouter un : créer l'objet de définition et l'ajouter ici.
import { dodge, shooter, defense, arena, laser } from './action.js';
import { sprint, obstacles, checkpoints } from './course.js';
import { platforms, precision, balance } from './adresse.js';
import { maze, memory, rotate, align } from './puzzle.js';
import { click, reaction, sequence } from './reflexe.js';
import { coins, gems, crystals } from './collecte.js';
import { traps, meteors, sumo, stack } from './arcade.js';
import { sniper, ballblast, blockpuzzle } from './extra.js';

export const CATS = {
  action: { name: 'Action', color: '#ff4d6d' }, course: { name: 'Course', color: '#ff9f1c' }, adresse: { name: 'Adresse', color: '#3dffa8' },
  puzzle: { name: 'Puzzle', color: '#7c5cff' }, reflexe: { name: 'Réflexe', color: '#22e1ff' }, collecte: { name: 'Collecte', color: '#ffd23f' }, arcade: { name: 'Arcade', color: '#ff4fd8' },
};
export const GAMES = [dodge, shooter, sniper, defense, arena, laser, sprint, obstacles, checkpoints, platforms, precision, balance,
  blockpuzzle, maze, memory, rotate, align, click, reaction, sequence, coins, gems, crystals, ballblast, traps, meteors, sumo, stack];
export const byId = Object.fromEntries(GAMES.map((g) => [g.id, g]));
