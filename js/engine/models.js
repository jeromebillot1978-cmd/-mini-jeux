// Modèles stylisés construits en code (aucun fichier à télécharger) + caches partagés.
import * as THREE from 'three';
import { makeGlowTexture } from './particles.js';

const matCache = new Map(), geoCache = new Map();
const shared = (o) => { o.userData.shared = true; return o; };
export function geo(key, make) { if (!geoCache.has(key)) geoCache.set(key, shared(make())); return geoCache.get(key); }
// Matériau PBR mis en cache : couleur, rugosité, métal, émissif, vernis
export function mat(color, o = {}) {
  const key = JSON.stringify([color, o]);
  if (matCache.has(key)) return matCache.get(key);
  const P = o.clearcoat || o.iri || o.sheen ? THREE.MeshPhysicalMaterial : THREE.MeshStandardMaterial;
  const m = new P({ color, roughness: o.rough ?? 0.5, metalness: o.metal ?? 0, flatShading: !!o.flat });
  if (o.emissive !== undefined) { m.emissive = new THREE.Color(o.emissive); m.emissiveIntensity = o.ei ?? 1; }
  if (o.clearcoat) { m.clearcoat = o.clearcoat; m.clearcoatRoughness = o.ccr ?? 0.15; }
  if (o.iri) { m.iridescence = o.iri; m.iridescenceIOR = 1.4; }
  if (o.opacity !== undefined) { m.transparent = true; m.opacity = o.opacity; m.depthWrite = o.depthWrite ?? false; }
  if (o.vc) m.vertexColors = true;
  if (o.side) m.side = o.side;
  matCache.set(key, shared(m)); return m;
}
export function mesh(g, m, { cast = true, receive = true } = {}) { const x = new THREE.Mesh(g, m); x.castShadow = cast; x.receiveShadow = receive; return x; }
export function glowSprite(color, size = 2, opacity = 0.8) {
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: makeGlowTexture(), color, transparent: true, opacity, blending: THREE.AdditiveBlending, depthWrite: false }));
  s.scale.setScalar(size); s.renderOrder = 5; return s;
}

// ---------- ANDROÏDE JOUEUR ----------
export const SKINS = [
  { id: 'nova', name: 'Nova', color: 0x6a4cff, accent: 0x22e1ff, price: 0 },
  { id: 'peach', name: 'Vandal', color: 0xd8204a, accent: 0xffd23f, price: 150 },
  { id: 'mint', name: 'Toxine', color: 0x1fae6a, accent: 0xb8ff3a, price: 250 },
  { id: 'sun', name: 'Solaris', color: 0xe08a10, accent: 0xff2fd0, price: 400 },
  { id: 'ocean', name: 'Cobalt', color: 0x1f6ee0, accent: 0x7dffef, price: 600 },
  { id: 'lava', name: 'Magma', color: 0x8a1a12, accent: 0xff7a1a, price: 900 },
  { id: 'ghost', name: 'Fantôme', color: 0xd8dcec, accent: 0xff2fd0, price: 1300 },
  { id: 'gold', name: 'Chrome', color: 0xc8ccd8, accent: 0x22e1ff, price: 2000, metal: true },
  { id: 'void', name: 'Néant', color: 0x15121f, accent: 0xff2a5a, price: 3000 },
];
export function makeRobot(skinId = 'nova') {
  const sk = SKINS.find((s) => s.id === skinId) || SKINS[0];
  const g = new THREE.Group(), body = new THREE.Group(); g.add(body);
  const armor = mat(sk.color, { rough: sk.metal ? 0.18 : 0.32, metal: sk.metal ? 1 : 0.35, clearcoat: 1, ccr: 0.12 });
  const suit = mat(0x171a26, { rough: 0.55, metal: 0.35 });
  const dark = mat(0x07080f, { rough: 0.12, metal: 0.6, clearcoat: 1, ccr: 0.02 });
  const glow = mat(sk.accent, { emissive: sk.accent, ei: 2.6, rough: 0.4 });
  // jambes articulées (hanche = pivot)
  const legG = geo('an-leg', () => new THREE.CapsuleGeometry(0.11, 0.5, 4, 10)), bootG = geo('an-boot', () => new THREE.BoxGeometry(0.2, 0.14, 0.32));
  const legs = [-1, 1].map((s) => { const p = new THREE.Group(); p.position.set(s * 0.15, 0.8, 0); const l = mesh(legG, suit); l.position.y = -0.36; p.add(l);
    const k = mesh(geo('an-knee', () => new THREE.BoxGeometry(0.16, 0.16, 0.12)), armor); k.position.set(0, -0.38, 0.08); p.add(k);
    const b = mesh(bootG, armor); b.position.set(0, -0.73, 0.05); p.add(b); body.add(p); return p; });
  const torso = mesh(geo('an-torso', () => new THREE.CapsuleGeometry(0.27, 0.38, 6, 14)), suit); torso.position.y = 1.15; torso.scale.set(1.1, 1, 0.8); body.add(torso);
  const chest = mesh(geo('an-chest', () => new THREE.BoxGeometry(0.5, 0.34, 0.2)), armor); chest.position.set(0, 1.27, 0.12); chest.rotation.x = -0.08; body.add(chest);
  const core = mesh(geo('an-core', () => new THREE.BoxGeometry(0.22, 0.05, 0.04)), glow, { cast: false }); core.position.set(0, 1.22, 0.235); body.add(core);
  const belt = mesh(geo('an-belt', () => new THREE.BoxGeometry(0.46, 0.08, 0.3)), dark); belt.position.y = 0.86; body.add(belt);
  const pad = geo('an-pad', () => new THREE.SphereGeometry(0.15, 12, 10));
  [-1, 1].forEach((s) => { const sp = mesh(pad, armor); sp.scale.set(1.15, 0.8, 1); sp.position.set(s * 0.36, 1.43, 0); body.add(sp); });
  const armG = geo('an-arm', () => new THREE.CapsuleGeometry(0.08, 0.42, 4, 8));
  const arms = [-1, 1].map((s) => { const p = new THREE.Group(); p.position.set(s * 0.38, 1.4, 0); const a = mesh(armG, suit); a.position.y = -0.27; p.add(a);
    const gl = mesh(geo('an-glove', () => new THREE.BoxGeometry(0.13, 0.14, 0.13)), armor); gl.position.y = -0.55; p.add(gl); p.rotation.z = s * 0.12; body.add(p); return p; });
  const head = new THREE.Group(); head.position.y = 1.72; body.add(head);
  const helm = mesh(geo('an-helm', () => new THREE.SphereGeometry(0.21, 22, 16)), armor); helm.scale.set(0.95, 1.08, 1.05); head.add(helm);
  const visor = mesh(geo('an-visor', () => new THREE.CapsuleGeometry(0.055, 0.22, 4, 10).rotateZ(Math.PI / 2)), glow, { cast: false }); visor.position.set(0, 0.01, 0.19); head.add(visor);
  const jaw = mesh(geo('an-jaw', () => new THREE.BoxGeometry(0.22, 0.08, 0.1)), dark); jaw.position.set(0, -0.12, 0.13); head.add(jaw);
  const fin = mesh(geo('an-fin', () => new THREE.BoxGeometry(0.03, 0.12, 0.26)), glow, { cast: false }); fin.position.set(0, 0.2, -0.02); head.add(fin);
  const neck = mesh(geo('an-neck', () => new THREE.CylinderGeometry(0.07, 0.09, 0.14, 8)), dark); neck.position.y = 1.56; body.add(neck);
  const halo = glowSprite(sk.accent, 0.9, 0.35); halo.position.set(0, 0.01, 0.22); head.add(halo);
  const jet = glowSprite(sk.accent, 0.01, 0.9); jet.position.set(0, 0.9, -0.3); body.add(jet);
  let t = 0, blink = 2, squash = 0;
  return {
    group: g, color: sk.color, accent: sk.accent,
    land(v = 1) { squash = Math.min(0.3, 0.1 * v); },
    anim(dt, speed, grounded, vy = 0) {
      t += dt * (5 + speed * 1.5);
      const k = Math.min(1, speed / 5), sw = grounded ? Math.sin(t * 1.6) * k : 0;
      legs[0].rotation.x = sw * 0.75; legs[1].rotation.x = -sw * 0.75;
      arms[0].rotation.x = -sw * 0.8; arms[1].rotation.x = sw * 0.8;
      body.position.y = grounded ? Math.abs(Math.cos(t * 1.6)) * 0.05 * k + Math.sin(t * 0.5) * 0.012 : 0;
      body.rotation.x = Math.min(0.22, speed * 0.025);
      squash *= Math.exp(-dt * 10);
      const st = grounded ? 1 - squash : 1 + Math.min(0.08, Math.abs(vy) * 0.008);
      body.scale.set(1 / Math.sqrt(st), st, 1 / Math.sqrt(st));
      if (!grounded) { legs[0].rotation.x = -0.5; legs[1].rotation.x = 0.3; arms[0].rotation.z = -0.7; arms[1].rotation.z = 0.7; jet.scale.setScalar(0.7 + Math.random() * 0.4); }
      else { arms[0].rotation.z = -0.12; arms[1].rotation.z = 0.12; jet.scale.setScalar(0.01); }
      blink -= dt; visor.scale.x = blink < 0.08 ? 0.3 : 1; if (blink < 0) blink = 2.5 + Math.random() * 3;
      halo.material.opacity = 0.25 + Math.sin(t * 2) * 0.1;
    },
  };
}

// ---------- CIBLE PREMIUM ----------
export function makeTarget(scale = 1) {
  const g = new THREE.Group(), face = new THREE.Group(); g.add(face);
  const rings = [[1, 0x161924], [0.8, 0xff2a5a], [0.6, 0x161924], [0.4, 0xe8ecf6]];
  rings.forEach(([r, c], i) => { const m = mesh(geo('tg-r' + r, () => new THREE.CylinderGeometry(r, r, 0.14, 48)), i === 1 ? mat(c, { emissive: c, ei: 1.6, rough: 0.3 }) : mat(c, { rough: 0.22, metal: 0.6, clearcoat: 1, ccr: 0.05 }));
    m.rotation.x = Math.PI / 2; m.position.z = i * 0.03; face.add(m); });
  const eye = mesh(geo('tg-eye', () => new THREE.CylinderGeometry(0.2, 0.2, 0.16, 32)), mat(0xffc93a, { emissive: 0xffa000, ei: 1.6, metal: 0.8, rough: 0.2 }));
  eye.rotation.x = Math.PI / 2; eye.position.z = 0.13; face.add(eye);
  const rim = mesh(geo('tg-rim', () => new THREE.TorusGeometry(1.04, 0.07, 14, 64)), mat(0xffd56a, { metal: 1, rough: 0.18 })); face.add(rim);
  const neon = mesh(geo('tg-neon', () => new THREE.TorusGeometry(1.22, 0.025, 8, 64)), mat(0x22e1ff, { emissive: 0x22e1ff, ei: 3 }), { cast: false }); face.add(neon);
  const halo = glowSprite(0xff2a5a, 4.2, 0.45); halo.position.z = -0.2; g.add(halo);
  g.scale.setScalar(scale);
  g.userData.parts = { face, halo, neon };
  return g;
}

// ---------- OBJETS À COLLECTER ----------
export function makeCoin() {
  const g = new THREE.Group();
  const gold = mat(0xffc83d, { metal: 1, rough: 0.22, emissive: 0x8a5200, ei: 0.5 });
  const c = mesh(geo('coin', () => new THREE.CylinderGeometry(0.42, 0.42, 0.1, 32)), gold); c.rotation.x = Math.PI / 2; g.add(c);
  const s = mesh(geo('coin-in', () => new THREE.CylinderGeometry(0.28, 0.28, 0.13, 6)), mat(0xffe27a, { metal: 1, rough: 0.12, emissive: 0xffa000, ei: 0.6 })); s.rotation.x = Math.PI / 2; g.add(s);
  return g;
}
export const GEM_COLORS = [0xff3d7f, 0x3dc8ff, 0x55ff8a, 0xffd23f, 0xb15cff];
export function makeGem(color = 0x3dc8ff, size = 0.5) {
  const g = new THREE.Group();
  const m = mesh(geo('gem', () => new THREE.OctahedronGeometry(1, 0)), mat(color, { rough: 0.05, clearcoat: 1, ccr: 0.0, iri: 0.7, emissive: color, ei: 0.35, flat: true }));
  m.scale.set(size, size * 1.35, size); g.add(m);
  const h = glowSprite(color, size * 4, 0.45); g.add(h);
  return g;
}
export function makeCrystal(color = 0x9b6bff, rng = Math.random) {
  const g = new THREE.Group(); const m = mat(color, { emissive: color, ei: 1.4, rough: 0.1, clearcoat: 1, flat: true });
  const cg = geo('crys', () => new THREE.ConeGeometry(0.22, 1, 6));
  for (let i = 0; i < 5; i++) { const c = mesh(cg, m); const h = 0.6 + rng() * 0.9; c.scale.set(1, h, 1);
    c.position.set((rng() - 0.5) * 0.5, h / 2, (rng() - 0.5) * 0.5); c.rotation.set((rng() - 0.5) * 0.7, rng() * 3, (rng() - 0.5) * 0.7); g.add(c); }
  const h = glowSprite(color, 3, 0.5); h.position.y = 0.6; g.add(h);
  return g;
}
// Drone sentinelle : coque blindée, anneau lumineux, œil rouge. userData.body = partie animée.
export function makeEnemy(color = 0xff3d6e, spiky = false) {
  const g = new THREE.Group(), b = new THREE.Group(); g.add(b);
  const shell = mesh(geo('dr-shell', () => new THREE.SphereGeometry(0.5, 20, 14)), mat(color, { rough: 0.3, metal: 0.6, clearcoat: 1, ccr: 0.1 }));
  shell.scale.set(1, 0.72, 1); shell.position.y = 0.6; b.add(shell);
  const cap = mesh(geo('dr-cap', () => new THREE.CylinderGeometry(0.28, 0.42, 0.22, 8)), mat(0x12141e, { rough: 0.3, metal: 0.8 })); cap.position.y = 0.92; b.add(cap);
  const ring = mesh(geo('dr-ring', () => new THREE.TorusGeometry(0.52, 0.04, 8, 32)), mat(color, { emissive: color, ei: 2.4 }), { cast: false }); ring.rotation.x = Math.PI / 2; ring.position.y = 0.6; b.add(ring);
  const eye = mesh(geo('dr-eye', () => new THREE.SphereGeometry(0.11, 12, 10)), mat(0xff1030, { emissive: 0xff1030, ei: 3 }), { cast: false }); eye.position.set(0, 0.62, 0.42); b.add(eye);
  const slit = mesh(geo('dr-slit', () => new THREE.BoxGeometry(0.42, 0.05, 0.05)), mat(0x050508, { rough: 0.2 })); slit.position.set(0, 0.74, 0.42); slit.rotation.x = -0.3; b.add(slit);
  const lg = geo('dr-leg', () => new THREE.BoxGeometry(0.08, 0.36, 0.08)), lm = mat(0x22252f, { metal: 0.8, rough: 0.3 });
  for (let i = 0; i < 4; i++) { const a = (i / 4) * Math.PI * 2 + Math.PI / 4, l = mesh(lg, lm); l.position.set(Math.cos(a) * 0.4, 0.22, Math.sin(a) * 0.4); l.rotation.set(Math.sin(a) * 0.5, 0, -Math.cos(a) * 0.5); b.add(l); }
  if (spiky) { const sg = geo('dr-blade', () => new THREE.ConeGeometry(0.07, 0.38, 4)), sm = mat(0xd8dde6, { metal: 1, rough: 0.2 });
    for (let i = 0; i < 8; i++) { const a = (i / 8) * Math.PI * 2, s = mesh(sg, sm); s.position.set(Math.cos(a) * 0.5, 0.6, Math.sin(a) * 0.5); s.rotation.set(Math.sin(a) * 1.57, 0, -Math.cos(a) * 1.57); b.add(s); } }
  const eg = glowSprite(0xff1030, 0.8, 0.6); eg.position.set(0, 0.62, 0.46); b.add(eg);
  g.userData.body = b; return g;
}

// ---------- TEXTURES PROCÉDURALES ----------
const texCache = new Map();
export function tileTexture(a, b, kind = 'tiles') {
  const key = [a, b, kind].join();
  if (texCache.has(key)) return texCache.get(key);
  const S = 512, c = document.createElement('canvas'); c.width = c.height = S; const x = c.getContext('2d');
  const ca = new THREE.Color(a), cb = new THREE.Color(b), css = (col, k = 1) => `rgb(${(col.r * 255 * k) | 0},${(col.g * 255 * k) | 0},${(col.b * 255 * k) | 0})`;
  x.fillStyle = css(ca, 0.55); x.fillRect(0, 0, S, S);
  if (kind === 'hex') {
    const r = 46, h = r * Math.sqrt(3);
    for (let yy = -1; yy < S / h + 1; yy++) for (let xx = -1; xx < S / (r * 1.5) + 1; xx++) {
      const cx = xx * r * 1.5, cy = yy * h + (xx % 2 ? h / 2 : 0), col = (xx + yy) % 3 === 0 ? cb : ca;
      const gr = x.createLinearGradient(cx, cy - r, cx, cy + r); gr.addColorStop(0, css(col, 1.12)); gr.addColorStop(1, css(col, 0.88));
      x.fillStyle = gr; x.beginPath(); for (let i = 0; i < 6; i++) { const an = (i / 6) * Math.PI * 2; x.lineTo(cx + Math.cos(an) * (r - 4), cy + Math.sin(an) * (r - 4)); } x.fill();
    }
  } else {
    const n = 8, t = S / n;
    for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) {
      const col = (i + j) % 2 ? ca : cb, gr = x.createLinearGradient(i * t, j * t, i * t + t, j * t + t);
      gr.addColorStop(0, css(col, 1.1)); gr.addColorStop(1, css(col, 0.9));
      x.fillStyle = gr; const p = 3, rr = 8; x.beginPath(); x.roundRect(i * t + p, j * t + p, t - p * 2, t - p * 2, rr); x.fill();
      x.fillStyle = 'rgba(255,255,255,.10)'; x.fillRect(i * t + p + 4, j * t + p + 3, t - p * 2 - 8, 3);
    }
  }
  for (let i = 0; i < 2500; i++) { x.fillStyle = `rgba(${Math.random() < 0.5 ? '0,0,0' : '255,255,255'},${Math.random() * 0.05})`; x.fillRect(Math.random() * S, Math.random() * S, 2, 2); }
  const tx = new THREE.CanvasTexture(c); tx.colorSpace = THREE.SRGBColorSpace; tx.wrapS = tx.wrapT = THREE.RepeatWrapping; tx.anisotropy = 8;
  tx.userData.shared = true; texCache.set(key, tx); return tx;
}
// Sol techno : plaques métalliques sombres + joints néon (texture d'émission séparée)
function techTextures(a, b, accent) {
  const key = ['tech', a, b, accent].join();
  if (texCache.has(key)) return texCache.get(key);
  const S = 512, n = 4, t = S / n;
  const c = document.createElement('canvas'); c.width = c.height = S; const x = c.getContext('2d');
  const e = document.createElement('canvas'); e.width = e.height = S; const y = e.getContext('2d');
  const ca = new THREE.Color(a), cb = new THREE.Color(b), css = (col, k = 1) => `rgb(${(col.r * 255 * k) | 0},${(col.g * 255 * k) | 0},${(col.b * 255 * k) | 0})`;
  x.fillStyle = css(ca, 0.6); x.fillRect(0, 0, S, S); y.fillStyle = '#000'; y.fillRect(0, 0, S, S);
  for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) {
    const col = (i * 7 + j * 3) % 5 === 0 ? cb : ca, g = x.createLinearGradient(i * t, j * t, i * t + t, j * t + t);
    g.addColorStop(0, css(col, 1.25)); g.addColorStop(1, css(col, 0.85));
    x.fillStyle = g; x.fillRect(i * t + 3, j * t + 3, t - 6, t - 6);
    x.strokeStyle = 'rgba(255,255,255,.07)'; x.lineWidth = 2; x.strokeRect(i * t + 14, j * t + 14, t - 28, t - 28);
    for (const [px, py] of [[18, 18], [t - 18, 18], [18, t - 18], [t - 18, t - 18]]) { x.fillStyle = 'rgba(255,255,255,.18)'; x.beginPath(); x.arc(i * t + px, j * t + py, 3, 0, 7); x.fill(); }
    if ((i + j * 2) % 3 === 0) { x.fillStyle = 'rgba(0,0,0,.25)'; for (let k = 0; k < 5; k++) x.fillRect(i * t + 30, j * t + 40 + k * 12, t - 60, 4); }
  }
  // joints lumineux : lignes fines + quelques segments plus vifs
  const ac = new THREE.Color(accent);
  y.strokeStyle = css(ac, 0.55); y.lineWidth = 3;
  for (let k = 0; k <= n; k++) { y.beginPath(); y.moveTo(k * t, 0); y.lineTo(k * t, S); y.stroke(); y.beginPath(); y.moveTo(0, k * t); y.lineTo(S, k * t); y.stroke(); }
  y.strokeStyle = css(ac, 1); y.lineWidth = 4;
  for (let k = 0; k < 6; k++) { const v = Math.random() < 0.5, q = Math.floor(Math.random() * n) * t, st = Math.floor(Math.random() * n) * t; y.beginPath(); if (v) { y.moveTo(q, st); y.lineTo(q, st + t); } else { y.moveTo(st, q); y.lineTo(st + t, q); } y.stroke(); }
  x.drawImage(e, 0, 0);
  for (let i = 0; i < 3000; i++) { x.fillStyle = `rgba(${Math.random() < 0.5 ? '0,0,0' : '255,255,255'},${Math.random() * 0.05})`; x.fillRect(Math.random() * S, Math.random() * S, 2, 2); }
  const mk = (cv, srgb) => { const tx = new THREE.CanvasTexture(cv); if (srgb) tx.colorSpace = THREE.SRGBColorSpace; tx.wrapS = tx.wrapT = THREE.RepeatWrapping; tx.anisotropy = 8; tx.userData.shared = true; return tx; };
  const out = { map: mk(c, true), emi: mk(e, true) }; texCache.set(key, out); return out;
}
// Matériau de sol, répétition adaptée à la taille
export function floorMat(theme, repeat = 4) {
  const key = [theme.id, theme.floor.join(), theme.accents[0], repeat].join();
  if (matCache.has(key)) return matCache.get(key);
  const tx = techTextures(theme.floor[0], theme.floor[1], theme.accents[0]);
  const map = tx.map.clone(), emi = tx.emi.clone(); [map, emi].forEach((t) => { t.needsUpdate = true; t.repeat.set(repeat, repeat); t.userData.shared = true; });
  const m = new THREE.MeshStandardMaterial({ map, emissiveMap: emi, emissive: 0xffffff, emissiveIntensity: 1.05, roughness: 0.38, metalness: 0.55 });
  matCache.set(key, shared(m)); return m;
}

// ---------- PLATEFORMES ----------
// Arène ronde façon île flottante : dessus carrelé, bord néon, roche dessous.
export function makeArena(theme, radius = 12, { rock = true, rim = true, height = 0.6 } = {}) {
  const g = new THREE.Group();
  const top = new THREE.Mesh(new THREE.CylinderGeometry(radius, radius * 0.97, height, 72, 1), [mat(theme.floorSide, { rough: 0.4, metal: 0.6 }), floorMat(theme, Math.max(1, Math.round(radius / 3))), mat(theme.floorSide, { rough: 0.8 })]);
  top.position.y = -height / 2; top.receiveShadow = true; top.castShadow = true; g.add(top);
  if (rim) { const r = mesh(new THREE.TorusGeometry(radius - 0.05, 0.08, 8, 96), mat(theme.accents[0], { emissive: theme.accents[0], ei: 2.5 }), { cast: false }); r.rotation.x = Math.PI / 2; r.position.y = 0.02; g.add(r); }
  if (rock) g.add(makeRockUnder(theme, radius * 0.97, radius * 0.9, -height));
  return g;
}
export function makeRockUnder(theme, r, depth, y = 0) {
  const cg = new THREE.ConeGeometry(r, depth, 14, 4, true); const p = cg.attributes.position;
  for (let i = 0; i < p.count; i++) { const yy = p.getY(i); if (yy > depth / 2 - 0.01) continue; const k = 1 + (Math.sin(i * 12.9898) * 43758.5453 % 1) * 0.18; p.setX(i, p.getX(i) * k); p.setZ(i, p.getZ(i) * k); }
  cg.computeVertexNormals();
  const m = mesh(cg, mat(theme.rock, { rough: 0.95, flat: true }), { cast: false }); m.rotation.x = Math.PI; m.position.y = y - depth / 2; return m;
}
export function makeBlock(theme, w, h, d, { color, accent = true } = {}) {
  const g = new THREE.Group();
  const b = mesh(new THREE.BoxGeometry(w, h, d), [mat(color ?? theme.floorSide, { rough: 0.6 }), mat(color ?? theme.floorSide, { rough: 0.6 }), floorMat(theme, Math.max(1, Math.round(Math.max(w, d) / 3))), mat(theme.floorSide), mat(color ?? theme.floorSide, { rough: 0.6 }), mat(color ?? theme.floorSide, { rough: 0.6 })]);
  b.position.y = -h / 2; g.add(b);
  if (accent) { const e = mesh(new THREE.BoxGeometry(w + 0.04, 0.08, d + 0.04), mat(theme.accents[0], { emissive: theme.accents[0], ei: 2 }), { cast: false }); e.position.y = -0.06; g.add(e); }
  return g;
}

// Libère la mémoire GPU d'un groupe (sans toucher aux ressources partagées)
export function disposeTree(root) {
  root.traverse((o) => {
    if (o.geometry && !o.geometry.userData.shared) o.geometry.dispose();
    const ms = Array.isArray(o.material) ? o.material : o.material ? [o.material] : [];
    for (const m of ms) { if (m.userData.shared) continue; if (m.map && !m.map.userData.shared && m.map !== makeGlowTexture()) m.map.dispose(); m.dispose(); }
    if (o.isInstancedMesh) o.dispose();
  });
}
