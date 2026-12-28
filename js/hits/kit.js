// Outils communs aux jeux à succès
import { THREE } from '../sim/g3.js';
export { Stage, model, MAT, THREE, canvasTex, sea, units, People, sign, M_TREE, M_PINE, M_CLOUD, M_CAR } from '../sim/g3.js';
export { TAU, clamp, lerp, rnd, pick, txt, rr, chip, bar, hearts, Touch, inR, INK, PAPER } from '../sim/util.js';
// Glissés courts (haut, bas, gauche, droite) et appuis, au doigt, à la souris ou au clavier. Le geste compte dès qu'il est net.
export class Swipe {
  constructor(E) { this.E = E; this.on = false; }
  step() { const E = this.E, p = E.ptr, out = []; for (const k of ['left', 'right', 'up', 'down', 'spec']) if (E.press(k)) out.push(k === 'spec' ? 'tap' : k); const t = E.taps.find((q) => q.b !== 2); if (t) { this.on = true; this.x = t.x; this.y = t.y; this.did = false; }
    if (this.on) { const dx = p.x - this.x, dy = p.y - this.y, m = Math.max(Math.abs(dx), Math.abs(dy)); if (m > 34) { out.push(Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 'right' : 'left') : dy > 0 ? 'down' : 'up'); this.x = p.x; this.y = p.y; this.did = true; } if (!p.down) { this.on = false; if (!this.did) out.push('tap'); } } return out; }
}
export const ease = (k) => 1 - (1 - k) ** 3, back = (k) => 1 + 2.7 * (k - 1) ** 3 + 1.7 * (k - 1) ** 2;
export const mix = (a, b, k) => { const p = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16)), A = p(a), B = p(b); return '#' + A.map((v, i) => Math.round(v + (B[i] - v) * k).toString(16).padStart(2, '0')).join(''); };
// Étoile à cinq branches, à plat (y vers le haut)
export const starGeo = (R = 1, r = 0.48, h = 0.3) => { const s = new THREE.Shape(); for (let i = 0; i < 10; i++) { const a = i * Math.PI / 5, q = i % 2 ? r : R; s[i ? 'lineTo' : 'moveTo'](Math.sin(a) * q, Math.cos(a) * q); } s.closePath(); const g = new THREE.ExtrudeGeometry(s, { depth: h * 0.4, bevelEnabled: true, bevelSize: h * 0.35, bevelThickness: h * 0.3, bevelSegments: 1 }); g.rotateX(-Math.PI / 2); return g.index ? g.toNonIndexed() : g; };
// Cadre des points dans une zone de l'écran, au plus près et bien centrés
export function frame(G, pts, [x0, y0, x1, y1], pitch, fov = 30) { const go = (d, s) => G.view(0, Math.sin(pitch) * d, s + Math.cos(pitch) * d, 0, 0, s, fov), box = () => { let a = 1e9, b = -1e9, l = 1e9, r = -1e9; for (const p of pts) { const q = G.pr(...p); a = Math.min(a, q[1]); b = Math.max(b, q[1]); l = Math.min(l, q[0]); r = Math.max(r, q[0]); } return [l, a, r, b]; }; for (let d = 40; d < 460; d += 3) { let lo = -120, hi = 120, q; for (let i = 0; i < 18; i++) { const s = (lo + hi) / 2; go(d, s); q = box(); if (q[1] + q[3] > y0 + y1) lo = s; else hi = s; } if (q[0] >= x0 && q[2] <= x1 && q[1] >= y0 && q[3] <= y1) return; } }
