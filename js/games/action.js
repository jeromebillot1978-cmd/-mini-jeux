// ACTION : Dodge Cubes, Tir sur cibles, Défense de base, Arène de survie, Laser Escape
import { THREE, V3, TAU, arenaCam, pool, dist2, randInDisk, groundRing, neonCube, makeArena, makeBlock, makeTarget, makeEnemy, makeCrystal, makeGem, glowSprite, mat, mesh } from './kit.js';

// ---------------------------------------------------------------- DODGE CUBES
export const dodge = {
  id: 'dodge', name: 'Dodge Cubes', cat: 'action', icon: '🧊', desc: 'Des blocs néon balaient l\'arène à pleine vitesse. Esquive-les, frôle-les pour des bonus de style.',
  controls: 'move+action', action: 'SAUT', themes: ['neon', 'space', 'ice', 'candy'], time: 40, timeout: 'win', lives: 3, par: 900, goal: 'Survis 40 secondes',
  setup(ctx) {
    const { rng, diff, fx } = ctx, R = 11;
    ctx.add(makeArena(ctx.theme, R + 0.6));
    const p = ctx.player({ bounds: { r: R - 0.3 }, speed: 7.5 });
    const cam = arenaCam(ctx, p.pos, { h: 14, d: 13 });
    const cols = [...ctx.theme.accents, 0xffd23f, 0x7c5cff, 0x3dffa8];
    const cubes = pool(() => neonCube(1, 0xffffff), 22, ctx);
    let spawnT = 1.2;
    const spawn = () => {
      const c = cubes.get(); if (!c) return;
      const u = c.userData, s = rng.range(0.9, 1.7 + diff * 0.7), a = rng() * TAU;
      u.size = s; c.scale.setScalar(s);
      const sx = Math.cos(a) * (R + 3), sz = Math.sin(a) * (R + 3);
      const [ax, az] = randInDisk(rng, R * 0.7);
      const aim = rng.chance(0.3 + Math.min(0.35, ctx.time / 80)) ? V3(p.pos.x + rng.range(-2, 2), 0, p.pos.z + rng.range(-2, 2)) : V3(ax, 0, az);
      const sp = rng.range(5, 7.5) + diff * 4 + Math.min(4, ctx.time / 10);
      u.v = V3(aim.x - sx, 0, aim.z - sz).normalize().multiplyScalar(sp);
      u.hop = rng.chance(0.15 + diff * 0.25); u.vy = 0; u.near = false; u.col = rng.pick(cols); u.spin = V3(rng.range(-3, 3), rng.range(-3, 3), rng.range(-3, 3));
      c.children[0].material.color.set(u.col); c.children[0].material.emissive.set(u.col);
      c.position.set(sx, u.hop ? 4 : s / 2, sz);
    };
    return {
      update(dt) {
        cam(); p.update(dt);
        spawnT -= dt;
        if (spawnT < 0) { spawn(); if (rng.chance(0.12 + diff * 0.25 + ctx.time / 200)) spawn(); spawnT = rng.range(0.5, 1.0) * (1 - diff * 0.4) * Math.max(0.55, 1 - ctx.time / 90); }
        cubes.each((c) => {
          const u = c.userData; c.position.addScaledVector(u.v, dt);
          c.rotation.x += u.spin.x * dt; c.rotation.y += u.spin.y * dt; c.rotation.z += u.spin.z * dt;
          if (u.hop) { u.vy -= 25 * dt; c.position.y += u.vy * dt; if (c.position.y < u.size / 2) { c.position.y = u.size / 2; u.vy = 8.5; fx.emit('dust', c.position, u.col, 0.6); } }
          if (Math.random() < 0.5) fx.emit('trail', c.position, u.col);
          const h = u.size / 2 + 0.38, dx = p.pos.x - c.position.x, dz = p.pos.z - c.position.z;
          if (Math.abs(dx) < h && Math.abs(dz) < h && p.pos.y < c.position.y + u.size / 2 && p.pos.y + 1.5 > c.position.y - u.size / 2 && p.inv <= 0) {
            fx.emit('burst', c.position, u.col, 0.8); ctx.flash('#fff', 0.35); p.knock(dx, dz, 9, 6); p.inv = 1.3;
            cubes.free(c); ctx.hurt(p.pos.clone().setY(1)); return;
          }
          const d = Math.hypot(dx, dz);
          if (d < u.size / 2 + 1.5 && !u.near && p.inv <= 0) u.near = true;
          if (c.position.length() > R + 4 && c.position.dot(u.v) > 0) {
            cubes.free(c);
            if (u.near) { ctx.score(25, p.pos.clone().setY(2.2)); ctx.float('FRÔLÉ !', p.pos.clone().setY(3), '#22e1ff', 20); } else ctx.score(10);
            ctx.combo(p.pos);
          }
        });
      },
    };
  },
};

// ---------------------------------------------------------------- TIR SUR CIBLES
export const shooter = {
  id: 'shooter', name: 'Tir sur cibles', cat: 'action', icon: '🎯', desc: 'Stand de tir : abats les cibles en mouvement sur trois distances. Ne touche pas aux mines.',
  controls: 'tap', themes: ['meadow', 'desert', 'candy', 'neon'], time: 35, timeout: 'score', lives: 3, par: 2200, goal: 'Marque un maximum de points',
  setup(ctx) {
    const { rng, diff, fx } = ctx;
    const stage = makeBlock(ctx.theme, 34, 1, 30); stage.position.set(0, 0, -8); ctx.add(stage);
    ctx.cam.set(V3(0, 3.2, 9), V3(0, 2.6, -8), { cut: true, k: 3, fov: 52 });
    ctx.light(0, -8);
    const rails = [{ z: -3, y: 1.5, L: 7, sp: 3.2, pts: 50 }, { z: -9, y: 2.6, L: 10, sp: 4, pts: 75 }, { z: -15, y: 4, L: 13, sp: 5, pts: 100 }];
    const railMat = mat(0xd8dde8, { metal: 1, rough: 0.25 });
    for (const r of rails) {
      const bar = mesh(new THREE.CylinderGeometry(0.08, 0.08, r.L * 2 + 2, 12), railMat); bar.rotation.z = Math.PI / 2; bar.position.set(0, r.y - 1.25, r.z); ctx.add(bar);
      [-1, 1].forEach((s) => { const post = mesh(new THREE.CylinderGeometry(0.12, 0.16, r.y - 1.2, 10), railMat); post.position.set(s * (r.L + 1), (r.y - 1.2) / 2, r.z); ctx.add(post); });
      const glow = mesh(new THREE.BoxGeometry(r.L * 2 + 2, 0.05, 0.05), mat(ctx.theme.accents[0], { emissive: ctx.theme.accents[0], ei: 3 }), { cast: false }); glow.position.set(0, r.y - 1.15, r.z); ctx.add(glow);
    }
    const targets = pool(() => { const g = new THREE.Group(), t = makeTarget(0.8); t.position.y = 0; g.add(t); const stick = mesh(new THREE.CylinderGeometry(0.05, 0.05, 1.2, 8), railMat); stick.position.y = -0.8; g.add(stick); g.userData.t = t; return g; }, 14, ctx);
    const bombs = pool(() => { const g = new THREE.Group(), b = makeEnemy(0x2a2a3a, true); b.position.y = -0.5; b.scale.setScalar(1.1); g.add(b); const s = glowSprite(0xff2040, 2.4, 0.6); g.add(s); return g; }, 6, ctx);
    let spawnT = 0.3;
    const spawn = () => {
      const isBomb = rng.chance(0.18 + diff * 0.12), gold = !isBomb && rng.chance(0.1);
      const o = (isBomb ? bombs : targets).get(); if (!o) return;
      const ri = rng.int(0, 2), r = rails[ri], dir = rng.sign();
      const u = o.userData; u.rail = r; u.dir = dir; u.bomb = isBomb; u.gold = gold; u.hit = 0; u.pop = 0;
      u.sp = r.sp * (1 + diff * 0.6) * (gold ? 1.7 : 1) * rng.range(0.85, 1.2);
      o.position.set(-dir * (r.L + 1), r.y, r.z); o.scale.setScalar(gold ? 0.7 : 1);
      if (u.t) u.t.userData.parts.face.children.forEach((m, i) => { if (i < 4) m.material = gold ? mat(i % 2 ? 0xffb800 : 0x2a2210, { rough: 0.2, metal: 0.9, clearcoat: 1, emissive: i % 2 ? 0xff9000 : 0x000000, ei: i % 2 ? 1.4 : 0 }) : i === 1 ? mat(0xff2a5a, { emissive: 0xff2a5a, ei: 1.6, rough: 0.3 }) : mat(i ? 0xe8ecf6 : 0x161924, { rough: 0.22, metal: 0.6, clearcoat: 1, ccr: 0.05 }); });
    };
    const shot = (to) => { const from = V3(0, 0.8, 7), d = to.clone().sub(from); for (let i = 0; i < 14; i++) fx.glow.spawn(from.x + d.x * i / 14, from.y + d.y * i / 14, from.z + d.z * i / 14, 0, 0, 0, 0.18 + i * 0.01, 0.25, 0.05, 1, 0.9, 0.5); ctx.sfx('shoot'); };
    const move = (pl, dt, t) => pl.each((o) => {
      const u = o.userData;
      if (u.hit) { u.hit += dt; o.rotation.x = -Math.min(1.5, u.hit * 6); o.position.y -= dt * 2; if (u.hit > 0.5) pl.free(o); return; }
      u.pop = Math.min(1, u.pop + dt * 4); o.rotation.x = (1 - u.pop) * -1.5;
      o.position.x += u.dir * u.sp * dt; o.position.y = u.rail.y + Math.sin(t * 3 + o.position.x) * 0.08;
      if (u.t) u.t.userData.parts.halo.material.opacity = 0.35 + Math.sin(t * 6) * 0.15;
      if (Math.abs(o.position.x) > u.rail.L + 1.2) { pl.free(o); if (!u.bomb) ctx.breakCombo(); }
    });
    return {
      update(dt) {
        spawnT -= dt; if (spawnT < 0) { spawn(); spawnT = rng.range(0.45, 0.95) * (1 - diff * 0.35); }
        move(targets, dt, ctx.time); move(bombs, dt, ctx.time);
      },
      tap(t) {
        const live = [...targets.items, ...bombs.items].filter((o) => o.userData.on && !o.userData.hit);
        const h = ctx.pick(t, live);
        if (!h) { const g = ctx.groundAt(t, 0); if (g) { shot(g); fx.emit('dust', g, 0xffffff, 0.6); } ctx.breakCombo(); return; }
        const o = h.obj, u = o.userData; shot(h.point); u.hit = 0.001;
        if (u.bomb) { ctx.boom(o.position, 0xff4020, 1.2); ctx.hurt(o.position); return; }
        const center = o.position.clone(), dd = h.point.distanceTo(center) / o.scale.x;
        const bull = dd < 0.32;
        fx.emit('burst', h.point, u.gold ? 0xffd23f : 0xff4d6d, bull ? 1 : 0.6); ctx.sfx('pop', bull ? 8 : 3);
        ctx.combo(h.point);
        ctx.score(u.rail.pts * (u.gold ? 3 : 1) * (bull ? 2 : 1), h.point);
        if (bull) ctx.float('MOUCHE !', h.point.clone().setY(h.point.y + 1), '#22e1ff', 22);
      },
    };
  },
};

// ---------------------------------------------------------------- DÉFENSE DE BASE
export const defense = {
  id: 'defense', name: 'Défense de base', cat: 'action', icon: '🛡️', desc: 'Des drones d\'assaut convergent vers ton noyau d\'énergie. Déclenche des ondes de choc pour les pulvériser.',
  controls: 'move+action', action: 'ONDE', themes: ['meadow', 'lava', 'ice', 'space'], time: 45, timeout: 'win', lives: 5, par: 1500, goal: 'Protège le cristal 45 secondes',
  setup(ctx) {
    const { rng, diff, fx } = ctx, R = 12;
    ctx.add(makeArena(ctx.theme, R + 0.6));
    const base = new THREE.Group(); ctx.add(base);
    const cr = makeCrystal(ctx.theme.accents[1], rng); cr.scale.setScalar(2.2); base.add(cr);
    const ped = mesh(new THREE.CylinderGeometry(1.6, 1.9, 0.5, 8), mat(0xe8e8f4, { rough: 0.3, metal: 0.3 })); ped.position.y = 0.25; base.add(ped);
    const ring = mesh(new THREE.TorusGeometry(2.2, 0.06, 8, 64), mat(ctx.theme.accents[1], { emissive: ctx.theme.accents[1], ei: 2.5 }), { cast: false }); ring.rotation.x = Math.PI / 2; ring.position.y = 1.5; base.add(ring);
    const p = ctx.player({ bounds: { r: R - 0.3 }, canJump: false, start: V3(0, 0, 4), speed: 7.8 });
    const cam = arenaCam(ctx, p.pos, { h: 15, d: 13, f: 0.35 });
    const cdRing = groundRing(0x22e1ff, 0.9, 0.12); ctx.add(cdRing);
    const wave = groundRing(0xffffff, 1, 0.25); wave.visible = false; ctx.add(wave);
    const RAD = 3.8; let cd = 0, waveT = 0, spawnT = 2, wv = 1;
    const enemies = pool(() => makeEnemy(0x7dff5a), 32, ctx);
    const spawn = () => {
      const e = enemies.get(); if (!e) return; const a = rng() * TAU, u = e.userData;
      e.position.set(Math.cos(a) * (R - 0.5), 8, Math.sin(a) * (R - 0.5)); u.vy = 0; u.sp = rng.range(1.0, 1.5) + diff * 0.8 + ctx.time / 60; u.ph = rng() * 6;
      const big = rng.chance(0.15 + diff * 0.15); u.hp = big ? 2 : 1; e.scale.setScalar(big ? 1.4 : 1);
    };
    const pulse = () => {
      cd = 1.05; waveT = 0.001; wave.visible = true; wave.position.set(p.pos.x, 0.05, p.pos.z);
      fx.emit('ring', p.pos, 0x22e1ff, 0.55); ctx.sfx('power'); ctx.cam.shake(0.15); ctx.vibrate(20);
      let n = 0;
      enemies.each((e) => { if (e.position.y > 1) return; if (dist2(e.position, p.pos) < RAD * e.scale.x) {
        if (--e.userData.hp > 0) { const d = e.position.clone().sub(p.pos).setY(0).normalize(); e.position.addScaledVector(d, 2); fx.emit('sparks', e.position, 0xffffff, 0.5); return; }
        n++; ctx.combo(e.position); ctx.score(20 * e.scale.x | 0, e.position.clone().setY(1.2)); fx.emit('burst', e.position.clone().setY(0.6), 0x7dff5a, 0.6); enemies.free(e); } });
      if (n >= 3) { ctx.float(`MULTI x${n} !`, p.pos.clone().setY(3), '#ff8ae6', 26); ctx.score(25 * n, null); }
      if (!n) ctx.breakCombo();
    };
    return {
      update(dt) {
        cam(); p.update(dt);
        cr.rotation.y += dt * 0.6; ring.rotation.z += dt; ring.position.y = 1.5 + Math.sin(ctx.time * 2) * 0.15;
        if (cd > 0) cd -= dt;
        if (ctx.input.pressed && cd <= 0) pulse();
        cdRing.position.set(p.pos.x, 0.04, p.pos.z); cdRing.material.opacity = cd > 0 ? 0.2 : 0.6 + Math.sin(ctx.time * 8) * 0.3; cdRing.scale.setScalar(cd > 0 ? 1 - cd * 0.5 : 1);
        if (waveT) { waveT += dt; wave.scale.setScalar(waveT / 0.3 * RAD); wave.material.opacity = 1 - waveT / 0.3; if (waveT > 0.3) { waveT = 0; wave.visible = false; } }
        spawnT -= dt; const rate = (2.3 - diff * 0.7) * Math.max(0.4, 1 - ctx.time / 70);
        if (spawnT < 0) { spawn(); if (ctx.time > 15 && rng.chance(0.3 + diff * 0.3)) spawn(); spawnT = rate; }
        if (ctx.time > wv * 15) { wv++; ctx.msg(`VAGUE ${wv}`, true, 1.2); for (let i = 0; i < 1 + wv; i++) spawn(); }
        ctx.progress(`Vague ${wv}`);
        enemies.each((e) => {
          const u = e.userData;
          if (e.position.y > 0) { u.vy -= 25 * dt; e.position.y = Math.max(0, e.position.y + u.vy * dt); if (e.position.y === 0) fx.emit('dust', e.position, 0x7dff5a, 0.5); return; }
          const d = V3(-e.position.x, 0, -e.position.z), l = d.length();
          d.normalize(); e.position.addScaledVector(d, u.sp * dt); e.rotation.y = Math.atan2(d.x, d.z);
          e.userData.body.position.y = Math.abs(Math.sin(ctx.time * 8 + u.ph)) * 0.25; e.userData.body.scale.set(1, 1 - Math.abs(Math.cos(ctx.time * 8 + u.ph)) * 0.15, 1);
          if (dist2(e.position, p.pos) < 0.9 * e.scale.x) p.knock(p.pos.x - e.position.x, p.pos.z - e.position.z, 7, 2);
          if (l < 2) { enemies.free(e); ctx.boom(e.position.clone().setY(0.6), 0x7dff5a, 0.6); ctx.hurt(V3(0, 2, 0)); }
        });
      },
    };
  },
};

// ---------------------------------------------------------------- ARÈNE DE SURVIE
export const arena = {
  id: 'arena', name: 'Arène de survie', cat: 'action', icon: '⚔️', desc: 'Des drones chasseurs te traquent. Récupère un module de surcharge pour les détruire au contact.',
  controls: 'move+action', action: 'SAUT', themes: ['lava', 'neon', 'desert', 'space'], time: 40, timeout: 'win', lives: 3, par: 1000, goal: 'Survis 40 secondes',
  setup(ctx) {
    const { rng, diff, fx } = ctx, R = 12;
    ctx.add(makeArena(ctx.theme, R + 0.6));
    const p = ctx.player({ bounds: { r: R - 0.3 }, speed: 7.6 });
    const cam = arenaCam(ctx, p.pos, { h: 14, d: 12 });
    const eMat = new THREE.MeshPhysicalMaterial({ color: 0xff3d6e, roughness: 0.3, clearcoat: 1 });
    const enemies = pool(() => { const e = makeEnemy(0xff3d6e, true); e.userData.body.children[0].material = eMat; return e; }, 12, ctx);
    const orb = new THREE.Group(); const om = makeGem(0xffd23f, 0.6); orb.add(om); orb.visible = false; ctx.add(orb);
    const aura = groundRing(0xffd23f, 1.4, 0.3); aura.visible = false; ctx.add(aura);
    let power = 0, orbT = 6, addT = 0, secT = 0;
    const spawn = () => { const e = enemies.get(); if (!e) return; const a = rng() * TAU; e.position.set(Math.cos(a) * (R - 1), 9, Math.sin(a) * (R - 1)); e.userData.vy = 0; e.userData.sp = rng.range(3, 3.8) + diff * 1.6; e.userData.ph = rng() * 6; e.scale.setScalar(1); };
    for (let i = 0; i < 2 + Math.round(diff * 2); i++) spawn();
    return {
      update(dt) {
        cam(); p.update(dt);
        secT += dt; if (secT > 1) { secT = 0; ctx.score(5); }
        addT += dt; if (addT > 6 - diff * 2) { addT = 0; spawn(); }
        orbT -= dt;
        if (!orb.visible && orbT < 0) { const [x, z] = randInDisk(rng, R - 2); orb.position.set(x, 1, z); orb.visible = true; fx.emit('bonus', orb.position, 0xffd23f); }
        if (orb.visible) { orb.rotation.y += dt * 3; orb.position.y = 1 + Math.sin(ctx.time * 4) * 0.2;
          if (dist2(orb.position, p.pos) < 1.2) { orb.visible = false; orbT = 9; power = 5; ctx.sfx('power'); fx.emit('bonus', p.pos, 0xffd23f, 1.5); ctx.msg('SURCHARGE', true); ctx.cam.shake(0.2);
            eMat.color.set(0x4a7dff); } }
        if (power > 0) { power -= dt; aura.visible = true; aura.position.set(p.pos.x, 0.05, p.pos.z); aura.rotation.z += dt * 4; aura.material.opacity = power < 1.5 ? (Math.sin(ctx.time * 20) > 0 ? 0.9 : 0.2) : 0.9;
          p.mesh.scale.setScalar(1.3); fx.emit('trail', p.pos.clone().setY(1), 0xffd23f); if (power <= 0) { eMat.color.set(0xff3d6e); aura.visible = false; p.mesh.scale.setScalar(1); } }
        const list = enemies.items.filter((e) => e.userData.on);
        enemies.each((e) => {
          const u = e.userData;
          if (e.position.y > 0) { u.vy -= 25 * dt; e.position.y = Math.max(0, e.position.y + u.vy * dt); if (!e.position.y) fx.emit('dust', e.position, 0xffffff); return; }
          const d = V3(p.pos.x - e.position.x, 0, p.pos.z - e.position.z), l = d.length(); d.normalize();
          if (power > 0) d.negate();
          for (const o of list) if (o !== e) { const s = V3(e.position.x - o.position.x, 0, e.position.z - o.position.z), sl = s.length(); if (sl < 1.3 && sl > 0) d.addScaledVector(s.normalize(), 0.8); }
          d.normalize(); e.position.addScaledVector(d, u.sp * (power > 0 ? 0.6 : 1) * dt);
          const el = Math.hypot(e.position.x, e.position.z); if (el > R - 0.5) e.position.multiplyScalar((R - 0.5) / el);
          e.rotation.y = Math.atan2(d.x, d.z); u.body.position.y = Math.abs(Math.sin(ctx.time * 10 + u.ph)) * 0.3;
          if (l < 1.0 && p.pos.y < 0.9) {
            if (power > 0) { enemies.free(e); ctx.combo(e.position); ctx.score(50, e.position.clone().setY(1.2)); fx.emit('burst', e.position.clone().setY(0.6), 0x4a7dff); ctx.sfx('pop', 6); ctx.after(3, spawn); }
            else if (p.inv <= 0) { p.knock(-d.x, -d.z, 10, 6); p.inv = 1.5; ctx.hurt(p.pos.clone().setY(1)); }
          }
        });
      },
      dispose() { eMat.dispose(); },
    };
  },
};

// ---------------------------------------------------------------- LASER ESCAPE
export const laser = {
  id: 'laser', name: 'Laser Escape', cat: 'action', icon: '🔴', desc: 'Des lasers balaient l\'arène. Saute au bon moment pour passer au-dessus !',
  controls: 'move+action', action: 'SAUT', themes: ['neon', 'space', 'lava'], time: 40, timeout: 'win', lives: 3, par: 800, goal: 'Survis 40 secondes',
  setup(ctx) {
    const { rng, diff, fx } = ctx, R = 11;
    ctx.add(makeArena(ctx.theme, R + 0.6));
    const tower = mesh(new THREE.CylinderGeometry(0.8, 1.1, 1.2, 16), mat(0x2a2a3a, { metal: 0.8, rough: 0.3 })); tower.position.y = 0.6; ctx.add(tower);
    const core = mesh(new THREE.SphereGeometry(0.55, 24, 16), mat(0xff2050, { emissive: 0xff2050, ei: 3 }), { cast: false }); core.position.y = 1.4; ctx.add(core);
    const p = ctx.player({ bounds: { r: R - 0.3 }, start: V3(0, 0, 6), speed: 7, jump: 10.5 });
    const cam = arenaCam(ctx, p.pos, { h: 13, d: 12, f: 0.35 });
    const beamMat = mat(0xff2a5a, { emissive: 0xff2a5a, ei: 4 }), coreMat = mat(0xffffff, { emissive: 0xffffff, ei: 3 });
    const mkBeam = (len) => { const g = new THREE.Group(); const b = mesh(new THREE.BoxGeometry(len, 0.22, 0.22), beamMat, { cast: false }); b.position.x = len / 2; g.add(b);
      const c = mesh(new THREE.BoxGeometry(len, 0.08, 0.08), coreMat, { cast: false }); c.position.x = len / 2; g.add(c); g.position.y = 0.45; ctx.add(g); return g; };
    const n = 1 + Math.round(diff * 1.5);
    const beams = Array.from({ length: n }, (_, i) => ({ g: mkBeam(R - 0.9), a: (i / n) * TAU, last: 0 }));
    beams.forEach((b) => { b.g.children.forEach((c) => (c.position.x += 0.9)); });
    let w = 0.9 + diff * 0.5, dir = 1, flipT = 6, secT = 0;
    const sweep = { g: mkBeam(R * 2 + 2), on: false, z: 0, v: 0, last: 0 }; sweep.g.visible = false; let sweepT = 9;
    const hitTest = (perp, last, now, pos) => {
      if (perp < 0.42 && p.pos.y < 0.55 && p.inv <= 0) { p.inv = 1.2; p.knock(p.pos.x, p.pos.z, 4, 8); ctx.hurt(p.pos.clone().setY(1)); return true; }
      if (last && now && Math.sign(last) !== Math.sign(now) && Math.abs(now) < 1 && p.pos.y >= 0.55) { ctx.combo(pos); ctx.score(15, p.pos.clone().setY(2.4)); ctx.float('SAUTÉ !', p.pos.clone().setY(3), '#22e1ff', 18); }
      return false;
    };
    return {
      update(dt) {
        cam(); p.update(dt);
        const pl = Math.hypot(p.pos.x, p.pos.z); if (pl < 1.4) { p.pos.x *= 1.4 / (pl || 1); p.pos.z *= 1.4 / (pl || 1); }
        secT += dt; if (secT > 1) { secT = 0; ctx.score(5); }
        flipT -= dt; if (flipT < 0) { flipT = rng.range(4, 8); if (rng.chance(0.5)) { dir *= -1; ctx.sfx('zap'); fx.emit('sparks', core.position, 0xff2050); } }
        w += dt * 0.012 * (1 + diff);
        core.scale.setScalar(1 + Math.sin(ctx.time * 10) * 0.1);
        const pa = Math.atan2(p.pos.z, p.pos.x);
        for (const b of beams) {
          b.a += w * dir * dt; b.g.rotation.y = -b.a;
          let d = pa - b.a; d = Math.atan2(Math.sin(d), Math.cos(d));
          const perp = Math.abs(Math.sin(d)) * pl, side = Math.cos(d) > 0 ? Math.sin(d) : 0;
          hitTest(Math.cos(d) > 0 ? perp : 99, b.last, side, p.pos); b.last = side;
          const tip = V3(Math.cos(b.a) * (R - 0.1), 0.45, Math.sin(b.a) * (R - 0.1)); if (Math.random() < 0.6) fx.emit('trail', tip, 0xff2a5a);
        }
        sweepT -= dt;
        if (!sweep.on && sweepT < 0) { sweep.on = true; sweep.g.visible = true; sweep.z = -R - 1; sweep.v = 4 + diff * 3; sweep.g.position.set(-R - 1, 0.45, sweep.z); ctx.sfx('laser'); ctx.msg('ATTENTION !', true, 0.9); }
        if (sweep.on) { sweep.z += sweep.v * dt; sweep.g.position.z = sweep.z; const s = p.pos.z - sweep.z;
          hitTest(Math.abs(s), sweep.last, s, p.pos); sweep.last = s;
          if (sweep.z > R + 1) { sweep.on = false; sweep.g.visible = false; sweepT = rng.range(6, 10) - diff * 2; sweep.last = 0; } }
      },
    };
  },
};
