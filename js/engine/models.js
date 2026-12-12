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

// ---------- ROBOT JOUEUR ----------
export const SKINS = [
  { id: 'nova', name: 'Nova', color: 0x7c5cff, accent: 0x22e1ff, price: 0 },
  { id: 'peach', name: 'Pêche', color: 0xff7a8a, accent: 0xffe08a, price: 150 },
  { id: 'mint', name: 'Menthe', color: 0x2fd8a0, accent: 0xfff36b, price: 250 },
  { id: 'sun', name: 'Soleil', color: 0xffb020, accent: 0xff3d6e, price: 400 },
  { id: 'ocean', name: 'Océan', color: 0x2a8bff, accent: 0x7dffef, price: 600 },
  { id: 'lava', name: 'Magma', color: 0xe8322f, accent: 0xffb33d, price: 900 },
  { id: 'ghost', name: 'Spectre', color: 0xe8ecff, accent: 0xff4fd8, price: 1300 },
  { id: 'gold', name: 'Or pur', color: 0xffcf40, accent: 0xffffff, price: 2000, metal: true },
  { id: 'void', name: 'Néant', color: 0x1a1430, accent: 0xff2fd0, price: 3000 },
];
export function makeRobot(skinId = 'nova') {
  const sk = SKINS.find((s) => s.id === skinId) || SKINS[0];
  const g = new THREE.Group(), body = new THREE.Group(); g.add(body);
  const skin = mat(sk.color, { rough: sk.metal ? 0.25 : 0.35, metal: sk.metal ? 1 : 0.05, clearcoat: 1, ccr: 0.1 });
  const white = mat(0xf4f6ff, { rough: 0.3, clearcoat: 1, ccr: 0.08 });
  const dark = mat(0x0b1030, { rough: 0.15, metal: 0.3, clearcoat: 1, ccr: 0.02 });
  const glow = mat(sk.accent, { emissive: sk.accent, ei: 2.2, rough: 0.4 });
  const torso = mesh(geo('rb-torso', () => new THREE.CapsuleGeometry(0.42, 0.32, 8, 20)), skin); torso.position.y = 0.82; body.add(torso);
  const belly = mesh(geo('rb-belly', () => new THREE.SphereGeometry(0.28, 20, 14)), white); belly.scale.set(1, 1.05, 0.45); belly.position.set(0, 0.8, 0.3); body.add(belly);
  const head = new THREE.Group(); head.position.y = 1.52; body.add(head);
  const skull = mesh(geo('rb-head', () => new THREE.SphereGeometry(0.47, 28, 20)), white); skull.scale.set(1.12, 0.92, 1); head.add(skull);
  const visor = mesh(geo('rb-visor', () => new THREE.SphereGeometry(0.4, 28, 18)), dark); visor.scale.set(1.08, 0.66, 0.62); visor.position.set(0, -0.02, 0.2); head.add(visor);
  const eyeG = geo('rb-eye', () => new THREE.CapsuleGeometry(0.055, 0.07, 4, 10));
  const eyes = [-0.15, 0.15].map((x) => { const e = mesh(eyeG, glow, { cast: false }); e.position.set(x, 0, 0.44); head.add(e); return e; });
  const ear = geo('rb-ear', () => new THREE.CylinderGeometry(0.12, 0.12, 0.1, 18));
  [-1, 1].forEach((s) => { const e = mesh(ear, skin); e.rotation.z = Math.PI / 2; e.position.set(s * 0.52, 0, 0); head.add(e); });
  const ant = mesh(geo('rb-ant', () => new THREE.CylinderGeometry(0.02, 0.025, 0.3, 6)), dark); ant.position.set(0, 0.52, 0); head.add(ant);
  const bulb = mesh(geo('rb-bulb', () => new THREE.SphereGeometry(0.08, 14, 10)), glow, { cast: false }); bulb.position.set(0, 0.7, 0); head.add(bulb);
  const halo = glowSprite(sk.accent, 0.7, 0.7); halo.position.copy(bulb.position); head.add(halo);
  const armG = geo('rb-arm', () => new THREE.CapsuleGeometry(0.11, 0.3, 4, 10));
  const arms = [-1, 1].map((s) => { const p = new THREE.Group(); p.position.set(s * 0.5, 1.05, 0); const a = mesh(armG, skin); a.position.y = -0.22; p.add(a);
    const h = mesh(geo('rb-hand', () => new THREE.SphereGeometry(0.13, 12, 10)), white); h.position.y = -0.45; p.add(h); p.rotation.z = s * 0.25; body.add(p); return p; });
  const footG = geo('rb-foot', () => new THREE.SphereGeometry(0.17, 14, 10));
  const feet = [-1, 1].map((s) => { const f = mesh(footG, dark); f.scale.set(1, 0.6, 1.35); f.position.set(s * 0.2, 0.1, 0.04); g.add(f); return f; });
  const jet = glowSprite(sk.accent, 0.01, 0.9); jet.position.set(0, 0.3, -0.25); body.add(jet);
  let t = 0, blink = 2, squash = 0;
  return {
    group: g, color: sk.color, accent: sk.accent,
    land(v = 1) { squash = Math.min(0.35, 0.12 * v); },
    anim(dt, speed, grounded, vy = 0) {
      t += dt * (5 + speed * 1.4);
      const sw = grounded ? Math.sin(t * 1.6) * Math.min(1, speed / 5) : 0;
      arms[0].rotation.x = sw * 0.9; arms[1].rotation.x = -sw * 0.9;
      feet[0].position.z = 0.04 + sw * 0.22; feet[1].position.z = 0.04 - sw * 0.22;
      feet[0].position.y = 0.1 + Math.max(0, -sw) * 0.12; feet[1].position.y = 0.1 + Math.max(0, sw) * 0.12;
      body.position.y = grounded ? Math.abs(Math.sin(t * 1.6)) * 0.06 * Math.min(1, speed / 4) + Math.sin(t * 0.5) * 0.02 : 0;
      body.rotation.x = Math.min(0.25, speed * 0.03);
      squash *= Math.exp(-dt * 10);
      const st = grounded ? 1 - squash : 1 + Math.min(0.15, Math.abs(vy) * 0.012);
      body.scale.set(1 / Math.sqrt(st), st, 1 / Math.sqrt(st));
      if (!grounded) { arms[0].rotation.z = -1.2; arms[1].rotation.z = 1.2; jet.scale.setScalar(0.6 + Math.random() * 0.3); }
      else { arms[0].rotation.z = -0.25; arms[1].rotation.z = 0.25; jet.scale.setScalar(0.01); }
      head.rotation.z = Math.sin(t * 0.8) * 0.04;
      blink -= dt; const b = blink < 0.12 ? 0.15 : 1; eyes[0].scale.y = eyes[1].scale.y = b; if (blink < 0) blink = 2 + Math.random() * 3;
      halo.material.opacity = 0.5 + Math.sin(t * 2) * 0.25;
    },
  };
}

// ---------- CIBLE PREMIUM ----------
export function makeTarget(scale = 1) {
  const g = new THREE.Group(), face = new THREE.Group(); g.add(face);
  const rings = [[1, 0xff3355], [0.8, 0xfff6f0], [0.6, 0xff3355], [0.4, 0xfff6f0]];
  rings.forEach(([r, c], i) => { const m = mesh(geo('tg-r' + r, () => new THREE.CylinderGeometry(r, r, 0.14, 48)), mat(c, { rough: 0.25, clearcoat: 1, ccr: 0.05 }));
    m.rotation.x = Math.PI / 2; m.position.z = i * 0.03; face.add(m); });
  const eye = mesh(geo('tg-eye', () => new THREE.CylinderGeometry(0.2, 0.2, 0.16, 32)), mat(0xffc93a, { emissive: 0xffa000, ei: 1.6, metal: 0.8, rough: 0.2 }));
  eye.rotation.x = Math.PI / 2; eye.position.z = 0.13; face.add(eye);
  const rim = mesh(geo('tg-rim', () => new THREE.TorusGeometry(1.04, 0.07, 14, 64)), mat(0xffd56a, { metal: 1, rough: 0.18 })); face.add(rim);
  const neon = mesh(geo('tg-neon', () => new THREE.TorusGeometry(1.22, 0.025, 8, 64)), mat(0x22e1ff, { emissive: 0x22e1ff, ei: 3 }), { cast: false }); face.add(neon);
  const halo = glowSprite(0xff6a9a, 4.2, 0.55); halo.position.z = -0.2; g.add(halo);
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
export function makeEnemy(color = 0xff3d6e, spiky = false) {
  const g = new THREE.Group(), b = new THREE.Group(); g.add(b);
  const m = mat(color, { rough: 0.3, clearcoat: 1, ccr: 0.1 });
  const body = mesh(geo('en-b', () => new THREE.SphereGeometry(0.55, 24, 18)), m); body.scale.set(1, 0.85, 1); body.position.y = 0.48; b.add(body);
  const white = mat(0xffffff, { rough: 0.2 }), black = mat(0x111111, { rough: 0.2 });
  [-1, 1].forEach((s) => { const e = mesh(geo('en-e', () => new THREE.SphereGeometry(0.15, 12, 10)), white); e.position.set(s * 0.2, 0.58, 0.42); b.add(e);
    const p = mesh(geo('en-p', () => new THREE.SphereGeometry(0.08, 10, 8)), black); p.position.set(s * 0.2, 0.58, 0.55); b.add(p);
    const br = mesh(geo('en-br', () => new THREE.BoxGeometry(0.22, 0.05, 0.05)), black); br.position.set(s * 0.2, 0.76, 0.5); br.rotation.z = -s * 0.45; b.add(br); });
  if (spiky) { const sg = geo('en-s', () => new THREE.ConeGeometry(0.12, 0.35, 8)), sm = mat(0xffffff, { rough: 0.3 });
    for (let i = 0; i < 8; i++) { const a = (i / 8) * Math.PI * 2, s = mesh(sg, sm); s.position.set(Math.cos(a) * 0.52, 0.5, Math.sin(a) * 0.52); s.rotation.set(Math.sin(a) * 1.57, 0, -Math.cos(a) * 1.57); b.add(s); } }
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
// Matériau de sol carrelé, répétition adaptée à la taille
export function floorMat(theme, repeat = 4, kind = theme.tile || 'tiles') {
  const key = [theme.id, theme.floor.join(), repeat, kind].join();
  if (matCache.has(key)) return matCache.get(key);
  const t = tileTexture(theme.floor[0], theme.floor[1], kind).clone(); t.needsUpdate = true; t.repeat.set(repeat, repeat); t.userData.shared = true;
  const m = new THREE.MeshStandardMaterial({ map: t, color: 0xd2d2d2, roughness: 0.55, metalness: 0.05 }); matCache.set(key, shared(m)); return m;
}

// ---------- PLATEFORMES ----------
// Arène ronde façon île flottante : dessus carrelé, bord néon, roche dessous.
export function makeArena(theme, radius = 12, { rock = true, rim = true, height = 0.6 } = {}) {
  const g = new THREE.Group();
  const top = new THREE.Mesh(new THREE.CylinderGeometry(radius, radius * 0.97, height, 72, 1), [mat(theme.floorSide, { rough: 0.6 }), floorMat(theme, radius / 3), mat(theme.floorSide, { rough: 0.8 })]);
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
