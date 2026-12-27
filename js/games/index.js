// Registre des jeux. Pour en ajouter un : { id, name, tag, color, rules, size, start, draw, down/move/up, hint, done }.
import { couronnes, binaire, sudoku, nonogramme, demineur, lampes } from './deduction.js';
import { flux, ponts, circuit, tubes, parking, coffre } from './liaison.js';
export const GAMES = [couronnes, flux, sudoku, coffre, nonogramme, parking, circuit, binaire, demineur, ponts, tubes, lampes];
export const byId = Object.fromEntries(GAMES.map((g) => [g.id, g]));
