// Plateau : canvas net à toute taille, gestes, animations. 1 case = 100 unités.
export const U = 100, INK = '#1c2f33', PAPER = '#f3ecdc', LINE = '#d3c8b0', RED = '#d43d2a', NIGHT = '#17353b';
export const HUES = ['#e8694a', '#f0b43c', '#7fb069', '#3f9e98', '#4d7fc4', '#9b72bd', '#e698b4', '#b3865a', '#c9d3d1', '#5f747a'];
const calm = matchMedia('(prefers-reduced-motion:reduce)').matches;
const out = (k) => 1 - Math.pow(1 - k, 3);

export function rr(c, x, y, w, h, r, fill, stroke, lw = 4) { c.beginPath(); c.roundRect(x, y, w, h, r); if (fill) { c.fillStyle = fill; c.fill(); } if (stroke) { c.strokeStyle = stroke; c.lineWidth = lw; c.stroke(); } }
export function disc(c, x, y, r, fill, stroke, lw = 6) { c.beginPath(); c.arc(x, y, Math.max(0, r), 0, 7); if (fill) { c.fillStyle = fill; c.fill(); } if (stroke) { c.strokeStyle = stroke; c.lineWidth = lw; c.stroke(); } }
export function line(c, pts, col, w, cap = 'round') { c.beginPath(); pts.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y))); c.strokeStyle = col; c.lineWidth = w; c.lineCap = cap; c.lineJoin = 'round'; c.stroke(); }
export function txt(c, s, x, y, size, col = INK, wt = 700) { c.font = `${wt} ${size}px Bricolage,system-ui,sans-serif`; c.fillStyle = col; c.textAlign = 'center'; c.textBaseline = 'alphabetic'; c.fillText(s, x, y + size * 0.35); }
export function cross(c, x, y, r, col, w = 9) { line(c, [[x - r, y - r], [x + r, y + r]], col, w); line(c, [[x + r, y - r], [x - r, y + r]], col, w); }
export function at(c, x, y, k, fn, rot = 0) { c.save(); c.translate(x, y); if (rot) c.rotate(rot); c.scale(k, k); fn(); c.restore(); }
// Carton épais posé sur la table
export function plate(c, x, y, w, h, fill = PAPER, m = 14) { rr(c, x - m, y - m + 16, w + 2 * m, h + 2 * m, 26, 'rgba(0,0,0,.28)'); rr(c, x - m, y - m + 8, w + 2 * m, h + 2 * m, 26, fill === PAPER ? '#cdbf9f' : '#0d2227'); rr(c, x - m, y - m, w + 2 * m, h + 2 * m, 26, fill); }
export function gridLines(c, w, h, col = LINE, lw = 4) { for (let x = 1; x < w; x++) line(c, [[x * U, 0], [x * U, h * U]], col, lw, 'butt'); for (let y = 1; y < h; y++) line(c, [[0, y * U], [w * U, y * U]], col, lw, 'butt'); }
export const cellAt = (p, w, h = w) => { const x = Math.floor(p.x / U), y = Math.floor(p.y / U); return x < 0 || y < 0 || x >= w || y >= h ? -1 : y * w + x; };

// Contexte transmis aux jeux
export class UI {
  constructor(hooks = {}) { this.h = hooks; this.pops = new Map(); this.tmp = {}; this.won = 0; this.marks = []; this.still = !!hooks.still; this.tool = null; }
  get now() { return performance.now(); }
  touch() { this.last = this.now; this.h.redraw?.(); }
  pop(k) { if (!this.still) { this.pops.set(k, this.now); this.touch(); } }
  k(key, d = 200) { const t = this.pops.get(key); if (t === undefined || calm || this.still) return 1; const v = (this.now - t) / d; return v >= 1 ? 1 : out(Math.max(0, v)); }
  b(x, y) { if (!this.won || calm || this.still) return 1; const v = (this.now - this.won - (x + y) * 45) / 380; return v <= 0 || v >= 1 ? 1 : 1 + 0.16 * Math.sin(v * Math.PI); }
  mark(x, y, r = 58) { if (!this.still) { this.marks.push([x, y, r, this.now]); this.touch(); } }
  snd(n, p) { this.h.snd?.(n, p); }
  say(t) { this.h.say?.(t); }
  miss(t) { this.h.miss?.(t); }
}
const M = 34;
function paint(cv, g, L, S, ui, cw, ch) {
  const dpr = Math.min(3, devicePixelRatio || 1), W = Math.round(cw * dpr), H = Math.round(ch * dpr); if (cv.width !== W || cv.height !== H) { cv.width = W; cv.height = H; }
  const c = cv.getContext('2d'); c.setTransform(1, 0, 0, 1, 0, 0); c.clearRect(0, 0, W, H);
  const [w, h] = g.size(L), s = Math.min(W / (w + 2 * M), H / (h + 2 * M), 0.92 * dpr), ox = (W - w * s) / 2, oy = (H - h * s) / 2; c.setTransform(s, 0, 0, s, ox, oy);
  g.draw(c, L, S, ui); return [s / dpr, ox / dpr, oy / dpr, c];
}

let mod = null, no3d = false; // rendu 3D chargé à la première grille ; sans WebGL, on garde le dessin à plat
export const load3 = () => (mod ||= import('./logic3d.js').catch((e) => { mod = null; throw e; }));

export class Stage {
  constructor(cv, hooks) { this.cv = cv; this.hooks = hooks; this.on = false; let down = null;
    const pt = (e) => { const r = cv.getBoundingClientRect(), a = e.clientX - r.left, b = e.clientY - r.top; if (this.v3) return { ...this.v3.to(a, b), alt: e.button === 2 }; const [s, x, y] = this.view || [1, 0, 0]; return { x: (a - x) / s, y: (b - y) / s, alt: e.button === 2 }; };
    cv.addEventListener('contextmenu', (e) => e.preventDefault());
    cv.addEventListener('pointerdown', (e) => { if (!this.on || down || this.ui.won || (!this.v3 && !this.view)) return; e.preventDefault(); cv.setPointerCapture(e.pointerId); const p = pt(e); down = { id: e.pointerId, p, sx: e.clientX, sy: e.clientY, moved: false }; this.hooks.begin(); this.g.down?.(p, this.L, this.S, this.ui); this.ui.touch();
      if (this.g.long) down.t = setTimeout(() => { if (down && !down.moved) { down.long = true; this.g.long(p, this.L, this.S, this.ui); this.ui.touch(); } }, 360); });
    cv.addEventListener('pointermove', (e) => { if (!this.on) return; if (!down) { if (e.pointerType === 'mouse' && this.v3 && !calm && !this.ui.won) { const r = cv.getBoundingClientRect(); this.v3.tilt((e.clientX - r.left) / r.width - 0.5, 0.5 - (e.clientY - r.top) / r.height); this.draw(); } return; } const p = pt(e); if (e.pointerId !== down.id || down.long) return; if (!down.moved && Math.hypot(e.clientX - down.sx, e.clientY - down.sy) > 7) down.moved = true; if (down.moved) { this.g.move?.(p, this.L, this.S, this.ui, down.p); this.ui.touch(); } });
    const end = (e) => { if (!down || e.pointerId !== down.id) return; clearTimeout(down.t); const d = down; down = null; if (!this.on) return; const p = pt(e); p.moved = d.moved; p.alt = d.p.alt; if (!d.long) this.g.up?.(p, this.L, this.S, this.ui, d.p); this.ui.touch(); this.hooks.end(); };
    cv.addEventListener('pointerup', end); cv.addEventListener('pointercancel', end);
    this.cancel = () => { if (down) { clearTimeout(down.t); down = null; } };
    new ResizeObserver(() => this.draw()).observe(cv);
  }
  open(g, L, S, ui) { this.close(); Object.assign(this, { g, L, S, ui, on: true, view: null }); const id = (this.id = (this.id || 0) + 1); if (no3d) { this.flat = true; this.draw(); return; } this.flat = false; load3().then((m) => { if (this.id !== id || !this.on) return; try { this.v3 = new m.View3(g, L); } catch (e) { console.error(e); no3d = this.flat = true; document.getElementById('gl3').hidden = true; } this.draw(); }, () => { if (this.id === id && this.on) { this.flat = true; this.draw(); } }); }
  close() { this.on = false; this.cancel(); this.v3?.free(); this.v3 = null; this.cv.getContext('2d').clearRect(0, 0, this.cv.width, this.cv.height); }
  draw() { if (this.raf || !this.on || (!this.v3 && !this.flat)) return; this.raf = requestAnimationFrame(() => { this.raf = 0; if (!this.on || (!this.v3 && !this.flat)) return; const r = this.cv.getBoundingClientRect(); if (!r.width) return; const ui = this.ui; let c, more = false, P = (x, y) => [x, y, 10];
    if (this.v3) { this.v3.size(r.width, r.height); more = this.v3.draw(this.L, this.S, ui); const d = Math.min(2, devicePixelRatio || 1), W = Math.round(r.width * d), H = Math.round(r.height * d), cv = this.cv; if (cv.width !== W || cv.height !== H) { cv.width = W; cv.height = H; } c = cv.getContext('2d'); if (ui.marks.length || ui.guide || this.dirty) { c.setTransform(1, 0, 0, 1, 0, 0); c.clearRect(0, 0, W, H); c.setTransform(d, 0, 0, d, 0, 0); this.dirty = ui.marks.length > 0; } P = (x, y) => this.v3.at(x, y); }
    else { const [s, x, y, c2] = paint(this.cv, this.g, this.L, this.S, ui, r.width, r.height); this.view = [s, x, y]; c = c2; }
    ui.marks = ui.marks.filter((m) => ui.now - m[3] < 1700); for (const [mx, my, mr, t] of ui.marks) { const v = (ui.now - t) / 1700, [x, y, s] = P(mx, my), R = mr * s / 10 * (1 + 0.25 * Math.sin(v * 12) * (1 - v)), l = s / 10; c.globalAlpha = 1 - v; disc(c, x, y, R, null, '#fff', 14 * l); disc(c, x, y, R, null, RED, 7 * l); c.globalAlpha = 1; }
    if (ui.guide && !ui.won) { more = true; this.dirty = true; const v = (ui.now % 1100) / 1100; for (const [mx, my, mr] of ui.guide) { const [x, y, s] = P(mx, my), l = s / 10, R = (mr || 58) * l * (0.8 + 0.35 * v); c.globalAlpha = 1 - v * v; disc(c, x, y, R, null, '#0a1b1f', 15 * l); disc(c, x, y, R, null, '#ffe08a', 8 * l); c.globalAlpha = 1; } }
    if (more || this.dirty || ui.marks.length || ui.now - (ui.last || 0) < 700 || (ui.won && ui.now - ui.won < 1900)) this.draw(); }); }
}
