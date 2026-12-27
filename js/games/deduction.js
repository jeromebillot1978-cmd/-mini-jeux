// Grilles à déduire : Couronnes, Binaire, Sudoku, Nonogramme, Démineur, Lampes
import { U, INK, PAPER, LINE, RED, NIGHT, HUES, rr, disc, line, txt, cross, at, plate, gridLines, cellAt } from '../board.js';
const X = (i, n) => (i % n) * U + 50, Y = (i, n) => Math.floor(i / n) * U + 50;
const xy = (i, n) => [i % n, Math.floor(i / n)];
const near = (i, w, h, diag) => { const [x, y] = xy(i, w), o = []; for (let a = -1; a < 2; a++) for (let b = -1; b < 2; b++) if ((a || b) && (diag || !a || !b) && x + a >= 0 && x + a < w && y + b >= 0 && y + b < h) o.push(i + b * w + a); return o; };
const pick = (a) => a[Math.floor(Math.random() * a.length)];

export function crown(c, col = INK) { c.beginPath(); c.moveTo(-32, 22); c.lineTo(-36, -16); c.lineTo(-17, 1); c.lineTo(0, -28); c.lineTo(17, 1); c.lineTo(36, -16); c.lineTo(32, 22); c.closePath(); c.fillStyle = col; c.strokeStyle = col; c.lineJoin = 'round'; c.lineWidth = 6; c.fill(); c.stroke(); disc(c, -36, -20, 6, col); disc(c, 0, -32, 6, col); disc(c, 36, -20, 6, col); }

// ------------------------------------------------ COURONNES
export const couronnes = {
  id: 'couronnes', name: 'Couronnes', tag: 'Une couronne par couleur, jamais deux qui se touchent', color: '#f0b43c', demo: 3, lv: 26,
  rules: ['Place une couronne dans chaque ligne, chaque colonne et chaque zone de couleur.', 'Deux couronnes ne se touchent jamais, même en diagonale.', 'Un appui pose une croix, deux appuis posent une couronne. Glisse pour poser plusieurs croix.'],
  size: (L) => [L.n * U, L.n * U], start: (L) => ({ m: Array(L.n * L.n).fill(0) }),
  bad(L, S) { const n = L.n, q = S.m.flatMap((v, i) => (v === 2 ? [i] : [])), b = new Set(); for (const i of q) for (const j of q) { if (i >= j) continue; const [a, d] = xy(i, n), [e, f] = xy(j, n); if (a === e || d === f || L.r[i] === L.r[j] || (Math.abs(a - e) < 2 && Math.abs(d - f) < 2)) { b.add(i); b.add(j); } } return b; },
  draw(c, L, S, ui) { const n = L.n, B = this.bad(L, S); plate(c, 0, 0, n * U, n * U);
    for (let i = 0; i < n * n; i++) { const [x, y] = xy(i, n); c.fillStyle = HUES[+L.r[i]]; c.fillRect(x * U, y * U, U + 0.5, U + 0.5); } gridLines(c, n, n, 'rgba(20,40,45,.18)', 3);
    for (let i = 0; i < n * n; i++) { const [x, y] = xy(i, n); if (x < n - 1 && L.r[i] !== L.r[i + 1]) line(c, [[x * U + U, y * U], [x * U + U, y * U + U]], INK, 7); if (y < n - 1 && L.r[i] !== L.r[i + n]) line(c, [[x * U, y * U + U], [x * U + U, y * U + U]], INK, 7);
      const v = S.m[i], k = ui.k(i); if (v === 1) cross(c, X(i, n), Y(i, n), 13 * k, 'rgba(28,47,51,.6)', 8); if (v === 2) { if (B.has(i)) rr(c, x * U + 8, y * U + 8, 84, 84, 14, RED); at(c, X(i, n), Y(i, n) + 4, k * ui.b(x, y), () => crown(c, B.has(i) ? '#fff' : INK)); } }
    rr(c, 0, 0, n * U, n * U, 6, null, INK, 8); },
  down(p, L, S, ui) { ui.tmp.c = cellAt(p, L.n); ui.tmp.p = null; },
  move(p, L, S, ui) { const i = cellAt(p, L.n); if (ui.tmp.p === null) { ui.tmp.p = S.m[ui.tmp.c] === 1 ? 0 : 1; } for (const j of [ui.tmp.c, i]) if (j >= 0 && S.m[j] !== 2 && S.m[j] !== ui.tmp.p) { S.m[j] = ui.tmp.p; ui.pop(j); ui.snd('tick'); } },
  up(p, L, S, ui) { const i = ui.tmp.c; if (p.moved && ui.tmp.p !== null) return; if (i < 0) return; S.m[i] = p.alt ? (S.m[i] === 2 ? 0 : 2) : (S.m[i] + 1) % 3; ui.pop(i); ui.snd(S.m[i] === 2 ? 'put' : 'tick'); },
  hint(L, S, ui) { const n = L.n, sol = new Set([...L.q].map((c, r) => r * n + +c)); const w = S.m.findIndex((v, i) => (v === 2 && !sol.has(i)) || (v === 1 && sol.has(i))); let i = w, msg; if (w >= 0 && S.m[w] === 2) { S.m[w] = 1; msg = 'Cette couronne était mal placée.'; } else { i = w >= 0 ? w : [...sol].find((j) => S.m[j] !== 2); S.m[i] = 2; msg = w >= 0 ? 'Cette croix cachait une couronne.' : 'Une couronne va ici.'; } ui.pop(i); ui.mark(X(i, n), Y(i, n)); return msg; },
  done: (L, S) => { const q = S.m.flatMap((v, i) => (v === 2 ? [i] : [])); return q.length === L.n && q.every((i) => +L.q[Math.floor(i / L.n)] === i % L.n); },
};

// ------------------------------------------------ BINAIRE
export const binaire = {
  id: 'binaire', name: 'Jour et nuit', tag: 'Jamais trois pareils à la suite', color: '#4d7fc4', demo: 8, lv: 12,
  rules: ['Remplis la grille de soleils et de lunes.', 'Jamais plus de deux symboles identiques à la suite, en ligne ou en colonne.', 'Chaque ligne et chaque colonne contient autant de soleils que de lunes.', 'Un appui pose un soleil, un deuxième une lune, un troisième efface.'],
  size: (L) => [L.n * U, L.n * U], start: (L) => ({ m: [...L.g].map((v) => (v === '.' ? -1 : +v)) }),
  bad(L, S) { const n = L.n, b = new Set(); for (let l = 0; l < n; l++) for (const I of [[...Array(n).keys()].map((k) => l * n + k), [...Array(n).keys()].map((k) => k * n + l)]) { for (let k = 0; k < n - 2; k++) { const t = I.slice(k, k + 3); if (S.m[t[0]] >= 0 && t.every((i) => S.m[i] === S.m[t[0]])) t.forEach((i) => b.add(i)); } for (const v of [0, 1]) { const e = I.filter((i) => S.m[i] === v); if (e.length > n / 2) e.forEach((i) => b.add(i)); } } return b; },
  draw(c, L, S, ui) { const n = L.n, B = this.bad(L, S); plate(c, 0, 0, n * U, n * U); for (let i = 0; i < n * n; i++) { const [x, y] = xy(i, n), g = L.g[i] !== '.', v = S.m[i]; if (B.has(i)) { c.fillStyle = '#f3b9ab'; c.fillRect(x * U, y * U, U, U); } else if (g) { c.fillStyle = '#e4dac2'; c.fillRect(x * U, y * U, U, U); } }
    gridLines(c, n, n); S.m.forEach((v, i) => { if (v < 0) return; const [x, y] = xy(i, n); at(c, X(i, n), Y(i, n), ui.k(i) * ui.b(x, y), () => { if (v) { disc(c, 0, 0, 34, '#27406b'); c.beginPath(); c.arc(-3, 0, 21, 0.75, 5.53); c.arc(9, 0, 15, 5.2, 1.08, true); c.closePath(); c.fillStyle = '#f3ecdc'; c.fill(); } else { for (let k = 0; k < 8; k++) at(c, 0, 0, 1, () => rr(c, -5, -37, 10, 13, 4, '#e8912d'), k * Math.PI / 4); disc(c, 0, 0, 21, '#f0a93c'); } }); }); },
  up(p, L, S, ui, d) { const i = cellAt(d, L.n); if (i < 0 || p.moved && cellAt(p, L.n) !== i) return; if (L.g[i] !== '.') { ui.say('Cette case est donnée au départ.'); return; } S.m[i] = p.alt ? (S.m[i] === 1 ? -1 : 1) : S.m[i] === 1 ? -1 : S.m[i] + 1; ui.pop(i); ui.snd('tick', S.m[i] === 1 ? 0.8 : 1.1); },
  hint(L, S, ui) { const w = S.m.findIndex((v, i) => v >= 0 && v !== +L.s[i]); const i = w >= 0 ? w : pick(S.m.flatMap((v, i) => (v < 0 ? [i] : []))); S.m[i] = +L.s[i]; ui.pop(i); ui.mark(X(i, L.n), Y(i, L.n)); return w >= 0 ? 'Cette case était fausse, elle est corrigée.' : 'Une case trouvée.'; },
  done: (L, S) => S.m.join('') === L.s,
};

// ------------------------------------------------ SUDOKU
const PAD = 34;
export const sudoku = {
  id: 'sudoku', name: 'Sudoku', tag: 'Le grand classique, de 6 à 9 chiffres', color: '#e8694a', demo: 10, lv: 20, tools: [['v', 'Chiffre'], ['n', 'Notes']],
  rules: ['Complète la grille : chaque chiffre apparaît une seule fois par ligne, par colonne et par bloc.', 'Choisis une case, puis un chiffre. Appuie à nouveau sur le même chiffre pour l\'effacer.', 'Le mode Notes sert à écrire les chiffres possibles en petit.'],
  size: (L) => [L.n * U, L.n * U + PAD + 130], start: (L) => ({ m: [...L.g].map((v) => (v === '.' ? 0 : +v)), n: Array(L.n * L.n).fill(0) }),
  bx: (L, i) => { const bh = L.n === 6 ? 2 : 3; const [x, y] = xy(i, L.n); return Math.floor(y / bh) * 3 + Math.floor(x / 3); },
  peers(L, i) { const n = L.n, o = []; for (let j = 0; j < n * n; j++) if (j !== i && (j % n === i % n || Math.floor(j / n) === Math.floor(i / n) || this.bx(L, j) === this.bx(L, i))) o.push(j); return o; },
  draw(c, L, S, ui) { const n = L.n, bh = n === 6 ? 2 : 3, sel = ui.tmp.s ?? -1; plate(c, 0, 0, n * U, n * U); const P = sel >= 0 && !ui.won ? new Set(this.peers(L, sel)) : null;
    for (let i = 0; i < n * n; i++) { const [x, y] = xy(i, n), v = S.m[i]; const f = ui.won ? null : i === sel ? '#f5c869' : P && v && v === S.m[sel] ? '#f3dba5' : P?.has(i) ? '#e9dfc8' : null; if (f) { c.fillStyle = f; c.fillRect(x * U, y * U, U, U); } }
    gridLines(c, n, n, LINE, 3); for (let x = 3; x < n; x += 3) line(c, [[x * U, 0], [x * U, n * U]], INK, 6); for (let y = bh; y < n; y += bh) line(c, [[0, y * U], [n * U, y * U]], INK, 6);
    S.m.forEach((v, i) => { const [x, y] = xy(i, n); if (v) { const giv = L.g[i] !== '.', bad = !giv && this.peers(L, i).some((j) => S.m[j] === v); at(c, X(i, n), Y(i, n), ui.k(i) * ui.b(x, y), () => txt(c, v, 0, 0, 62, bad ? RED : giv ? INK : '#1f6fa8', giv ? 750 : 600)); if (bad) line(c, [[x * U + 28, y * U + 86], [x * U + 72, y * U + 86]], RED, 6); } else for (let d = 1; d <= n; d++) if (S.n[i] >> d & 1) txt(c, d, x * U + 20 + ((d - 1) % 3) * 30, y * U + 22 + Math.floor((d - 1) / 3) * (n === 6 ? 45 : 28), 26, '#5c6f70', 600); });
    const y0 = n * U + PAD; for (let d = 1; d <= n; d++) { const left = n - S.m.filter((v) => v === d).length, x = (d - 1) * U; const nt = ui.tool === 'n'; rr(c, x + 5, y0 + 6, 90, 120, 16, '#0c2126'); rr(c, x + 5, y0, 90, 118, 16, left > 0 ? (nt ? '#2b545b' : PAPER) : '#24474d'); txt(c, d, x + 50, y0 + 50, 58, left > 0 ? (nt ? PAPER : INK) : '#5f8085', 700); if (left > 0) txt(c, left, x + 50, y0 + 97, 24, nt ? '#a9c4c4' : '#8b7f66', 600); } },
  hitPad(p, L) { const y0 = L.n * U + PAD; return p.y > y0 - 8 && p.y < y0 + 140 && p.x >= 0 && p.x < L.n * U ? Math.floor(p.x / U) + 1 : 0; },
  put(d, L, S, ui) { const i = ui.tmp.s ?? -1; if (i < 0) { ui.say('Choisis d\'abord une case.'); return; } if (L.g[i] !== '.') { ui.say('Cette case est donnée au départ.'); return; }
    if (ui.tool === 'n' && d) { if (!S.m[i]) S.n[i] ^= 1 << d; ui.snd('tick'); return; } S.m[i] = !d || S.m[i] === d ? 0 : d; if (S.m[i]) for (const j of this.peers(L, i)) S.n[j] &= ~(1 << d); ui.pop(i); ui.snd(S.m[i] ? 'put' : 'tick'); },
  down(p, L, S, ui) { const d = this.hitPad(p, L); if (d) this.put(d, L, S, ui); else { const i = cellAt(p, L.n); if (i >= 0) { ui.tmp.s = i; ui.snd('tick', 0.7); } } },
  key(k, L, S, ui) { if (/^[1-9]$/.test(k) && +k <= L.n) this.put(+k, L, S, ui); else if (k === 'Backspace' || k === 'Delete' || k === '0') this.put(0, L, S, ui); else { const m = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -L.n, ArrowDown: L.n }[k]; if (!m) return false; const i = (ui.tmp.s ?? 0) + m; if (i >= 0 && i < L.n * L.n) ui.tmp.s = i; } return true; },
  hint(L, S, ui) { const w = S.m.findIndex((v, i) => v && v !== +L.s[i]); let i = w; if (i < 0) { const s = ui.tmp.s ?? -1; i = s >= 0 && !S.m[s] ? s : pick(S.m.flatMap((v, i) => (v ? [] : [i]))); } S.m[i] = +L.s[i]; for (const j of this.peers(L, i)) S.n[j] &= ~(1 << S.m[i]); ui.tmp.s = i; ui.pop(i); ui.mark(X(i, L.n), Y(i, L.n)); return w >= 0 ? 'Ce chiffre était faux, il est corrigé.' : 'Un chiffre trouvé.'; },
  done: (L, S) => S.m.join('') === L.s,
};

// ------------------------------------------------ NONOGRAMME
const clue = (l) => { const o = []; let k = 0; for (const v of [...l, 0]) { if (v) k++; else if (k) { o.push(k); k = 0; } } return o.length ? o : [0]; };
const nono = new WeakMap();
const nInfo = (L) => { let r = nono.get(L); if (!r) { const m = [...L.m].map(Number), R = [...Array(L.h).keys()].map((y) => clue(m.slice(y * L.w, y * L.w + L.w))), C = [...Array(L.w).keys()].map((x) => clue(m.filter((_, i) => i % L.w === x))); r = { m, R, C, ml: Math.max(...R.map((a) => a.length)) * 58 + 24, mt: Math.max(...C.map((a) => a.length)) * 62 + 20 }; nono.set(L, r); } return r; };
export const nonogramme = {
  id: 'nonogramme', name: 'Image cachée', tag: 'Des nombres au bord, un dessin à révéler', color: '#7fb069', demo: 0.999, lv: 31, tools: [['f', 'Remplir'], ['x', 'Croix']],
  rules: ['Les nombres indiquent les groupes de cases pleines de la ligne ou de la colonne, dans l\'ordre.', 'Exemple : « 3 1 » veut dire trois cases pleines, un espace, puis une case pleine.', 'Marque d\'une croix les cases que tu sais vides. Glisse pour remplir plusieurs cases.'],
  size: (L) => { const f = nInfo(L); return [L.w * U + f.ml, L.h * U + f.mt]; }, start: (L) => ({ m: Array(L.w * L.h).fill(0) }),
  info3: (L) => ({ ...nInfo(L), clue }),
  loc(p, L) { const f = nInfo(L); return cellAt({ x: p.x - f.ml, y: p.y - f.mt }, L.w, L.h); },
  draw(c, L, S, ui) { const f = nInfo(L), w = L.w, h = L.h, ok = (cl, a) => clue(a.map((v) => v === 1)).join() === cl.join(); c.save(); c.translate(f.ml, f.mt);
    for (let x = 0; x < w; x++) { const d = ok(f.C[x], S.m.filter((_, i) => i % w === x)); rr(c, x * U + 5, -f.mt + 4, 90, f.mt - 26, 14, x === ui.tmp.hx && !ui.won ? '#2f5d64' : '#214249'); f.C[x].forEach((n, k) => txt(c, n, x * U + 50, -20 - (f.C[x].length - k - 0.5) * 60, 58, d ? '#6d9094' : PAPER, 650)); }
    for (let y = 0; y < h; y++) { const d = ok(f.R[y], S.m.slice(y * w, y * w + w)); rr(c, -f.ml + 2, y * U + 5, f.ml - 24, 90, 14, y === ui.tmp.hy && !ui.won ? '#2f5d64' : '#214249'); f.R[y].forEach((n, k) => txt(c, n, -20 - (f.R[y].length - k - 0.5) * 56, y * U + 50, 58, d ? '#6d9094' : PAPER, 650)); }
    plate(c, 0, 0, w * U, h * U); if (!ui.won) { gridLines(c, w, h); for (let x = 5; x < w; x += 5) line(c, [[x * U, 0], [x * U, h * U]], '#8f8469', 6); for (let y = 5; y < h; y += 5) line(c, [[0, y * U], [w * U, y * U]], '#8f8469', 6); }
    S.m.forEach((v, i) => { const [x, y] = xy(i, w), k = ui.k(i, 140); if (v === 1) { const s = ui.won ? 101 : 88 * k * ui.b(x, y); rr(c, X(i, w) - s / 2, Y(i, w) - s / 2, s, s, ui.won ? 0 : 12, ui.won ? '#4f8a4b' : INK); } else if (v === 2 && !ui.won) cross(c, X(i, w), Y(i, w), 15 * k, '#b3a586', 8); }); c.restore(); },
  down(p, L, S, ui) { const i = this.loc(p, L); ui.tmp.v = null; ui.tmp.ax = null; ui.tmp.i0 = i; if (i < 0) return; const t = p.alt || ui.tool === 'x' ? 2 : 1; ui.tmp.from = S.m[i]; ui.tmp.v = S.m[i] === t ? 0 : t; this.set(i, L, S, ui); },
  set(i, L, S, ui) { ui.tmp.hx = i % L.w; ui.tmp.hy = Math.floor(i / L.w); const v = ui.tmp.v; if (S.m[i] === v || S.m[i] !== ui.tmp.from) return; S.m[i] = v; ui.pop(i); ui.snd('tick', 1 + (i % 5) * 0.04); },
  move(p, L, S, ui) { let i = this.loc(p, L); if (i < 0 || ui.tmp.v === null || i === ui.tmp.i0) return; const [a, b] = xy(ui.tmp.i0, L.w); let [x, y] = xy(i, L.w); if (!ui.tmp.ax) ui.tmp.ax = x !== a ? 'h' : 'v'; if (ui.tmp.ax === 'h') { for (let k = Math.min(a, x); k <= Math.max(a, x); k++) this.set(b * L.w + k, L, S, ui); } else for (let k = Math.min(b, y); k <= Math.max(b, y); k++) this.set(k * L.w + a, L, S, ui); },
  hint(L, S, ui) { const f = nInfo(L), w = S.m.flatMap((v, i) => ((v === 1) !== !!f.m[i] && v ? [i] : [])); if (w.length) { w.forEach((i) => { S.m[i] = f.m[i] ? 1 : 2; ui.pop(i); ui.mark(f.ml + X(i, L.w), f.mt + Y(i, L.w)); }); return w.length > 1 ? `${w.length} cases fausses corrigées.` : 'Une case fausse corrigée.'; }
    let best = 0, by = 0; for (let y = 0; y < L.h; y++) { let k = 0; for (let x = 0; x < L.w; x++) if (f.m[y * L.w + x] && S.m[y * L.w + x] !== 1) k++; if (k > best) { best = k; by = y; } } for (let x = 0; x < L.w; x++) { const i = by * L.w + x; S.m[i] = f.m[i] ? 1 : 2; ui.pop(i); } ui.mark(f.ml - 60, f.mt + by * U + 50); return 'Une ligne entière révélée.'; },
  done: (L, S) => nInfo(L).m.every((v, i) => !!v === (S.m[i] === 1)), reward: (L) => `L'image : ${L.t}`,
};

// ------------------------------------------------ DÉMINEUR
const mn = new WeakMap(); const mInfo = (L) => { let r = mn.get(L); if (!r) { const m = [...L.m].map(Number); r = { m, k: m.reduce((a, b) => a + b), c: m.map((_, i) => near(i, L.w, L.h, 1).reduce((a, j) => a + m[j], 0)) }; mn.set(L, r); } return r; };
const NC = ['', '#2f6fb0', '#3f8a4a', '#d0482f', '#6a4a9c', '#9a4a2a', '#2a8a8a', '#333', '#777'];
export const demineur = {
  id: 'demineur', name: 'Démineur', tag: 'Garanti sans hasard : tout se déduit', color: '#3f9e98', demo: 6, lv: 24, tools: [['o', 'Creuser'], ['f', 'Drapeau']],
  rules: ['Chaque nombre indique combien de mines touchent la case, diagonales comprises.', 'Creuse toutes les cases sans mine. Aucune grille ne demande de deviner.', 'Marque les mines avec le bouton Drapeau. Téléphone : un appui long marche aussi. Ordinateur : le clic droit marche aussi.'],
  size: (L) => [L.w * U, L.h * U], start(L) { const S = { o: Array(L.w * L.h).fill(0), f: Array(L.w * L.h).fill(0) }; this.open(L.s, L, S); return S; },
  info3: (L) => mInfo(L),
  open(i, L, S, ui) { const f = mInfo(L), st = [i]; let n = 0; while (st.length) { const j = st.pop(); if (S.o[j] || f.m[j]) continue; S.o[j] = 1; S.f[j] = 0; n++; ui?.pop(j); if (!f.c[j]) st.push(...near(j, L.w, L.h, 1)); } return n; },
  draw(c, L, S, ui) { const f = mInfo(L), w = L.w; plate(c, 0, 0, w * U, L.h * U, '#1d4047'); S.o.forEach((o, i) => { const [x, y] = xy(i, w), k = ui.k(i), px = x * U, py = y * U; if (o === 1) { rr(c, px + 2, py + 2, 96, 96, 8, '#efe6d2'); if (f.c[i]) at(c, px + 50, py + 50, k * ui.b(x, y), () => txt(c, f.c[i], 0, 0, 60, NC[f.c[i]], 750)); return; }
      if (o === 2) { rr(c, px + 2, py + 2, 96, 96, 8, '#e9a08f'); disc(c, px + 50, py + 50, 24 * k, INK); for (let a = 0; a < 4; a++) at(c, px + 50, py + 50, k, () => line(c, [[-34, 0], [34, 0]], INK, 8), a * Math.PI / 4); disc(c, px + 42, py + 42, 6, '#fff'); return; }
      rr(c, px + 4, py + 10, 92, 86, 14, '#28625f'); rr(c, px + 4, py + 4, 92, 84, 14, '#4fb0a6'); rr(c, px + 12, py + 9, 76, 10, 5, 'rgba(255,255,255,.22)'); if (S.f[i]) at(c, px + 50, py + 48, k * ui.b(x, y), () => { line(c, [[-10, 26], [-10, -28]], INK, 7); c.beginPath(); c.moveTo(-10, -30); c.lineTo(28, -14); c.lineTo(-10, 2); c.closePath(); c.fillStyle = '#e4502f'; c.fill(); }); }); },
  flag(i, L, S, ui) { if (i < 0 || S.o[i]) return; S.f[i] ^= 1; ui.pop(i); ui.snd('put'); },
  long(p, L, S, ui) { this.flag(cellAt(p, L.w, L.h), L, S, ui); },
  up(p, L, S, ui, d) { const i = cellAt(d, L.w, L.h), f = mInfo(L); if (i < 0 || cellAt(p, L.w, L.h) !== i) return; if (S.o[i] === 1) { const nb = near(i, L.w, L.h, 1), k = nb.filter((j) => S.f[j] || S.o[j] === 2).length; if (f.c[i] && k === f.c[i]) nb.forEach((j) => { if (!S.o[j] && !S.f[j]) this.dig(j, L, S, ui); }); return; } if (S.o[i]) return; if (p.alt || ui.tool === 'f') this.flag(i, L, S, ui); else if (!S.f[i]) this.dig(i, L, S, ui); },
  dig(i, L, S, ui) { if (mInfo(L).m[i]) { S.o[i] = 2; ui.pop(i); ui.miss('Une mine ! Tu peux continuer, mais ça compte comme une erreur.'); } else { this.open(i, L, S, ui); ui.snd('put'); } },
  hint(L, S, ui) { const f = mInfo(L); const w = S.f.findIndex((v, i) => v && !f.m[i]); if (w >= 0) { S.f[w] = 0; ui.pop(w); ui.mark(X(w, L.w), Y(w, L.w)); return 'Ce drapeau était faux.'; } const c = S.o.flatMap((v, i) => (!v && !f.m[i] ? [i] : [])), e = c.filter((i) => near(i, L.w, L.h, 1).some((j) => S.o[j] === 1)); const i = pick(e.length ? e : c); this.open(i, L, S, ui); ui.mark(X(i, L.w), Y(i, L.w)); return 'Cette case était sûre.'; },
  info: (L, S) => `${mInfo(L).k - S.f.reduce((a, b) => a + b, 0) - S.o.filter((v) => v === 2).length} mines`,
  done: (L, S) => mInfo(L).m.every((m, i) => m || S.o[i] === 1),
};

// ------------------------------------------------ LAMPES
const see = (L, i) => { const n = L.n, o = []; for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { let [x, y] = xy(i, n); x += dx; y += dy; while (x >= 0 && y >= 0 && x < n && y < n && L.w[y * n + x] === '.') { o.push(y * n + x); x += dx; y += dy; } } return o; };
export const lampes = {
  id: 'lampes', name: 'Lampes', tag: 'Éclaire toute la pièce sans éblouir personne', color: '#f5d15c', demo: 4, lv: 14,
  rules: ['Une lampe éclaire sa ligne et sa colonne jusqu\'au prochain mur.', 'Toutes les cases doivent être éclairées, mais une lampe ne doit jamais en éclairer une autre.', 'Un mur avec un nombre touche exactement ce nombre de lampes.', 'Un appui pose une lampe, un deuxième une croix, un troisième efface.'],
  size: (L) => [L.n * U, L.n * U], start: (L) => ({ m: Array(L.n * L.n).fill(0) }),
  st(L, S) { const lit = Array(L.n * L.n).fill(0), bad = new Set(); S.m.forEach((v, i) => { if (v !== 1) return; lit[i]++; for (const j of see(L, i)) { lit[j]++; if (S.m[j] === 1) bad.add(i); } }); const num = {}; [...L.w].forEach((c, i) => { if (/\d/.test(c)) { const N = near(i, L.n, L.n), k = N.filter((j) => S.m[j] === 1).length, f = N.filter((j) => L.w[j] === '.' && !S.m[j] && !lit[j]).length; num[i] = k === +c ? 1 : k > +c || k + f < +c ? -1 : 0; } }); return { lit, bad, num }; },
  draw(c, L, S, ui) { const n = L.n, { lit, bad, num } = this.st(L, S); plate(c, 0, 0, n * U, n * U, '#1a3036'); for (let i = 0; i < n * n; i++) { const [x, y] = xy(i, n), w = L.w[i], px = x * U, py = y * U; if (w !== '.') { rr(c, px + 3, py + 3, 94, 94, 10, '#0c1c20'); if (w !== '#') txt(c, w, px + 50, py + 50, 56, num[i] === 1 ? '#7fd08a' : num[i] < 0 ? '#ff7a5f' : PAPER, 700); continue; } rr(c, px + 3, py + 3, 94, 94, 10, lit[i] ? '#f8dc82' : '#5d777b'); if (S.m[i] === 2) cross(c, px + 50, py + 50, 12, lit[i] ? '#c9a748' : '#a9bcbd', 7); }
    S.m.forEach((v, i) => { if (v !== 1) return; const [x, y] = xy(i, n); at(c, X(i, n), Y(i, n), ui.k(i) * ui.b(x, y), () => { const r = bad.has(i); disc(c, 0, 0, 42, r ? 'rgba(212,61,42,.35)' : 'rgba(255,255,255,.55)'); disc(c, 0, -5, 25, r ? RED : '#fff', r ? '#8e2416' : '#d98a1f', 6); rr(c, -11, 18, 22, 16, 5, r ? '#8e2416' : '#8a5a1a'); }); }); },
  up(p, L, S, ui, d) { const i = cellAt(d, L.n); if (i < 0 || cellAt(p, L.n) !== i || L.w[i] !== '.') return; S.m[i] = p.alt ? (S.m[i] === 2 ? 0 : 2) : (S.m[i] + 1) % 3; ui.pop(i); ui.snd(S.m[i] === 1 ? 'put' : 'tick'); },
  hint(L, S, ui) { const w = S.m.findIndex((v, i) => (v === 1 && L.s[i] === '0') || (v === 2 && L.s[i] === '1')); let i = w; if (w >= 0 && S.m[w] === 1) S.m[w] = 2; else { if (w < 0) i = pick(S.m.flatMap((v, j) => (L.s[j] === '1' && v !== 1 ? [j] : []))); S.m[i] = 1; } ui.pop(i); ui.mark(X(i, L.n), Y(i, L.n)); return w >= 0 ? 'Cette case était fausse, elle est corrigée.' : 'Une lampe va ici.'; },
  done(L, S) { const { lit, bad, num } = this.st(L, S); return !bad.size && [...L.w].every((w, i) => w !== '.' || lit[i]) && Object.values(num).every((v) => v === 1); },
};
