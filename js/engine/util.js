// Aléatoire à graine, bruit procédural, maths et sauvegarde.

export function makeRng(seed = (Math.random() * 2 ** 32) >>> 0) {
  let s = seed >>> 0 || 1;
  const r = () => {
    s = (s + 0x6D2B79F5) | 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  r.seed = seed;
  r.range = (a, b) => a + r() * (b - a);
  r.int = (a, b) => Math.floor(a + r() * (b - a + 1));
  r.pick = (a) => a[Math.floor(r() * a.length)];
  r.chance = (p) => r() < p;
  r.sign = () => (r() < 0.5 ? -1 : 1);
  r.shuffle = (a) => { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  return r;
}

// Bruit de valeur 2D lissé (pour les reliefs)
export function makeNoise(rng) {
  const P = new Uint8Array(512), G = new Float32Array(256);
  for (let i = 0; i < 256; i++) { P[i] = i; G[i] = rng() * 2 - 1; }
  for (let i = 255; i > 0; i--) { const j = Math.floor(rng() * (i + 1)); [P[i], P[j]] = [P[j], P[i]]; }
  for (let i = 0; i < 256; i++) P[i + 256] = P[i];
  const f = (t) => t * t * (3 - 2 * t);
  const v = (x, y) => G[P[P[x & 255] + (y & 255)]];
  const n = (x, y) => {
    const xi = Math.floor(x), yi = Math.floor(y), xf = x - xi, yf = y - yi, u = f(xf), w = f(yf);
    const a = v(xi, yi), b = v(xi + 1, yi), c = v(xi, yi + 1), d = v(xi + 1, yi + 1);
    return a + (b - a) * u + (c - a) * w + (a - b - c + d) * u * w;
  };
  n.fbm = (x, y, o = 4) => { let s = 0, a = 1, fq = 1, t = 0; for (let i = 0; i < o; i++) { s += n(x * fq, y * fq) * a; t += a; a *= 0.5; fq *= 2; } return s / t; };
  return n;
}

export const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
export const lerp = (a, b, t) => a + (b - a) * t;
export const damp = (k, dt) => 1 - Math.exp(-k * dt);
export const easeOutBack = (t) => { const c = 1.70158; return 1 + (c + 1) * (t - 1) ** 3 + c * (t - 1) ** 2; };
export const easeOutCubic = (t) => 1 - (1 - t) ** 3;
export const fmt = (n) => Math.round(n).toLocaleString('fr-FR');

// ---------- sauvegarde ----------
const KEY = 'novaparty.v1';
const DEF = { coins: 0, best: {}, stars: {}, played: {}, skin: 'nova', skins: ['nova'], campaignBest: 0, campaignWins: 0,
  totalGames: 0, trophies: [], opts: { music: true, sfx: true, vibe: true, quality: 'auto' } };
export const Save = {
  d: null,
  load() {
    try { this.d = Object.assign(structuredClone(DEF), JSON.parse(localStorage.getItem(KEY) || '{}')); }
    catch (e) { this.d = structuredClone(DEF); }
    this.d.opts = Object.assign({}, DEF.opts, this.d.opts);
    return this.d;
  },
  save() { try { localStorage.setItem(KEY, JSON.stringify(this.d)); } catch (e) { /* stockage plein ou privé */ } },
  reset() { this.d = structuredClone(DEF); this.save(); },
  starsTotal() { return Object.values(this.d.stars).reduce((a, b) => a + b, 0); },
};
