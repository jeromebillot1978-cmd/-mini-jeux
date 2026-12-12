// Outils partagés par les mini-jeux.
import * as THREE from 'three';
export * from '../engine/models.js';
export { THREE };
export const V3 = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
export const TAU = Math.PI * 2;

// Caméra d'arène : suit le joueur à moitié, pour garder tout le terrain lisible.
export function arenaCam(ctx, target, { h = 13, d = 12, f = 0.45, k = 3.5, fov = 50, look = 0 } = {}) {
  // plongée plus cinématique : un peu moins haut, un peu plus loin, l'horizon reste visible
  const len = Math.hypot(h, d); h = len * 0.62; d = len * 0.8;
  const proxy = new THREE.Object3D();
  proxy.position.set(target.x * f, 0, target.z * f);
  ctx.e.camFollow(proxy, V3(0, h, d), V3(0, look, 0), { k, fov });
  ctx.focus = target;
  return () => { proxy.position.set(target.x * f, 0, target.z * f); ctx.light(proxy.position.x, proxy.position.z); };
}
// Pool d'objets réutilisables (aucune création pendant le jeu)
export function pool(make, n, ctx) {
  const items = Array.from({ length: n }, () => { const o = make(); o.visible = false; o.userData.on = false; ctx.add(o); return o; });
  return {
    items,
    get() { const o = items.find((x) => !x.userData.on); if (!o) return null; o.userData.on = true; o.visible = true; return o; },
    free(o) { o.userData.on = false; o.visible = false; },
    each(fn) { for (const o of items) if (o.userData.on) fn(o); },
    count() { return items.filter((x) => x.userData.on).length; },
  };
}
export const dist2 = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
export function randInDisk(rng, r, min = 0) { const a = rng() * TAU, d = min + Math.sqrt(rng()) * (r - min); return [Math.cos(a) * d, Math.sin(a) * d]; }
// Anneau au sol (télégraphe de danger / zone)
export function groundRing(color, r = 1, w = 0.12) {
  const m = new THREE.Mesh(new THREE.RingGeometry(r - w, r, 48), new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.9, depthWrite: false, side: THREE.DoubleSide }));
  m.rotation.x = -Math.PI / 2; m.position.y = 0.03; m.renderOrder = 2; return m;
}
export function groundDisc(color, r = 1, opacity = 0.35) {
  const m = new THREE.Mesh(new THREE.CircleGeometry(r, 40), new THREE.MeshBasicMaterial({ color, transparent: true, opacity, depthWrite: false }));
  m.rotation.x = -Math.PI / 2; m.position.y = 0.025; m.renderOrder = 2; return m;
}
// Texture d'emoji / symbole sur fond dégradé (cartes, pastilles)
const emCache = new Map();
export function emojiTexture(ch, bg1 = '#7c5cff', bg2 = '#ff4fd8') {
  const k = ch + bg1 + bg2; if (emCache.has(k)) return emCache.get(k);
  const c = document.createElement('canvas'); c.width = c.height = 256; const x = c.getContext('2d');
  const g = x.createLinearGradient(0, 0, 256, 256); g.addColorStop(0, bg1); g.addColorStop(1, bg2);
  x.fillStyle = g; x.beginPath(); x.roundRect(6, 6, 244, 244, 36); x.fill();
  x.strokeStyle = 'rgba(255,255,255,.6)'; x.lineWidth = 6; x.stroke();
  x.font = '150px "Apple Color Emoji","Segoe UI Emoji","Noto Color Emoji",sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(ch, 128, 140);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.userData.shared = true; emCache.set(k, t); return t;
}
// Flèche 3D (indicateur de direction)
export function makeArrow(color = 0x22e1ff) {
  const g = new THREE.Group();
  const m = new THREE.MeshStandardMaterial({ color, emissive: color, emissiveIntensity: 1.5 });
  const head = new THREE.Mesh(new THREE.ConeGeometry(0.35, 0.7, 3), m); head.rotation.x = -Math.PI / 2; head.position.z = -0.45; g.add(head);
  const tail = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.08, 0.6), m); g.add(tail); return g;
}
// Cube lumineux aux arêtes néon
export function neonCube(size, color) {
  const g = new THREE.Group();
  const b = new THREE.Mesh(new THREE.BoxGeometry(size, size, size), new THREE.MeshPhysicalMaterial({ color, roughness: 0.25, metalness: 0.1, clearcoat: 1, emissive: color, emissiveIntensity: 0.25 }));
  b.castShadow = true; g.add(b);
  const e = new THREE.LineSegments(new THREE.EdgesGeometry(b.geometry), new THREE.LineBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.9 }));
  e.scale.setScalar(1.005); g.add(e); g.userData.size = size; return g;
}
