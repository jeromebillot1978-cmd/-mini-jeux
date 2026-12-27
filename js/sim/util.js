// Outils communs aux jeux de simulation
import { rr, txt, INK, PAPER } from '../board.js';
export { rr, disc, line, txt, cross, INK, PAPER } from '../board.js';
export { TAU, clamp, lerp, rnd, pick, dist, turn, layer, bar, hearts } from '../action/engine.js';
// Suit un doigt ou la souris : appui court, glissé
export class Touch { constructor(E) { this.E = E; this.on = false; } step() { const E = this.E, p = E.ptr, r = { tap: null, start: null, end: null, dx: 0, dy: 0, on: false }; const t = E.taps.find((q) => q.b !== 2); if (t) { this.on = true; this.x = this.sx = t.x; this.y = this.sy = t.y; this.mv = 0; r.start = { x: t.x, y: t.y }; } if (this.on) { if (p.down) { r.dx = p.x - this.x; r.dy = p.y - this.y; this.mv += Math.hypot(r.dx, r.dy); this.x = p.x; this.y = p.y; } else { this.on = false; r.end = { x: this.x, y: this.y }; if (this.mv < 14) r.tap = { x: this.sx, y: this.sy }; } } r.on = this.on; r.x = this.x; r.y = this.y; r.sx = this.sx; r.sy = this.sy; r.drag = this.mv >= 14; return r; } }
export const inR = (p, b) => p && p.x >= b.x && p.x <= b.x + b.w && p.y >= b.y && p.y <= b.y + b.h;
export function chip(c, x, y, s, { bg = 'rgba(10,27,31,.88)', col = PAPER, size = 21, align = 0 } = {}) { const z = c.getTransform().a / Math.min(2, devicePixelRatio || 1); if (z > 0 && size * z < 11) size = Math.min(size * 1.35, 11 / z); c.font = `700 ${size}px Bricolage,sans-serif`; const w = c.measureText(s).width + size * 1.2, X = align ? x : x - w / 2; rr(c, X, y - size * 0.85, w, size * 1.7, size * 0.55, bg); txt(c, s, X + w / 2, y, size, col, 700); return w; }
// Rangée de boutons en bas de l'écran
export function row(V, n, h = 92, max = 118) { const w = Math.min(max, (V.w - 20) / n), x = V.w / 2 - w * n / 2; return Array.from({ length: n }, (_, i) => ({ x: x + i * w + 4, y: V.h - h - 12, w: w - 8, h })); }
export const key = (c, b, on, off) => { rr(c, b.x, b.y + 6, b.w, b.h, 16, '#0a1b1f'); rr(c, b.x, b.y, b.w, b.h, 16, on ? '#f5c869' : off ? '#6f8386' : PAPER, INK, 3); };
