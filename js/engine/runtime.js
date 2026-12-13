// Exécution d'un mini-jeu : construit le monde, fournit l'API commune (ctx) aux jeux,
// gère chrono, vies, combo/multiplicateur, récompenses visuelles, fin de partie.
import * as THREE from 'three';
import { makeRng, clamp, damp } from './util.js';
import { THEMES, variantTheme, buildWorld } from './world.js';
import { makeRobot, disposeTree } from './models.js';
import { screenFlash, hitVignette } from './ui.js';

const _v = new THREE.Vector3(), _f = new THREE.Vector3(), _r = new THREE.Vector3(), UP = new THREE.Vector3(0, 1, 0);

// ---------- Robot contrôlé par le joueur ----------
export class Player {
  constructor(ctx, o = {}) {
    this.ctx = ctx; this.o = Object.assign({ speed: 7, jump: 10, gravity: 28, acc: 12, ground: () => 0, bounds: null, canJump: true, air: 0.6, lockZ: false, lockX: false }, o);
    this.robot = makeRobot(ctx.skin); this.mesh = this.robot.group; this.pos = this.mesh.position;
    this.vel = new THREE.Vector3(); this.onGround = true; this.radius = 0.45; this.facing = o.facing ?? Math.PI; this.inv = 0; this.coyote = 0; this.buffer = 0;
    this.fell = false; this.frozen = false; this.dustT = 0; this.speedMul = 1;
    if (o.start) this.pos.copy(o.start);
    if (this.o.face !== undefined) this.facing = this.o.face + (this.o.lean ? clamp(this.vel.x * 0.06, -0.5, 0.5) : 0);
    this.mesh.rotation.y = this.facing;
    ctx.add(this.mesh);
  }
  get dir() { const i = this.ctx.input.move; if (this.frozen) return _v.set(0, 0, 0);
    const cam = this.ctx.e.camera; cam.getWorldDirection(_f); _f.y = 0; if (_f.lengthSq() < 1e-4) _f.set(0, 0, -1); _f.normalize(); _r.crossVectors(_f, UP);
    _v.set(0, 0, 0).addScaledVector(_f, -i.y).addScaledVector(_r, i.x);
    if (this.o.lockZ) _v.z = 0; if (this.o.lockX) _v.x = 0; return _v; }
  update(dt) {
    const o = this.o, a = this.onGround ? o.acc : o.acc * o.air;
    let tx, tz;
    if (o.drive) { const v = o.drive(dt); tx = v.x; tz = v.z; } else { const d = this.dir, sp = o.speed * this.speedMul; tx = d.x * sp; tz = d.z * sp; }
    this.vel.x += (tx - this.vel.x) * Math.min(1, dt * a); this.vel.z += (tz - this.vel.z) * Math.min(1, dt * a);
    const inp = this.ctx.input;
    if (inp.pressed) this.buffer = 0.14; else this.buffer -= dt;
    this.coyote = this.onGround ? 0.1 : this.coyote - dt;
    if (o.canJump && this.buffer > 0 && this.coyote > 0 && !this.frozen) this.jump();
    if (!inp.action && this.vel.y > 0 && o.canJump) this.vel.y -= o.gravity * dt * 0.9; // saut variable
    this.vel.y -= o.gravity * dt;
    const py = this.pos.y;
    this.pos.addScaledVector(this.vel, dt);
    if (o.bounds) {
      const b = o.bounds;
      if (b.r) { const dx = this.pos.x - (b.x || 0), dz = this.pos.z - (b.z || 0), l = Math.hypot(dx, dz); if (l > b.r) { this.pos.x = (b.x || 0) + dx / l * b.r; this.pos.z = (b.z || 0) + dz / l * b.r; } }
      else { this.pos.x = clamp(this.pos.x, b.minX, b.maxX); this.pos.z = clamp(this.pos.z, b.minZ, b.maxZ); }
    }
    const h = o.ground(this.pos.x, this.pos.z, this.pos.y);
    const was = this.onGround;
    if (h !== null && h !== undefined && this.pos.y <= h && py >= h - 0.7 && this.vel.y <= 0) {
      this.pos.y = h; if (!was) { this.robot.land(-this.vel.y / 8); this.ctx.fx.emit('dust', this.pos, 0xffffff, 0.8); this.ctx.sfx('land'); } this.vel.y = 0; this.onGround = true;
    } else this.onGround = false;
    if (this.pos.y < -12 && !this.fell) { this.fell = true; this.o.onFall?.(); }
    const hs = Math.hypot(this.vel.x, this.vel.z);
    if (hs > 0.5) { const tgt = Math.atan2(this.vel.x, this.vel.z); let df = tgt - this.facing; df = Math.atan2(Math.sin(df), Math.cos(df)); this.facing += df * Math.min(1, dt * 12); }
    if (this.o.face !== undefined) this.facing = this.o.face + (this.o.lean ? clamp(this.vel.x * 0.06, -0.5, 0.5) : 0);
    this.mesh.rotation.y = this.facing;
    if (this.onGround && hs > 4) { this.dustT -= dt; if (this.dustT < 0) { this.dustT = 0.12; this.ctx.fx.smoke.spawn(this.pos.x, this.pos.y + 0.1, this.pos.z, -this.vel.x * 0.1, 0.5, -this.vel.z * 0.1, 0.45, 0.3, 0.8, 1, 1, 1, { shape: 2, alpha: 0.35, drag: 2 }); } }
    this.robot.anim(dt, this.o.animSpeed ? this.o.animSpeed() : hs, this.onGround, this.vel.y);
    if (this.inv > 0) { this.inv -= dt; this.mesh.visible = this.inv <= 0 || Math.floor(this.inv * 14) % 2 === 0; } else this.mesh.visible = true;
  }
  jump(v = this.o.jump) { this.vel.y = v; this.onGround = false; this.coyote = 0; this.buffer = 0; this.ctx.sfx('jump'); this.ctx.fx.emit('dust', this.pos, 0xffffff, 0.5); }
  knock(dx, dz, f = 10, up = 5) { const l = Math.hypot(dx, dz) || 1; this.vel.x = dx / l * f; this.vel.z = dz / l * f; this.vel.y = up; this.onGround = false; }
  dist(p) { return Math.hypot(p.x - this.pos.x, p.z - this.pos.z); }
}

// ---------- Partie ----------
export class GameRun {
  constructor(app, def, opt = {}) {
    this.app = app; this.def = def; this.opt = opt; this.e = app.engine;
    this.rng = makeRng(opt.seed);
    const themeId = opt.theme || this.rng.pick(def.themes || Object.keys(THEMES));
    this.theme = variantTheme(THEMES[themeId], this.rng);
    this.diff = clamp(opt.difficulty ?? 0.35, 0, 1);
    this.state = 'intro'; this.points = 0; this.comboN = 0; this.bestCombo = 0; this.elapsed = 0; this.timers = [];
    const perks = opt.perks || {};
    // mode exigeant : une vie de moins par épreuve (minimum 2)
    this.maxLives = def.lives === 0 ? 0 : Math.max(2, (def.lives ?? 3) - 1) + (perks.lives || 0);
    this.pace = 1.15; // tout le jeu tourne 15 % plus vite (le chrono reste en temps réel)
    this.livesN = this.maxLives; this.shield = perks.shield || 0;
    this.total = def.time ? def.time + (perks.time || 0) : 0; this.left = this.total;
    this.mult = perks.mult || 1; this.comboStart = perks.combo || 0;
    this.root = new THREE.Group(); this.e.scene.add(this.root);
    this.raycaster = new THREE.Raycaster();
    this.build();
  }
  build() {
    const def = this.def, e = this.e, app = this.app, self = this;
    this.world = buildWorld(e, this.theme, this.rng, def.world ? def.world(this.diff) : {});
    this.root.add(this.world.group);
    const ctx = this.ctx = {
      THREE, rng: this.rng, diff: this.diff, theme: this.theme, e, fx: e.particles, input: app.input, hud: app.hud, world: this.world, skin: app.save.d.skin,
      get time() { return self.elapsed; }, get left() { return self.left; }, get points() { return self.points; }, get lives() { return self.livesN; }, get comboN() { return self.comboN; },
      add: (o) => { this.root.add(o); return o; }, remove: (o) => { this.root.remove(o); },
      sfx: (n, p) => app.audio.play(n, p),
      vibrate: (ms) => { if (app.save.d.opts.vibe && navigator.vibrate) navigator.vibrate(ms); },
      player: (o) => new Player(ctx, o),
      cam: { follow: (obj, off, look, o) => e.camFollow(obj, off, look, o), set: (p, l, o) => e.camSet(p, l, o), shake: (a) => e.shake(a), orbit: (...a) => e.camOrbit(...a) },
      light: (x, z) => e.setLightCenter(x, z),
      after: (t, fn) => { this.timers.push({ t: this.elapsed + t, fn }); },
      progress: (t) => app.hud.progress(t),
      msg: (t, small, dur) => app.hud.message(t, small, dur),
      float: (t, p, c, s) => app.hud.float(t, p, c, s),
      // Points : multiplicateur de combo + bonus de campagne, effets de récompense
      score: (n, pos, o = {}) => {
        const m = o.noMult ? 1 : this.comboMult() * this.mult, pts = Math.round(n * m);
        this.points += pts; app.hud.score(this.points);
        if (pos) { app.hud.float(`+${pts}`, pos, o.color || (m > 1.5 ? '#ff8ae6' : '#ffd23f'), m > 2 ? 30 : 24); if (!o.quiet) e.particles.emit('stars', pos, 0xffd23f, 0.6); }
        const b = document.getElementById('hud-points'); b.classList.remove('bump'); void b.offsetWidth; b.classList.add('bump');
        return pts;
      },
      combo: (pos) => {
        this.comboN++; this.bestCombo = Math.max(this.bestCombo, this.comboN);
        app.hud.combo(this.comboN, this.comboMult());
        if (this.comboN >= 3) app.audio.play('combo', this.comboN);
        if (this.comboN > 0 && this.comboN % 10 === 0 && pos) { app.hud.float(`COMBO ${this.comboN} !`, pos.clone().add(new THREE.Vector3(0, 1.5, 0)), '#22e1ff', 30); e.particles.emit('bonus', pos, 0x22e1ff); }
      },
      breakCombo: () => { if (this.comboN >= 3) app.hud.float('combo perdu', (this.ctx.focus || new THREE.Vector3()).clone(), '#ff8aa0', 18); this.comboN = 0; app.hud.combo(0, 1); },
      hurt: (pos, o = {}) => {
        if (this.state !== 'play') return false;
        e.shake(0.55); e.hitFlash(0.7); hitVignette(); ctx.vibrate(60); app.audio.play('hit');
        if (pos) { e.particles.emit('sparks', pos, 0xff4d6d, 1.2); e.particles.flash(pos, 0xff3355, 4); }
        ctx.breakCombo();
        if (this.shield > 0 && !o.fatal) { this.shield--; app.hud.float('🛡️ bouclier', pos || new THREE.Vector3(), '#22e1ff'); return false; }
        if (!this.maxLives && !o.fatal) return false;
        this.livesN = o.fatal ? 0 : this.livesN - 1; app.hud.lives(this.livesN);
        if (this.livesN <= 0) { ctx.end(false); return true; }
        return false;
      },
      heal: () => { if (this.livesN < this.maxLives) { this.livesN++; app.hud.lives(this.livesN); } },
      addTime: (s, pos) => { if (!this.total) return; this.left = Math.min(this.left + s, this.total + 30); if (pos) app.hud.float(`+${s}s`, pos, '#3dffa8', 22); },
      good: (pos, color = 0x3dffa8) => { e.particles.emit('burst', pos, color, 0.7); app.audio.play('good'); },
      boom: (pos, color = 0xffa040, n = 1) => { e.particles.emit('burst', pos, color, n); e.particles.emit('smoke', pos, 0xffffff, n); e.shake(0.25 * n); app.audio.play('boom'); },
      flash: (c, o) => screenFlash(c, o),
      ray: (tap) => { this.raycaster.setFromCamera(new THREE.Vector2(tap.x, tap.y), e.camera); return this.raycaster; },
      pick: (tap, objs) => { const h = ctx.ray(tap).intersectObjects(objs, true)[0]; if (!h) return null; let o = h.object; while (o && !objs.includes(o)) o = o.parent; return o ? { obj: o, point: h.point } : null; },
      groundAt: (tap, y = 0) => { const p = new THREE.Vector3(); return ctx.ray(tap).ray.intersectPlane(new THREE.Plane(UP, -y), p) ? p : null; },
      end: (ok) => this.finish(ok),
      focus: null,
    };
    this.inst = def.setup(ctx) || {};
    e.intro(def.introScale ?? 2.2);
    app.hud.reset(def.name, this.maxLives, this.total);
    if (this.total) app.hud.time(this.left, this.total);
  }
  comboMult() { const c = this.comboN + this.comboStart; return Math.min(5, 1 + Math.floor(c / 4) * 0.5); }
  begin() { // compte à rebours 3-2-1-GO
    this.state = 'count'; let n = 3; const app = this.app;
    const step = () => {
      if (this.state !== 'count') return;
      if (n > 0) { app.hud.message(String(n), false, 0.9); app.audio.play('count'); n--; this._cd = setTimeout(step, 650); }
      else { app.hud.message('GO !', false, 0.9); app.audio.play('go'); this.state = 'play'; this.inst.start?.(); }
    };
    step();
  }
  update(dt) {
    const i = this.inst;
    for (const f of this.world.anim) f(dt, this.e.time);
    if (this.state === 'play') {
      this.elapsed += dt;
      for (let k = this.timers.length - 1; k >= 0; k--) if (this.elapsed >= this.timers[k].t) { const t = this.timers.splice(k, 1)[0]; t.fn(); }
      if (this.total) {
        const before = Math.ceil(this.left); this.left -= dt; this.app.hud.time(this.left, this.total);
        if (this.left < 5.5 && Math.ceil(this.left) !== before && this.left > 0) this.app.audio.play('tick');
        if (this.left <= 0) {
          const t = this.def.timeout || 'score';
          if (i.timeout) i.timeout();
          else this.finish(t === 'win' ? true : t === 'lose' ? false : this.points >= (this.def.par * (this.def.minRatio ?? 0.35)));
        }
      }
      if (this.state === 'play') i.update?.(dt * this.pace);
      if (this.state === 'play' && i.tap) for (const t of this.app.input.taps) i.tap(t);
    } else if (this.state === 'count' || this.state === 'intro') i.idle?.(dt);
    else if (this.state === 'end') i.update?.(dt * 0.25);
  }
  finish(ok) {
    if (this.state === 'end') return; this.state = 'end'; clearTimeout(this._cd);
    const def = this.def;
    const stars = ok ? (this.points >= def.par ? 3 : this.points >= def.par * 0.6 ? 2 : 1) : 0;
    this.result = { ok, stars, score: this.points, bestCombo: this.bestCombo, id: def.id };
    const app = this.app, f = this.ctx.focus || this.e.rig.curLook;
    if (ok) { app.audio.play('win'); this.e.particles.emit('victory', f.clone ? f.clone() : f, 0xffffff, 1); app.hud.message(stars === 3 ? 'RANG S' : 'MISSION OK', false, 1.4); }
    else { app.audio.play('lose'); app.hud.message(this.left <= 0 && this.total ? 'TEMPS ÉCOULÉ' : 'ÉCHEC', true, 1.4); }
    this.e.timeScale = 0.35; this._slowT = setTimeout(() => { this.e.timeScale = 1; }, 900);
    this._endT = setTimeout(() => { if (!this.disposed) this.opt.onEnd?.(this.result); }, 1500);
  }
  dispose() {
    this.disposed = true; clearTimeout(this._cd); clearTimeout(this._endT); clearTimeout(this._slowT); this.inst.dispose?.();
    this.e.scene.remove(this.root); disposeTree(this.root);
    this.e.particles.clear(); this.e.particles.ambient(null);
    this.e.timeScale = 1;
  }
}
export { damp };
