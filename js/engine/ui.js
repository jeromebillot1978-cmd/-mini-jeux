// HUD animé : score qui défile, combo / multiplicateur, vies, chrono, textes flottants 3D→2D, messages, toasts.
import { fmt } from './util.js';
const $ = (id) => document.getElementById(id);

export class HUD {
  constructor(engine) {
    this.e = engine;
    this.el = { points: $('hud-points'), game: $('hud-game'), lives: $('hud-lives'), time: $('hud-time'), bar: $('hud-time-bar'), timer: document.querySelector('.hud-timer'),
      prog: $('hud-progress'), combo: $('hud-combo'), msg: $('center-msg'), floaters: $('floaters'), pill: $('campaign-pill') };
    this.shown = 0; this.target = 0; this.pool = []; this.active = [];
    for (let i = 0; i < 24; i++) { const d = document.createElement('div'); d.className = 'floater'; d.style.display = 'none'; this.el.floaters.appendChild(d); this.pool.push(d); }
    engine.add((dt) => this.update(dt));
  }
  reset(name, lives, time) {
    this.shown = this.target = 0; this.el.points.textContent = '0'; this.el.game.textContent = name;
    this.lives(lives, lives); this.el.timer.style.display = time ? '' : 'none';
    this.progress(''); this.combo(0, 1);
    this.active.forEach((f) => (f.el.style.display = 'none')); this.active.length = 0;
  }
  score(v) { this.target = v; }
  lives(n, max) {
    if (max === undefined) max = this.maxLives; this.maxLives = max;
    if (!max || max > 6) { this.el.lives.innerHTML = ''; return; }
    const prev = this.curLives ?? n; this.curLives = n;
    this.el.lives.innerHTML = Array.from({ length: max }, (_, i) => `<i class="${i >= n ? 'off' : ''}${i === n && prev > n ? ' lost' : ''}">❤️</i>`).join('');
  }
  time(left, total) {
    const s = Math.max(0, Math.ceil(left)); if (this._ts !== s) { this._ts = s; this.el.time.textContent = s; }
    this.el.bar.style.width = `${Math.max(0, (left / total) * 100)}%`;
    this.el.timer.classList.toggle('low', left < 5.5 && left > 0);
  }
  progress(t) { this.el.prog.textContent = t; this.el.prog.classList.toggle('show', !!t); }
  combo(c, mult) {
    const el = this.el.combo; el.classList.toggle('show', c >= 2);
    el.querySelector('b').textContent = `x${mult % 1 ? mult.toFixed(1) : mult}`; el.querySelector('span').textContent = c;
    if (c >= 2) { el.classList.remove('pump'); void el.offsetWidth; el.classList.add('pump'); }
  }
  message(text, small = false, dur = 1) {
    const m = this.el.msg; m.textContent = text; m.classList.toggle('small', small);
    m.style.animationDuration = `${dur}s`; m.classList.remove('show'); void m.offsetWidth; m.classList.add('show');
  }
  pill(t) { this.el.pill.textContent = t || ''; this.el.pill.classList.toggle('show', !!t); }
  // Texte flottant ancré à une position 3D
  float(text, pos, color = '#ffd23f', size = 24) {
    const el = this.pool.find((d) => d.style.display === 'none'); if (!el) return;
    el.textContent = text; el.style.color = color; el.style.fontSize = `${size}px`; el.style.display = 'block';
    this.active.push({ el, p: pos.clone(), t: 0, dx: (Math.random() - 0.5) * 30 });
  }
  update(dt) {
    if (this.shown !== this.target) {
      const d = this.target - this.shown; this.shown += Math.abs(d) < 1 ? d : d * Math.min(1, dt * 12);
      this.el.points.textContent = fmt(this.shown);
    }
    const o = {};
    for (let i = this.active.length - 1; i >= 0; i--) {
      const f = this.active[i]; f.t += dt; const k = f.t / 1.1;
      if (k >= 1) { f.el.style.display = 'none'; this.active.splice(i, 1); continue; }
      this.e.project(f.p, o);
      const s = k < 0.15 ? 0.5 + k / 0.15 * 0.8 : 1.3 - Math.min(0.3, (k - 0.15) * 1.5);
      f.el.style.transform = `translate(${o.x + f.dx * k}px,${o.y - 70 * k}px) translate(-50%,-50%) scale(${s})`;
      f.el.style.opacity = k > 0.7 ? (1 - k) / 0.3 : 1;
    }
  }
}

export function toast(text) {
  const t = document.createElement('div'); t.className = 'toast'; t.textContent = text;
  $('toasts').appendChild(t); setTimeout(() => t.remove(), 2700);
}
export function screenFlash(color = '#fff', o = 0.6) {
  const f = $('flash'); f.style.background = color; f.style.setProperty('--fo', o); f.classList.remove('go'); void f.offsetWidth; f.classList.add('go');
}
export function hitVignette() { const v = $('vignette-hit'); v.classList.remove('go'); void v.offsetWidth; v.classList.add('go'); }
