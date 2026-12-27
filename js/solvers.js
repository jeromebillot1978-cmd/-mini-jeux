// Solveurs partagés entre le jeu (indices) et tools/gen.mjs (création des niveaux).

// ---------- TUBES : liste de coups [de, vers] jusqu'à la solution, ou null ----------
const CAP = 4;
export function tubeMoves(t) {
  const out = []; const empty = t.findIndex((a) => !a.length);
  for (let i = 0; i < t.length; i++) {
    const a = t[i]; if (!a.length) continue; const c = a[a.length - 1], pure = a.every((x) => x === c);
    if (pure && a.length === CAP) continue;
    for (let j = 0; j < t.length; j++) {
      if (i === j || t[j].length >= CAP) continue; const b = t[j];
      if (!b.length) { if (pure || j !== empty) continue; } else if (b[b.length - 1] !== c) continue;
      out.push([i, j]);
    }
  }
  return out;
}
export function pour(t, i, j) {
  const n = t.map((a) => a.slice()), a = n[i], b = n[j], c = a[a.length - 1];
  while (a.length && b.length < CAP && a[a.length - 1] === c) b.push(a.pop());
  return n;
}
export const tubesDone = (t) => t.every((a) => !a.length || (a.length === CAP && a.every((x) => x === a[0])));
export function solveTubes(t0, max = 60000) {
  const seen = new Set(), path = []; let n = 0;
  const go = (t) => {
    if (tubesDone(t)) return true; if (++n > max) return false;
    const k = t.map((a) => a.join('')).sort().join('|'); if (seen.has(k)) return false; seen.add(k);
    const mv = tubeMoves(t).map(([i, j]) => { let r = 0; const a = t[i], c = a[a.length - 1]; while (r < a.length && a[a.length - 1 - r] === c) r++;
      return [i, j, (t[j].length ? 4 : 0) + (r <= CAP - t[j].length ? 2 : -3) + (r === a.length ? 3 : 0)]; }).sort((x, y) => y[2] - x[2]);
    for (const [i, j] of mv) { path.push([i, j]); if (go(pour(t, i, j))) return true; path.pop(); }
    return false;
  };
  return go(t0) ? path : null;
}

// ---------- PARKING (6x6) : voiture = {h, line, len}, position = index de départ ----------
export function parseCars(b) {
  const m = new Map(); [...b].forEach((c, i) => { if (c !== '.') (m.get(c) || m.set(c, []).get(c)).push(i); });
  return [...m.keys()].sort().map((k) => { const a = m.get(k), h = a[1] - a[0] === 1; return { h, len: a.length, line: h ? Math.floor(a[0] / 6) : a[0] % 6, pos: h ? a[0] % 6 : Math.floor(a[0] / 6) }; });
}
const cell = (c, p) => (c.h ? c.line * 6 + p : p * 6 + c.line);
export function occupancy(cars, pos) { const g = new Int8Array(36).fill(-1); cars.forEach((c, i) => { for (let k = 0; k < c.len; k++) g[cell(c, pos[i] + k)] = i; }); return g; }
export function range(cars, pos, i, g = occupancy(cars, pos)) {
  const c = cars[i]; let a = pos[i], b = pos[i];
  while (a > 0 && g[cell(c, a - 1)] < 0) a--; while (b + c.len < 6 && g[cell(c, b + c.len)] < 0) b++; return [a, b];
}
const enc = (p) => { let k = 0; for (let i = 0; i < p.length; i++) k = k * 6 + p[i]; return k; };
export function solveParking(cars, start, max = 150000) {
  if (start[0] === 4) return []; const prev = new Map([[enc(start), null]]); let fr = [start];
  while (fr.length && prev.size < max) { const nx = [];
    for (const p of fr) { const g = occupancy(cars, p), pk = enc(p);
      for (let i = 0; i < cars.length; i++) { const [a, b] = range(cars, p, i, g);
        for (let q = a; q <= b; q++) { if (q === p[i]) continue; const n = p.slice(); n[i] = q; const k = enc(n); if (prev.has(k)) continue; prev.set(k, [pk, i, q]);
          if (i === 0 && q === 4) { const out = []; let c = prev.get(k); while (c) { out.unshift([c[1], c[2]]); c = prev.get(c[0]); } return out; }
          nx.push(n); } } }
    fr = nx; }
  return null;
}
// Explore toutes les positions atteignables et renvoie la plus éloignée de la sortie.
export function hardest(cars, start, max = 40000) {
  const all = new Map([[enc(start), start]]), q = [start], adj = (p) => { const g = occupancy(cars, p), r = []; for (let i = 0; i < cars.length; i++) { const [a, b] = range(cars, p, i, g); for (let x = a; x <= b; x++) if (x !== p[i]) { const n = p.slice(); n[i] = x; r.push(n); } } return r; };
  for (let h = 0; h < q.length; h++) { if (all.size > max) return null; for (const n of adj(q[h])) { const k = enc(n); if (!all.has(k)) { all.set(k, n); q.push(n); } } }
  const d = new Map(), f = q.filter((p) => p[0] === 4); if (!f.length) return null; f.forEach((p) => d.set(enc(p), 0));
  for (let h = 0; h < f.length; h++) { const x = d.get(enc(f[h])); for (const n of adj(f[h])) { const k = enc(n); if (!d.has(k)) { d.set(k, x + 1); f.push(n); } } }
  return f.map((p) => [p, d.get(enc(p))]); // trié par distance croissante
}
