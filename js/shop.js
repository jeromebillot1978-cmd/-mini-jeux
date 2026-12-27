// Aperçu 3D de la boutique : le héros et son taxi sur un plateau tournant
import { Stage, model, MAT, units, M_CAR, THREE } from './sim/g3.js';
import { Fighter } from './action/fighter.js';
import { skin } from './skin.js';
const BASE = { skin: '#e2a87c', top: '#e4502f', open: '#f3ecdc', pants: '#2f4a6a', hair: '#2a1a14', shoe: '#f3ecdc', glove: '#ffd35a', sleeve: false };
export class Preview {
  constructor(host) { this.host = host; this.E = { V: { w: 1, h: 1 }, mouse: true }; const G = (this.G = new Stage(this.E, { sky: ['#1d4a52', '#122e34'], sun: [-30, 60, 50], area: 34, light: 2.9, amb: 1.4, host })); G.mesh(model((m) => { m.cyl(24, 25, 1.4, '#2b6570', 0, -0.7, 0, {}, 48); m.cyl(21, 21, 0.2, '#357a86', 0, 0.02, 0, {}, 48); m.cyl(19.6, 19.6, 0.24, '#2b6570', 0, 0.02, 0, {}, 48); }), MAT.shiny); this.U = units(G, 90); this.t = 0; this.Q = { get t() { return 0; }, snd() {}, shake() {}, freeze() {}, fx: { smoke() {}, burst() {}, ring() {}, add() {} } }; this.F = new Fighter({ look: {}, dir: 1 }); this.dress(); this.last = performance.now(); this.live = true; const loop = () => { if (!this.live) return; this.frame(); requestAnimationFrame(loop); }; loop(); }
  dress(pose) { this.F.look = { ...BASE, ...skin.look }; if (pose) { this.F.set('idle'); this.F.attack('upper'); } if (this.car) { this.G.scene.remove(this.car); this.car.geometry.dispose(); } this.car = this.G.mesh(M_CAR(skin.paint || true), MAT.shiny); this.car.position.set(9, 0.15, -3); this.car.scale.setScalar(1.75); }
  frame() { const n = performance.now(), dt = Math.min(0.05, (n - this.last) / 1000); this.last = n; if (document.hidden) return; this.t += dt; const r = this.host.getBoundingClientRect(); if (!r.width) return; this.E.V.w = r.width; this.E.V.h = r.height; const G = this.G, k = Math.max(25, 36 * r.height / r.width) / 2; G.begin(); this.F.step(dt, this.Q); this.F.x = 0; this.F.draw(this.U, -9, 2, { t: this.t }, 1.05 + Math.sin(this.t * 0.6) * 0.45); this.car.rotation.y = this.t * 0.5; G.view(Math.sin(this.t * 0.2) * 4, 15, 70, 0, 7.4, 0, THREE.MathUtils.radToDeg(Math.atan(k / 71)) * 2); G.end(); }
  free() { this.live = false; this.G.free(); }
}
